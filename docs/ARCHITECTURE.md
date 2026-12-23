# Architecture

```
Browser ── route handlers (src/app/api) ── services ── pure engines
                                              │        (adaptive, scoring, quiz, battle)
                                              ├── Store: MemoryStore or SupabaseStore
                                              └── Claude API (optional)
```

- **Engines** (`src/lib/{adaptive,scoring,quiz,battle}`) are pure functions with no I/O. All rules live here.
- **Services** (`src/services`) load state, call an engine and commit the result.
- **Stores** (`src/lib/database`) share one interface. One contract test suite runs against both.
- **Route handlers** check the session, request origin and input (Zod), then call a service.

With all three Supabase variables set, `SupabaseStore` is used. Otherwise `MemoryStore` keeps data in memory and saves it to `.data/`.

## Consistency

Sessions and rooms carry a `version`. A write commits only if the version is unchanged; otherwise the server reloads and applies the rules again. This is what stops double submissions, also when requests arrive together. XP events have unique keys, so a reward cannot be paid twice.

## Battles

States: `waiting` → `active` → `round_results` → (next round or) `completed`, plus `cancelled`.

1. The room stores absolute server times for each phase.
2. Any read or write first applies the transitions that are due. No background worker is needed.
3. After a change, a realtime message says only "changed" with a version number.
4. Each player then fetches their own view. Answers are absent from it until the round has closed.
5. A heartbeat every 5 seconds shows presence and repairs missed messages.

Realtime uses Supabase broadcast on `battle:{CODE}`, or server-sent events in local mode.

**Scoring:** 100 for a right answer. Speed adds up to 50, falling evenly to 0 at the buzzer. A streak adds 10 for the second right answer in a row, 20 for the third, up to 50. Wrong answers score 0. Ties go to more right answers, then to less total time.

**Edge cases:** a player is shown as disconnected after 16 seconds without contact. If the host is gone for 30 seconds, another person becomes host. Lobbies close after 30 minutes. Matches won against bots only never count for rankings.

## Security

- Answer keys stay on the server until an answer is stored, or until the exam or round ends.
- The client sends only a choice. Correctness, time, score, XP and identity come from the server.
- Browser roles can read only their own rows, and can update only five profile fields. Answer keys, sessions, answers and battle tables have no browser access at all. Tests in `tests/database/rls.test.ts` check this against Postgres.
- The service role key is used only on the server.
- Guests hold a signed, HTTP-only cookie.
- Requests that change data must come from the same origin, and costly ones are rate limited.
- Topics typed by users are passed to Claude as data. Claude's output is checked against a schema and rejected if a question is malformed, duplicated or ambiguous.
