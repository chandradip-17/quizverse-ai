import { describe, expect, it } from "vitest";
import { BATTLE } from "@/constants/config";
import * as e from "@/lib/battle/engine";
import type { BattleRoom } from "@/types";
import { player, room, T0 } from "../helpers/fixtures";

const lobby = () => e.setReady(e.join(room(), player("guest"), T0), "guest", true);
const started = () => e.start(lobby(), "host", T0);
const open = T0 + BATTLE.countdownMs;
/** Keeps everyone connected as the test clock moves. */
const seen = (r: BattleRoom, now: number): BattleRoom => ({ ...r, players: r.players.map((p) => ({ ...p, lastSeenAt: now })) });
const code = (fn: () => unknown) => {
  try { fn(); } catch (x) { return (x as e.BattleError).code; }
  return "no error";
};

describe("joining", () => {
  it("adds a player once", () => {
    const r = e.join(e.join(room(), player("guest"), T0), player("guest"), T0);
    expect(r.players.map((p) => p.id)).toEqual(["host", "guest"]);
  });
  it("refuses full, started and cancelled rooms", () => {
    let full = room();
    for (let i = 1; i < BATTLE.maxPlayers; i++) full = e.join(full, player(`p${i}`), T0);
    expect(code(() => e.join(full, player("late"), T0))).toBe("full");
    expect(code(() => e.join(started(), player("late"), T0))).toBe("not_joinable");
    expect(code(() => e.join(room({ status: "cancelled" }), player("late"), T0))).toBe("not_joinable");
  });
  it("lets a player who left mid-match return with their score", () => {
    const r = { ...started() };
    r.players = r.players.map((p) => (p.id === "guest" ? { ...p, score: 240 } : p));
    const back = e.join(e.leave(r, "guest", T0 + 1), player("guest"), T0 + 2);
    expect(back.players.find((p) => p.id === "guest")).toMatchObject({ score: 240, leftAt: null });
  });
});

describe("starting", () => {
  it("is for the host, with a ready opponent", () => {
    expect(code(() => e.start(lobby(), "guest", T0))).toBe("forbidden");
    expect(code(() => e.start(room(), "host", T0))).toBe("not_ready");
    expect(code(() => e.start(e.join(room(), player("guest"), T0), "host", T0))).toBe("not_ready");
    expect(code(() => e.start(started(), "host", T0))).toBe("bad_state");
    expect(started()).toMatchObject({ status: "active", round: 0, roundStartsAt: open, roundEndsAt: open + 10_000 });
  });
});

describe("answers", () => {
  it("accepts one per player per round, only while the round is open", () => {
    const r = started();
    expect(code(() => e.submitAnswer(r, "guest", 0, 1, open - 1))).toBe("bad_state");
    const once = e.submitAnswer(r, "guest", 0, 1, open + 100);
    expect(code(() => e.submitAnswer(once, "guest", 0, 0, open + 200))).toBe("duplicate");
    expect(code(() => e.submitAnswer(r, "guest", 1, 1, open + 100))).toBe("too_late");
    expect(code(() => e.submitAnswer(r, "guest", 0, 1, open + 10_000 + BATTLE.graceMs + 1))).toBe("too_late");
    expect(code(() => e.submitAnswer(r, "guest", 0, 7, open + 1))).toBe("invalid");
    expect(code(() => e.submitAnswer(r, "stranger", 0, 1, open + 1))).toBe("forbidden");
  });
  it("scores on the server clock when the round closes", () => {
    let r = e.submitAnswer(started(), "guest", 0, 1, open + 2000);
    r = e.submitAnswer(r, "host", 0, 0, open + 1000);
    r = e.tick(r, open + 2000);
    expect(r.status).toBe("round_results");
    const by = Object.fromEntries(r.players.map((p) => [p.id, p]));
    expect(by.guest).toMatchObject({ score: 140, streak: 1, correctCount: 1, correctMs: 2000 });
    expect(by.host).toMatchObject({ score: 0, streak: 0 });
  });
});

describe("the clock", () => {
  it("closes a round when time runs out, without any submissions", () => {
    const r = started();
    const before = open + 10_000 + BATTLE.graceMs - 1;
    expect(e.tick(seen(r, before), before).status).toBe("active");
    expect(e.tick(seen(r, before + 1), before + 1).status).toBe("round_results");
  });
  it("plays through to completion and then never changes", () => {
    let r = started();
    let now = open;
    const states: string[] = [];
    for (let i = 0; i < 400 && !e.isTerminal(r); i++) {
      now += 250;
      const next = e.tick(seen(r, now), now);
      if (next.status !== r.status) states.push(next.status);
      r = next;
    }
    expect(states).toEqual(["round_results", "active", "round_results", "completed"]);
    expect(e.tick(r, now + 9e9)).toBe(r);
  });
  it("does nothing, by reference, when nothing is due", () => {
    const r = started();
    expect(e.tick(r, T0 + 10)).toBe(r);
  });
  it("catches up correctly after a long silence", () => {
    const now = open + 3_600_000;
    const r = e.tick(seen(started(), now), now);
    expect(["round_results", "completed"]).toContain(r.status);
  });
  it("cancels an expired lobby", () => {
    const r = room();
    expect(e.tick(seen(r, r.expiresAt), r.expiresAt)).toMatchObject({ status: "cancelled", cancelReason: "This room expired." });
  });
  it("does not wait for a disconnected player", () => {
    const now = open + BATTLE.disconnectedAfterMs;
    let r: BattleRoom = { ...started(), secondsPerRound: 30, roundEndsAt: open + 30_000 };
    r = { ...r, players: r.players.map((p) => (p.id === "host" ? { ...p, lastSeenAt: now } : p)) };
    r = e.submitAnswer(r, "host", 0, 1, now);
    expect(e.tick(r, now).status).toBe("round_results");
  });
});

