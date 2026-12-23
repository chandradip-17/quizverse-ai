import { BATTLE } from "@/constants/config";
import { seeded } from "@/lib/random";
import { battlePoints } from "@/lib/scoring/scoring";
import type {
  BattlePlayer,
  BattlePlayerView,
  BattleRoom,
  BattleSubmission,
  BattleView,
  Question,
} from "@/types";

/**
 * The battle state machine. Pure: every function takes the room and the server
 * clock and returns a new room (or the same reference when nothing changed).
 *
 *   waiting -> active -> round_results -> active ... -> completed
 *      \_________\______________\_________________-> cancelled
 *
 * There is no background worker. Any read or write first calls `tick`, which
 * applies whatever the clock says is overdue, so the server clock stays the
 * only authority even on serverless hosting.
 */

export class BattleError extends Error {
  constructor(
    public code:
      | "not_found"
      | "not_joinable"
      | "full"
      | "forbidden"
      | "not_ready"
      | "bad_state"
      | "duplicate"
      | "too_late"
      | "invalid",
    message: string,
  ) {
    super(message);
  }
}

const isPresent = (p: BattlePlayer) => p.leftAt === null;
export const isConnected = (p: BattlePlayer, now: number) =>
  isPresent(p) && (p.isBot || now - p.lastSeenAt < BATTLE.disconnectedAfterMs);
const humans = (r: BattleRoom) => r.players.filter((p) => !p.isBot && isPresent(p));
const submissionOf = (r: BattleRoom, playerId: string, round = r.round) =>
  r.submissions.find((s) => s.round === round && s.playerId === playerId);

export const isTerminal = (r: BattleRoom) => r.status === "completed" || r.status === "cancelled";

/* ---------------------------------------------------------------- bots */

/** Bots are simulated from a seed, so their answers never depend on yours. */
export function botPlan(room: BattleRoom, bot: BattlePlayer, round: number) {
  const q = room.questions[round];
  const rand = seeded(`${room.id}:${bot.id}:${round}`);
  const levelPenalty = { beginner: 0, intermediate: 0.08, advanced: 0.18, expert: 0.28 }[q.difficulty];
  const correct = rand() < Math.max(0.15, (bot.botSkill ?? 0.6) - levelPenalty);
  const wrong = q.options.map((_, i) => i).filter((i) => i !== q.correctAnswerIndex);
  const selectedIndex = correct ? q.correctAnswerIndex : wrong[Math.floor(rand() * wrong.length)];
  const responseMs = Math.round(room.secondsPerRound * 1000 * (0.15 + rand() * 0.4));
  return { selectedIndex, responseMs };
}

/* --------------------------------------------------------- submissions */

function record(room: BattleRoom, playerId: string, selectedIndex: number, at: number): BattleRoom {
  const q = room.questions[room.round];
  const limitMs = room.secondsPerRound * 1000;
  const responseMs = Math.max(0, Math.min(limitMs, at - room.roundStartsAt!));
  const correct = selectedIndex === q.correctAnswerIndex;
  const player = room.players.find((p) => p.id === playerId)!;
  const streak = correct ? player.streak + 1 : 0;
  const pts = battlePoints({ correct, responseMs, limitMs, streak });
  const submission: BattleSubmission = {
    round: room.round,
    playerId,
    selectedIndex,
    correct,
    responseMs,
    basePoints: pts.basePoints,
    timeBonus: pts.timeBonus,
    streakBonus: pts.streakBonus,
    submittedAt: at,
  };
  // Player totals are only folded in when the round closes (see closeRound).
  return { ...room, submissions: [...room.submissions, submission] };
}

export function submitAnswer(
  room: BattleRoom,
  playerId: string,
  round: number,
  selectedIndex: number,
  now: number,
): BattleRoom {
  const player = room.players.find((p) => p.id === playerId && !p.isBot);
  if (!player || !isPresent(player)) throw new BattleError("forbidden", "You are not in this match.");
  if (submissionOf(room, playerId, round)) {
    throw new BattleError("duplicate", "Your answer for this round is already locked in.");
  }
  if (room.status !== "active" || room.round !== round) {
    throw new BattleError("too_late", "That round has closed.");
  }
  if (now < room.roundStartsAt!) throw new BattleError("bad_state", "The round has not started yet.");
  if (now > room.roundEndsAt! + BATTLE.graceMs) throw new BattleError("too_late", "Time is up for this round.");
  if (selectedIndex < 0 || selectedIndex >= room.questions[round].options.length) {
    throw new BattleError("invalid", "That is not one of the options.");
  }
  return record(room, playerId, selectedIndex, now);
}

