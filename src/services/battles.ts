import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { BANK_TOPICS } from "@/constants/bank";
import { BATTLE, XP } from "@/constants/config";
import * as engine from "@/lib/battle/engine";
import { publishLocal } from "@/lib/battle/bus";
import { getStore } from "@/lib/database";
import { AppError, type ErrorCode } from "@/lib/errors";
import { buildFromBank } from "@/lib/quiz/bank";
import { seeded, shuffle } from "@/lib/random";
import { levelForXp } from "@/lib/scoring/scoring";
import type { CreateBattleInput } from "@/lib/validation/schemas";
import type { BattlePlayer, BattleRoom, BattleView, Profile, Quiz, XpEvent } from "@/types";
import { getOwnQuiz } from "./quizzes";
import { unlockEarned } from "./sessions";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

const BOTS = [
  { name: "Bot Ada", avatar: "delta", botSkill: 0.62 },
  { name: "Bot Turing", avatar: "helix", botSkill: 0.74 },
  { name: "Bot Curie", avatar: "prism", botSkill: 0.86 },
];
const makeBots = (n: number, now: number): BattlePlayer[] =>
  BOTS.slice(0, n).map((b, i) => engine.newPlayer({ id: `bot:${i + 1}`, level: 1, isBot: true, ...b }, now));

const asPlayer = (u: Profile, now: number) =>
  engine.newPlayer({ id: u.id, name: u.displayName, avatar: u.avatar, level: levelForXp(u.xp).level }, now);

const CODES: Record<engine.BattleError["code"], ErrorCode> = {
  not_found: "not_found",
  not_joinable: "conflict",
  full: "conflict",
  forbidden: "forbidden",
  not_ready: "conflict",
  bad_state: "conflict",
  duplicate: "conflict",
  too_late: "conflict",
  invalid: "bad_request",
};

/**
 * Load, apply due transitions, apply the caller's change, commit if anything
 * moved. On a version conflict, reload and try again: the pure engine makes the
 * retry safe because it re-checks every rule against the fresh state.
 */
async function mutate(
  code: string,
  viewerId: string | null,
  change: (room: BattleRoom, now: number) => BattleRoom = (r) => r,
): Promise<BattleRoom> {
  const store = getStore();
  try {
    for (let attempt = 0; attempt < 14; attempt++) {
      const now = Date.now();
      const loaded = await store.getRoom(code);
      if (!loaded) throw new AppError("not_found", "No room has that code. Check it and try again.");
      const present = {
        ...loaded,
        players: loaded.players.map((p) => (p.id === viewerId ? { ...p, lastSeenAt: now } : p)),
      };
      const ticked = engine.tick(present, now);
      const changed = engine.tick(change(ticked, now), now);
      if (changed === present) return loaded.settled || !engine.isTerminal(loaded) ? present : settle(loaded);
      if (await store.commitRoom(changed, loaded.version)) {
        const saved = { ...changed, version: loaded.version + 1 };
        // The demo store runs in one process, so it can push. With a database, clients poll.
        if (store.kind === "memory") publishLocal(code, saved.version);
        return engine.isTerminal(saved) ? settle(saved) : saved;
      }
      await new Promise((r) => setTimeout(r, 10 + Math.random() * 40 * (attempt + 1)));
    }
  } catch (e) {
    if (e instanceof engine.BattleError) throw new AppError(CODES[e.code], e.message);
    throw e;
  }
  throw new AppError("conflict", "The room is busy. Try again.");
}

/** Pays out once. XP events are keyed by room, so a repeated run grants nothing. */
async function settle(room: BattleRoom): Promise<BattleRoom> {
  if (room.settled) return room;
  const store = getStore();
  if (room.status === "completed") {
    const now = room.completedAt ?? Date.now();
    const won = new Set(engine.winners(room));
    await Promise.all(
      room.players
        .filter((p) => !p.isBot)
        .map(async (p) => {
          const events: XpEvent[] = [
            { key: `battle:${room.id}:played`, kind: "battle_played", amount: 0, createdAt: now },
            { key: `battle:${room.id}:correct`, kind: "battle_correct", amount: p.correctCount * XP.correct, createdAt: now },
          ];
          if (won.has(p.id)) {
            events.push({ key: `battle:${room.id}:win`, kind: "battle_win", amount: XP.battleWin, createdAt: now });
          }
          await store.awardXp(p.id, events);
          await unlockEarned(store, p.id, now);
        }),
    );
  }
  const settled = { ...room, settled: true };
  return (await store.commitRoom(settled, room.version)) ? { ...settled, version: room.version + 1 } : settled;
}

