import fs from "node:fs";
import path from "node:path";
import { conceptKey } from "@/lib/adaptive/engine";
import type {
  BattleRoom,
  ConceptMastery,
  Profile,
  Quiz,
  QuizSession,
  UserAchievement,
  XpEvent,
} from "@/types";
import type { LeaderboardRow, ProfilePatch, Store, StreakPatch } from "./store";

interface Tables {
  profiles: Record<string, Profile>;
  quizzes: Record<string, Quiz>;
  sessions: Record<string, QuizSession>;
  mastery: Record<string, Record<string, ConceptMastery>>;
  xp: Record<string, Record<string, XpEvent>>;
  achievements: Record<string, Record<string, UserAchievement>>;
  rooms: Record<string, BattleRoom>;
}

const empty = (): Tables => ({
  profiles: {},
  quizzes: {},
  sessions: {},
  mastery: {},
  xp: {},
  achievements: {},
  rooms: {},
});

const copy = <T>(v: T): T => structuredClone(v);

/**
 * Single-process store for the local demo. Every method body is synchronous, so
 * each call is atomic on Node's event loop. Optionally snapshots to a JSON file
 * so a restart in the middle of a demo loses nothing.
 */
export class MemoryStore implements Store {
  readonly kind = "memory" as const;
  private t: Tables = empty();
  private limits = new Map<string, { count: number; resetAt: number }>();
  private timer: NodeJS.Timeout | null = null;

  constructor(private file: string | null = null) {
    if (!file) return;
    try {
      this.t = { ...empty(), ...JSON.parse(fs.readFileSync(/* turbopackIgnore: true */ file, "utf8")) };
    } catch {
      // No snapshot yet, or an unreadable one: start clean.
    }
  }

