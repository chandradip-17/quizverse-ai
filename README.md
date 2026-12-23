# QuizVerse AI

**Learn. Adapt. Battle. Master.**

QuizVerse AI finds what a learner does not know yet and builds the next step for them. Every answer updates a mastery score per concept. A deterministic engine uses those scores to choose the difficulty, the next question and the follow-up practice, and it says why each time. The same questions power live battles in which the server keeps the clock and the score.

## Run it

Node 20.9 or newer. No keys or accounts are needed.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and choose **Try demo**.

## What works without credentials

| Feature | No keys | With keys |
|---|---|---|
| Quizzes | Curated bank: 10 topics, 16 questions each, English | Claude writes quizzes on any topic, in 7 languages |
| Adaptive engine, scoring, XP, achievements, analytics | Full | Full |
| AI tutor | Curated notes, labelled as such | Live Claude answers |
| Battles | Full, for everyone who can reach this one server | Full, on any host, synced through the database |
| Accounts | Guest profiles only | Email sign-up, sign-in and password change |
| Storage | `.data/demo-store.json` on this machine | Neon Postgres |
| Leaderboard | Fictional players, labelled as demo data | Real registered players |

The app never presents fallback content as live AI. Each quiz and tutor answer shows its source, and **Settings** lists what is switched on.

## Turn on the full version

1. Copy `.env.example` to `.env.local`.
2. **Claude:** set `ANTHROPIC_API_KEY`. The default model, Claude Opus 5.6, requires 30-day data retention. If your organization uses zero data retention, set `ANTHROPIC_MODEL=claude-opus-5-5`.
3. **Neon:** create a project and set `DATABASE_URL` to its pooled connection string.
4. Run `npm run db:migrate` to create the tables.
5. Restart the server.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Vercel.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run check` | Lint, type-check, unit tests and production build |
| `npm test` | Unit, store, account and database permission tests |
| `npm run db:migrate` | Applies new files in `db/migrations` to `DATABASE_URL` |
| `npm run test:e2e` | Browser tests against the production build, in demo mode and against a temporary Postgres. Run `npm run build` first, and `npx playwright install chromium` once |

## Demo mode

**Try demo** creates a guest profile with eight sample sessions. They are produced by running the real engine over simulated answers, and they are labelled **Sample** everywhere. **Settings, Demo data** resets or clears the profile. A three-minute script is in [docs/DEMO.md](docs/DEMO.md).

## Documentation

- [Adaptive engine](docs/ADAPTIVE_ENGINE.md): every formula and constant
- [Architecture](docs/ARCHITECTURE.md): layers, battles, security
- [Deployment](docs/DEPLOYMENT.md): Vercel and Neon
- [Demo script](docs/DEMO.md)

## Known limits

- Without a database, the app must run as one long-lived Node process. Serverless hosts do not share its memory.
- The app sends no email. Addresses are not verified, and a forgotten password cannot be reset.
- Creating an account starts a new profile. Progress made as a guest is not moved into it.
- The curated bank is English only, with 16 questions per topic. A bank quiz can be shorter than requested.
- Days, streaks and daily challenges follow UTC.
- A host who battles with their own saved quiz may already know the questions.
- The interface has a dark theme only.