const view = (room: BattleRoom, viewerId: string | null) => engine.toView(room, viewerId, Date.now());

/* ------------------------------------------------------------- actions */

export async function createBattle(user: Profile, input: CreateBattleInput): Promise<BattleView> {
  const store = getStore();
  const now = Date.now();
  const quizId = randomUUID();
  let snapshot: Quiz;
  if (input.source.kind === "quiz") {
    const own = await getOwnQuiz(user, input.source.quizId);
    const rand = seeded(quizId);
    const questions = shuffle(own.questions, rand).slice(0, input.rounds);
    snapshot = { ...own, id: quizId, saved: false, dailyDate: null, createdAt: now, length: questions.length, questions };
  } else {
    const { slug, difficulty } = input.source;
    const topic = BANK_TOPICS.find((t) => t.slug === slug);
    if (!topic) throw new AppError("bad_request", "Pick a topic from the list.");
    const bank = buildFromBank({
      topic: topic.topic,
      category: topic.category,
      difficulty,
      count: input.rounds,
      format: "multiple_choice",
      seed: quizId,
    });
    const questions = bank.questions.slice(0, input.rounds);
    snapshot = {
      id: quizId,
      ownerId: user.id,
      title: `${topic.topic} battle`,
      topic: topic.topic,
      category: topic.category,
      difficulty,
      format: "multiple_choice",
      language: "English",
      timeLimit: input.secondsPerRound,
      length: questions.length,
      focusConcept: null,
      source: "bank",
      saved: false,
      dailyDate: null,
      createdAt: now,
      questions,
    };
  }
  await store.saveQuiz(snapshot, { battle: true });

  for (let attempt = 0; attempt < 6; attempt++) {
    const room: BattleRoom = {
      id: randomUUID(),
      code: newCode(),
      quizId,
      hostId: user.id,
      status: "waiting",
      version: 0,
      title: snapshot.title,
      topic: snapshot.topic,
      difficulty: snapshot.difficulty,
      source: snapshot.source,
      secondsPerRound: input.secondsPerRound,
      questions: snapshot.questions,
      round: -1,
      roundStartsAt: null,
      roundEndsAt: null,
      resultsEndAt: null,
      createdAt: now,
      expiresAt: now + BATTLE.lobbyTtlMs,
      completedAt: null,
      cancelReason: null,
      settled: false,
      players: [{ ...asPlayer(user, now), ready: true }, ...makeBots(input.bots, now)],
      submissions: [],
    };
    if (await store.createRoom(room)) return view(room, user.id);
  }
  throw new AppError("internal", "Could not reserve a room code. Try again.");
}

export async function getBattle(user: Profile, code: string) {
  return view(await mutate(code, user.id), user.id);
}

export async function heartbeat(user: Profile, code: string) {
  await getStore().touchPlayer(code, user.id, Date.now());
  return getBattle(user, code);
}

export async function joinBattle(user: Profile, code: string) {
  return view(await mutate(code, user.id, (r, now) => engine.join(r, asPlayer(user, now), now)), user.id);
}

export async function setReady(user: Profile, code: string, ready: boolean) {
  return view(await mutate(code, user.id, (r) => engine.setReady(r, user.id, ready)), user.id);
}

export async function setBots(user: Profile, code: string, count: number) {
  return view(await mutate(code, user.id, (r, now) => engine.setBots(r, user.id, makeBots(count, now))), user.id);
}

export async function startBattle(user: Profile, code: string) {
  return view(await mutate(code, user.id, (r, now) => engine.start(r, user.id, now)), user.id);
}

export async function submitBattleAnswer(user: Profile, code: string, round: number, selectedIndex: number) {
  // Time of arrival, fixed before any retry so contention never costs a player points.
  const arrivedAt = Date.now();
  const room = await mutate(code, user.id, (r) => engine.submitAnswer(r, user.id, round, selectedIndex, arrivedAt));
  return view(room, user.id);
}

export async function advanceBattle(user: Profile, code: string) {
  return view(await mutate(code, user.id, (r, now) => engine.advanceRound(r, user.id, now)), user.id);
}

export async function leaveBattle(user: Profile, code: string) {
  await mutate(code, user.id, (r, now) => engine.leave(r, user.id, now));
}