  private changed() {
    if (!this.file || this.timer) return;
    const file = this.file;
    this.timer = setTimeout(() => {
      this.timer = null;
      try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(`${file}.tmp`, JSON.stringify(this.t));
        fs.renameSync(`${file}.tmp`, file);
      } catch (e) {
        // Read-only disk (serverless): keep running in memory only.
        console.warn("[demo-store] snapshots disabled:", (e as Error).message);
        this.file = null;
      }
    }, 750);
    this.timer.unref?.();
  }

  async getProfile(id: string) {
    return copy(this.t.profiles[id] ?? null);
  }
  async createProfile(p: Profile) {
    this.t.profiles[p.id] ??= copy(p);
    this.changed();
  }
  async updateProfile(id: string, patch: ProfilePatch) {
    if (this.t.profiles[id]) Object.assign(this.t.profiles[id], copy(patch));
    this.changed();
  }
  async saveStreak(id: string, s: StreakPatch) {
    if (this.t.profiles[id]) Object.assign(this.t.profiles[id], s);
    this.changed();
  }

  async saveQuiz(quiz: Quiz, opts?: { battle?: boolean }) {
    // Battle snapshots live on the room itself in this store.
    if (!opts?.battle) this.t.quizzes[quiz.id] = copy(quiz);
    this.changed();
  }
  async getQuiz(id: string) {
    return copy(this.t.quizzes[id] ?? null);
  }
  async setQuizSaved(id: string, ownerId: string, saved: boolean) {
    const q = this.t.quizzes[id];
    if (q?.ownerId === ownerId) q.saved = saved;
    this.changed();
  }
  async listQuizzes(ownerId: string) {
    return copy(
      Object.values(this.t.quizzes)
        .filter((q) => q.ownerId === ownerId && q.saved)
        .sort((a, b) => b.createdAt - a.createdAt),
    );
  }

  async getSession(id: string) {
    return copy(this.t.sessions[id] ?? null);
  }
  async commitSession(s: QuizSession, expected: number | null, mastery: ConceptMastery[] = []) {
    const current = this.t.sessions[s.id];
    if (expected === null ? current : current?.version !== expected) return false;
    this.t.sessions[s.id] = { ...copy(s), version: expected === null ? 0 : expected + 1 };
    const mine = (this.t.mastery[s.userId] ??= {});
    for (const m of mastery) mine[conceptKey(m.topic, m.concept)] = copy(m);
    this.changed();
    return true;
  }
  async listSessions(userId: string, limit: number) {
    return copy(
      Object.values(this.t.sessions)
        .filter((s) => s.userId === userId)
        .sort((a, b) => b.startedAt - a.startedAt)
        .slice(0, limit),
    );
  }
  async getMastery(userId: string) {
    return copy(Object.values(this.t.mastery[userId] ?? {}));
  }

  async awardXp(userId: string, events: XpEvent[]) {
    const mine = (this.t.xp[userId] ??= {});
    let granted = 0;
    for (const e of events) {
      if (mine[e.key]) continue;
      mine[e.key] = copy(e);
      granted += e.amount;
    }
    if (this.t.profiles[userId]) this.t.profiles[userId].xp += granted;
    this.changed();
    return granted;
  }
  async listXpEvents(userId: string) {
    return copy(Object.values(this.t.xp[userId] ?? {}).sort((a, b) => a.createdAt - b.createdAt));
  }
  async listAchievements(userId: string) {
    return copy(Object.values(this.t.achievements[userId] ?? {}));
  }
  async unlockAchievements(userId: string, ids: string[], now: number) {
    const mine = (this.t.achievements[userId] ??= {});
    const fresh = ids.filter((id) => !mine[id]);
    for (const id of fresh) mine[id] = { achievementId: id, unlockedAt: now };
    this.changed();
    return fresh;
  }

  async leaderboard(kind: "xp" | "battle", since: number | null, limit: number) {
    const rows = Object.values(this.t.profiles)
      .filter((p) => !p.isGuest)
      .map((p): LeaderboardRow => {
        const events = Object.values(this.t.xp[p.id] ?? {});
        const recent = events.filter((e) => since === null || e.createdAt >= since);
        return {
          id: p.id,
          displayName: p.displayName,
          avatar: p.avatar,
          xp: p.xp,
          periodXp: since === null ? p.xp : recent.reduce((n, e) => n + e.amount, 0),
          wins: recent.filter((e) => e.kind === "battle_win").length,
        };
      })
      .filter((r) => (kind === "battle" ? r.wins > 0 : r.periodXp > 0));
    rows.sort((a, b) =>
      kind === "battle" ? b.wins - a.wins || b.xp - a.xp : b.periodXp - a.periodXp || b.wins - a.wins,
    );
    return rows.slice(0, limit);
  }

  async createRoom(room: BattleRoom) {
    const existing = this.t.rooms[room.code];
    if (existing && existing.status !== "completed" && existing.status !== "cancelled") return false;
    this.t.rooms[room.code] = copy(room);
    this.changed();
    return true;
  }
  async getRoom(code: string) {
    return copy(this.t.rooms[code] ?? null);
  }
  async commitRoom(room: BattleRoom, expected: number) {
    const current = this.t.rooms[room.code];
    if (!current || current.version !== expected) return false;
    const seen = new Map(current.players.map((p) => [p.id, p.lastSeenAt]));
    const next = { ...copy(room), version: expected + 1 };
    for (const p of next.players) p.lastSeenAt = Math.max(p.lastSeenAt, seen.get(p.id) ?? 0);
    this.t.rooms[room.code] = next;
    this.changed();
    return true;
  }
  async touchPlayer(code: string, playerId: string, now: number) {
    const p = this.t.rooms[code]?.players.find((x) => x.id === playerId);
    if (p) p.lastSeenAt = Math.max(p.lastSeenAt, now);
  }

  async hitRateLimit(key: string, max: number, windowMs: number, now: number) {
    if (this.limits.size > 5000) {
      for (const [k, v] of this.limits) if (v.resetAt <= now) this.limits.delete(k);
    }
    const hit = this.limits.get(key);
    if (!hit || hit.resetAt <= now) {
      this.limits.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    hit.count += 1;
    return hit.count <= max;
  }

  async resetUser(userId: string) {
    for (const [id, s] of Object.entries(this.t.sessions)) if (s.userId === userId) delete this.t.sessions[id];
    for (const [id, q] of Object.entries(this.t.quizzes)) if (q.ownerId === userId) delete this.t.quizzes[id];
    delete this.t.mastery[userId];
    delete this.t.xp[userId];
    delete this.t.achievements[userId];
    const p = this.t.profiles[userId];
    if (p) Object.assign(p, { xp: 0, currentStreak: 0, bestStreak: 0, lastActiveDate: null, hasSampleData: false });
    this.changed();
  }
}