describe("leaving", () => {
  it("hands the room to the next person when the host leaves", () => {
    expect(e.leave(lobby(), "host", T0)).toMatchObject({ hostId: "guest", status: "waiting" });
    expect(e.leave(started(), "host", T0)).toMatchObject({ hostId: "guest", status: "active" });
  });
  it("hands the room over when the host silently disappears", () => {
    const now = T0 + BATTLE.hostGoneAfterMs + 1;
    const r = lobby();
    const live = { ...r, players: r.players.map((p) => (p.id === "guest" ? { ...p, lastSeenAt: now } : p)) };
    expect(e.tick(live, now).hostId).toBe("guest");
  });
  it("cancels when nobody is left, bots included", () => {
    const withBot = e.setBots(room(), "host", [player("bot:1", { isBot: true, botSkill: 0.5, ready: true })]);
    expect(e.leave(withBot, "host", T0).status).toBe("cancelled");
  });
  it("ends the match after the round when one player remains", () => {
    let r = e.leave(started(), "guest", T0 + 1);
    r = e.submitAnswer(r, "host", 0, 1, open + 10);
    r = e.tick(r, open + 10);
    const later = open + 10 + BATTLE.resultsMs;
    expect(e.tick(seen(r, later), later).status).toBe("completed");
  });
});

describe("what clients see", () => {
  const secretFree = (v: unknown) => !/correctAnswerIndex|explanation|"correct"/.test(JSON.stringify(v));
  it("hides the question during the countdown and the answer during the round", () => {
    const r = started();
    expect(e.toView(r, "guest", open - 1).question).toBeNull();
    const live = e.toView(e.submitAnswer(r, "guest", 0, 1, open + 5), "host", open + 10);
    expect(live.question?.options).toHaveLength(4);
    expect(live.reveal).toBeNull();
    expect(secretFree(live)).toBe(true);
    expect(live.players.find((p) => p.id === "guest")).toMatchObject({ lockedIn: true, score: 0 });
  });
  it("reveals the answer only once the round is over, and only to players", () => {
    const over = e.tick(seen(started(), open + 11_000), open + 11_000);
    expect(e.toView(over, "guest", open + 11_000).reveal?.correctAnswerIndex).toBe(1);
    const outsider = e.toView(over, "stranger", open + 11_000);
    expect([outsider.question, outsider.reveal]).toEqual([null, null]);
  });
  it("does not leak the bots' plan or skill", () => {
    const r = e.start(e.setBots(room(), "host", [player("bot:1", { isBot: true, botSkill: 0.5, ready: true })]), "host", T0);
    expect(JSON.stringify(e.toView(r, "host", open + 1))).not.toMatch(/botSkill/);
  });
});

describe("bots", () => {
  it("answer inside the time limit, repeatably, and are never credited with a win", () => {
    let r = e.start(e.setBots(room({ secondsPerRound: 20 }), "host", [player("bot:1", { isBot: true, botSkill: 0.99, ready: true })]), "host", T0);
    const plan = e.botPlan(r, r.players[1], 0);
    expect(e.botPlan(r, r.players[1], 0)).toEqual(plan);
    expect(plan.responseMs).toBeLessThan(20_000);
    const at = open + plan.responseMs;
    r = e.tick(seen(r, at), at);
    expect(r.submissions).toHaveLength(1);
    r = { ...r, status: "completed", players: r.players.map((p) => ({ ...p, score: p.isBot ? 1 : 500 })) };
    expect(e.winners(r)).toEqual([]);
  });
});

describe("ranking", () => {
  const p = (id: string, score: number, correctCount: number, correctMs: number) => ({ id, score, correctCount, correctMs });
  it("breaks ties by correct answers, then speed, and shares a full tie", () => {
    const ranks = Object.fromEntries(e.rankPlayers([p("a", 200, 1, 900), p("b", 200, 2, 900), p("c", 200, 2, 500), p("d", 200, 2, 500), p("e", 300, 1, 1)]).map((x) => [x.id, x.rank]));
    expect(ranks).toEqual({ e: 1, c: 2, d: 2, b: 4, a: 5 });
  });
  it("credits the winner of a match between people", () => {
    const r = room({ status: "completed", players: [player("host", { score: 100 }), player("guest", { score: 250 })] });
    expect(e.winners(r)).toEqual(["guest"]);
    expect(e.winners({ ...r, players: r.players.map((x) => ({ ...x, score: 0 })) })).toEqual([]);
  });
});