/* ----------------------------------------------------------- lifecycle */

function closeRound(room: BattleRoom, now: number): BattleRoom {
  const players = room.players.map((p) => {
    const s = submissionOf(room, p.id);
    if (!s || !s.correct) return { ...p, streak: 0 };
    return {
      ...p,
      streak: p.streak + 1,
      score: p.score + s.basePoints + s.timeBonus + s.streakBonus,
      correctCount: p.correctCount + 1,
      correctMs: p.correctMs + s.responseMs,
    };
  });
  return { ...room, players, status: "round_results", resultsEndAt: now + BATTLE.resultsMs };
}

const complete = (room: BattleRoom, now: number): BattleRoom => ({
  ...room,
  status: "completed",
  completedAt: now,
  resultsEndAt: null,
});

const cancel = (room: BattleRoom, reason: string): BattleRoom => ({
  ...room,
  status: "cancelled",
  cancelReason: reason,
  resultsEndAt: null,
});

function openRound(room: BattleRoom, round: number, startsAt: number): BattleRoom {
  return {
    ...room,
    status: "active",
    round,
    roundStartsAt: startsAt,
    roundEndsAt: startsAt + room.secondsPerRound * 1000,
    resultsEndAt: null,
  };
}

function migrateHost(room: BattleRoom, now: number): BattleRoom {
  const host = room.players.find((p) => p.id === room.hostId);
  const gone = !host || !isPresent(host) || now - host.lastSeenAt > BATTLE.hostGoneAfterMs;
  if (!gone) return room;
  const heir = humans(room)
    .filter((p) => p.id !== room.hostId && isConnected(p, now))
    .sort((a, b) => a.joinedAt - b.joinedAt)[0];
  return heir ? { ...room, hostId: heir.id } : room;
}

function step(room: BattleRoom, now: number): BattleRoom {
  if (isTerminal(room)) return room;
  if (now >= room.expiresAt) return cancel(room, "This room expired.");
  if (humans(room).length === 0) return cancel(room, "Everyone left the room.");

  const migrated = migrateHost(room, now);
  if (migrated !== room) return migrated;

  if (room.status === "active") {
    // Bots answer at their planned moment.
    if (now >= room.roundStartsAt!) {
      for (const bot of room.players) {
        if (!bot.isBot || !isPresent(bot) || submissionOf(room, bot.id)) continue;
        const plan = botPlan(room, bot, room.round);
        const at = room.roundStartsAt! + plan.responseMs;
        if (now >= at) return record(room, bot.id, plan.selectedIndex, at);
      }
    }
    if (now >= room.roundEndsAt! + BATTLE.graceMs) return closeRound(room, now);
    const waitingOn = room.players.filter((p) => isConnected(p, now) && !submissionOf(room, p.id));
    if (now >= room.roundStartsAt! && waitingOn.length === 0) return closeRound(room, now);
  }

  if (room.status === "round_results" && now >= room.resultsEndAt!) {
    const present = room.players.filter(isPresent).length;
    if (room.round + 1 >= room.questions.length || present < 2) return complete(room, now);
    return openRound(room, room.round + 1, now + BATTLE.betweenRoundsMs);
  }
  return room;
}

/** Applies every transition the clock has made due. Same reference = no change. */
export function tick(room: BattleRoom, now: number): BattleRoom {
  let current = room;
  for (let i = 0; i < 64; i++) {
    const next = step(current, now);
    if (next === current) break;
    current = next;
  }
  return current;
}

/** When a client should next ask, assuming nobody else does anything. */
export function nextTickAt(room: BattleRoom, now: number): number | null {
  if (isTerminal(room)) return null;
  if (room.status === "waiting") return null;
  if (room.status === "round_results") return room.resultsEndAt;
  const times = [room.roundEndsAt! + BATTLE.graceMs];
  if (now < room.roundStartsAt!) times.push(room.roundStartsAt!);
  for (const bot of room.players) {
    if (!bot.isBot || submissionOf(room, bot.id)) continue;
    times.push(room.roundStartsAt! + botPlan(room, bot, room.round).responseMs);
  }
  return Math.min(...times.filter((t) => t > now), room.roundEndsAt! + BATTLE.graceMs);
}

