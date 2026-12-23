# Deployment: Vercel and Neon

Vercel needs a database. Its functions do not share memory, so demo mode would lose rooms and progress there. To host without one, run `npm run build && npm start` on one ordinary server.

1. **Import** the repository into Vercel. `vercel.json` sets the build command and the region.
2. **Connect Neon.** In the Neon Console open **Integrations**, add **Vercel**, choose **Link Existing Neon Account**, and pick the Vercel project and the Neon project. This sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` without anyone copying a password.
3. **Redeploy.** New settings reach only new deployments. The build runs `scripts/migrate.mjs` first, which creates or updates the tables. If a migration fails, the build stops and the live site stays as it was.
4. **Claude (optional).** Set `ANTHROPIC_API_KEY` in Vercel, then redeploy. Never prefix it with `NEXT_PUBLIC_`.
5. **Check.** Open `/api/status`. It should report `accounts: true` and `realtime: "poll"`. Then play one battle from two devices.

**Region.** `vercel.json` runs the functions in Cleveland (`cle1`), next to a Neon project in AWS US East (Ohio). If your database is elsewhere, change it to the nearest Vercel region.

**Preview deployments.** The integration gives each preview its own database branch, so testing a change does not touch live data.

**Rotating the database password** signs guests out, because their cookies are signed with a key derived from it. Set `SESSION_SECRET` to a long random string to avoid that. Accounts are not affected.

Quiz generation with Claude can take over a minute. The generate route asks for a longer function limit; make sure your Vercel plan allows it.
