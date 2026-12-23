# Architecture

```
Browser ── route handlers (src/app/api) ── services ── pure engines
                                              │        (adaptive, scoring, quiz, battle)
                                              ├── Store: MemoryStore or PostgresStore (Neon)
                                              └── Claude API (optional)
```

- **Engines** (`src/lib/{adaptive,scoring,quiz,battle}`) are pure functions with no I/O. All rules live here.
- **Services** (`src/services`) load state, call an engine and commit the result.
- **Stores** (`src/lib/database`) share one interface. One contract test suite runs against both.
- **Route handlers** check the session, request origin and input (Zod), then call a service.

With `DATABASE_URL` set, `PostgresStore` is used. Each call is one SQL function from `db/migrations`, so it either happens completely or not at all. Otherwise `MemoryStore` keeps data in memory and saves it to `.data/`.

## Consistency

Sessions and rooms carry a `version`. A write commits only if the version is unchanged; otherwise the server reloads and applies the rules again. This is what stops double submissions, also when requests arrive together. XP events have unique keys, so a reward cannot be paid twice.

## Battles

States: `waiting` → `active` → `round_results` → (next round or) `completed`, plus `cancelled`.

1. The room stores absolute server times for each phase.
2. Any read or write first applies the transitions that are due. No background worker is needed.
3. Each player asks for their own view about once a second, and again at the moment a phase is due to end. In demo mode a push channel says "changed" instead, with only a version number.
4. The view is built per player. Answers are absent from it until the round has closed.
5. A heartbeat every 5 seconds shows presence and repairs anything missed.

Polling is a deliberate choice for serverless hosting: instances share nothing but the database. The countdown runs on the server's clock, so the delay never costs anyone time or points.

**Scoring:** 100 for a right answer. Speed adds up to 50, falling evenly to 0 at the buzzer. A streak adds 10 for the second right answer in a row, 20 for the third, up to 50. Wrong answers score 0. Ties go to more right answers, then to less total time.

**Edge cases:** a player is shown as disconnected after 16 seconds without contact. If the host is gone for 30 seconds, another person becomes host. Lobbies close after 30 minutes. Matches won against bots only never count for rankings.

## Security

- Answer keys stay on the server until an answer is stored, or until the exam or round ends.
- The client sends only a choice. Correctness, time, score, XP and identity come from the server.
- Browsers never connect to the database. Only the server holds the connection string. Any other database role starts with no access; `tests/database/accounts.test.ts` checks this against Postgres.
- Passwords are hashed with scrypt. A sign-in is a random token in an HTTP-only cookie, and the database stores only its hash. Changing the password signs out every other device.
- Sign-in attempts are limited per address and per account.
- Guests hold a signed, HTTP-only cookie.
- Requests that change data must come from the same origin, and costly ones are rate limited.
- Topics typed by users are passed to Claude as data. Claude's output is checked against a schema and rejected if a question is malformed, duplicated or ambiguous.