export function newPlayer(
  p: Pick<BattlePlayer, "id" | "name" | "avatar" | "level"> & { isBot?: boolean; botSkill?: number },
  now: number,
): BattlePlayer {
  return {
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    level: p.level,
    isBot: p.isBot ?? false,
    botSkill: p.botSkill ?? null,
    ready: p.isBot ?? false,
    score: 0,
    streak: 0,
    correctCount: 0,
    correctMs: 0,
    joinedAt: now,
    lastSeenAt: now,
    leftAt: null,
  };
}

export function join(room: BattleRoom, player: BattlePlayer, now: number): BattleRoom {
  const existing = room.players.find((p) => p.id === player.id);
  if (existing) {
    if (isTerminal(room)) return room;
    if (existing.leftAt === null) return room;
    // Coming back mid-match keeps the score.
    return {
      ...room,
      players: room.players.map((p) =>
        p.id === player.id ? { ...p, leftAt: null, lastSeenAt: now } : p,
      ),
    };
  }
  if (room.status === "cancelled") {
    throw new BattleError("not_joinable", room.cancelReason ?? "This room is closed.");
  }
  if (room.status !== "waiting") {
    throw new BattleError("not_joinable", "This match has already started.");
  }
  if (room.players.filter(isPresent).length >= BATTLE.maxPlayers) {
    throw new BattleError("full", `This room is full (${BATTLE.maxPlayers} players).`);
  }
  return { ...room, players: [...room.players, player] };
}

export function setReady(room: BattleRoom, playerId: string, ready: boolean): BattleRoom {
  if (room.status !== "waiting") throw new BattleError("bad_state", "The match has already started.");
  const p = room.players.find((x) => x.id === playerId && isPresent(x));
  if (!p) throw new BattleError("forbidden", "You are not in this room.");
  if (p.ready === ready) return room;
  return { ...room, players: room.players.map((x) => (x.id === playerId ? { ...x, ready } : x)) };
}

function requireHost(room: BattleRoom, playerId: string) {
  if (room.hostId !== playerId) throw new BattleError("forbidden", "Only the host can do that.");
}

export function start(room: BattleRoom, playerId: string, now: number): BattleRoom {
  requireHost(room, playerId);
  if (room.status !== "waiting") throw new BattleError("bad_state", "The match has already started.");
  const present = room.players.filter((p) => isConnected(p, now));
  if (present.length < 2) {
    throw new BattleError("not_ready", "You need at least one opponent. Share the code or add a bot.");
  }
  const notReady = present.filter((p) => !p.isBot && p.id !== room.hostId && !p.ready);
  if (notReady.length > 0) {
    throw new BattleError("not_ready", `Waiting for ${notReady.map((p) => p.name).join(", ")} to be ready.`);
  }
  // Anyone who dropped out of the lobby does not hold up the match.
  const players = room.players.filter((p) => present.includes(p)).map((p) => ({ ...p, ready: true }));
  return openRound({ ...room, players, expiresAt: now + BATTLE.matchTtlMs }, 0, now + BATTLE.countdownMs);
}

export function setBots(room: BattleRoom, playerId: string, bots: BattlePlayer[]): BattleRoom {
  requireHost(room, playerId);
  if (room.status !== "waiting") throw new BattleError("bad_state", "Bots can only join in the lobby.");
  const people = room.players.filter((p) => !p.isBot);
  if (people.filter(isPresent).length + bots.length > BATTLE.maxPlayers) {
    throw new BattleError("full", `This room is full (${BATTLE.maxPlayers} players).`);
  }
  return { ...room, players: [...people, ...bots] };
}

export function leave(room: BattleRoom, playerId: string, now: number): BattleRoom {
  if (isTerminal(room) || !room.players.some((p) => p.id === playerId && isPresent(p))) return room;
  const players =
    room.status === "waiting"
      ? room.players.filter((p) => p.id !== playerId)
      : room.players.map((p) => (p.id === playerId ? { ...p, leftAt: now, ready: false } : p));
  return tick({ ...room, players }, now);
}

/** The host may skip the results pause; nobody may skip an open question. */
export function advanceRound(room: BattleRoom, playerId: string, now: number): BattleRoom {
  requireHost(room, playerId);
  if (room.status !== "round_results") throw new BattleError("bad_state", "The round is still open.");
  return tick({ ...room, resultsEndAt: now }, now);
}

/* ------------------------------------------------------------ ranking */

/** Score, then more correct answers, then less time spent on them. */
export function rankPlayers<T extends Pick<BattlePlayer, "id" | "score" | "correctCount" | "correctMs">>(
  players: T[],
): (T & { rank: number })[] {
  const cmp = (a: T, b: T) =>
    b.score - a.score || b.correctCount - a.correctCount || a.correctMs - b.correctMs;
  const sorted = [...players].sort((a, b) => cmp(a, b) || (a.id < b.id ? -1 : 1));
  let rank = 0;
  return sorted.map((p, i) => {
    if (i === 0 || cmp(sorted[i - 1], p) !== 0) rank = i + 1;
    return { ...p, rank };
  });
}

/** Only matches between at least two people count as wins. Bots are practice. */
export const countsForRanking = (room: BattleRoom) => room.players.filter((p) => !p.isBot).length >= 2;

export function winners(room: BattleRoom): string[] {
  if (room.status !== "completed" || !countsForRanking(room)) return [];
  const eligible = room.players.filter(isPresent);
  return rankPlayers(eligible)
    .filter((p) => p.rank === 1 && p.score > 0 && !p.isBot)
    .map((p) => p.id);
}

/* ------------------------------------------------- what a client sees */

const publicQuestion = (q: Question) => ({
  id: q.id,
  type: q.type,
  question: q.question,
  options: q.options,
  difficulty: q.difficulty,
  topic: q.topic,
  concept: q.concept,
  hasHint: false,
});

/**
 * The only way room state leaves the server. The question is withheld until the
 * countdown ends, and the answer, scores and who-got-it-right are withheld until
 * the round is closed.
 */
export function toView(room: BattleRoom, viewerId: string | null, now: number): BattleView {
  const joined = room.players.some((p) => p.id === viewerId && isPresent(p));
  const open = room.status === "active" && now >= room.roundStartsAt!;
  const revealed = room.status === "round_results" || (room.status === "completed" && room.round >= 0);
  const q = room.round >= 0 ? room.questions[room.round] : null;
  const players: BattlePlayerView[] = rankPlayers(room.players).map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    level: p.level,
    isBot: p.isBot,
    isHost: p.id === room.hostId,
    isYou: p.id === viewerId,
    ready: p.ready,
    connected: isConnected(p, now),
    left: !isPresent(p),
    score: p.score,
    streak: p.streak,
    correctCount: p.correctCount,
    rank: p.rank,
    lockedIn: room.status === "active" && !!submissionOf(room, p.id),
  }));
  const mine = viewerId ? submissionOf(room, viewerId) : undefined;
  return {
    code: room.code,
    status: room.status,
    version: room.version,
    serverNow: now,
    title: room.title,
    topic: room.topic,
    difficulty: room.difficulty,
    source: room.source,
    secondsPerRound: room.secondsPerRound,
    totalRounds: room.questions.length,
    round: room.round,
    roundStartsAt: room.roundStartsAt,
    roundEndsAt: room.roundEndsAt,
    resultsEndAt: room.resultsEndAt,
    nextTickAt: nextTickAt(room, now),
    question: joined && q && (open || revealed) ? publicQuestion(q) : null,
    yourAnswer: mine?.selectedIndex ?? null,
    reveal:
      joined && q && revealed
        ? {
            correctAnswerIndex: q.correctAnswerIndex,
            explanation: q.explanation,
            entries: room.players.map((p) => {
              const s = submissionOf(room, p.id);
              return {
                playerId: p.id,
                selectedIndex: s?.selectedIndex ?? null,
                correct: s?.correct ?? false,
                basePoints: s?.basePoints ?? 0,
                timeBonus: s?.timeBonus ?? 0,
                streakBonus: s?.streakBonus ?? 0,
                responseMs: s?.responseMs ?? null,
              };
            }),
          }
        : null,
    players,
    youAreHost: room.hostId === viewerId,
    joined,
    hasBots: room.players.some((p) => p.isBot),
    countsForRanking: countsForRanking(room),
    cancelReason: room.cancelReason,
  };
}
