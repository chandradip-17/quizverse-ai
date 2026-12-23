# Deployment: Vercel and Supabase

Vercel needs Supabase. Its functions do not share memory, so local demo mode would lose rooms and progress there. To host without Supabase, run `npm run build && npm start` on one ordinary server.

1. **Database.** Run `supabase/migrations/0001_schema.sql`, `0002_functions.sql` and `seed.sql`, in that order, in the Supabase SQL editor.
2. **Auth.** Under Authentication, URL Configuration, set the site URL to your domain and add `https://YOUR-DOMAIN/auth/callback` as a redirect URL. Set up custom SMTP before inviting real users, because Supabase's built-in email is heavily rate limited.
3. **Realtime.** Battles use public broadcast channels, so allow public access in the Realtime settings. The messages contain only a version number.
4. **Vercel.** Import the repository and set the variables from `.env.example`. Set `SESSION_SECRET` to a long random string. Never prefix the service role key or the Claude key with `NEXT_PUBLIC_`.
5. **Region.** Put the Vercel functions in the same region as the database. Battles make several small requests each round.
6. **Check.** Open `/api/status`. It should report `ai: true`, `accounts: true` and `realtime: "supabase"`. Then play one battle from two devices.

Quiz generation can take over a minute. The generate route asks for a longer function limit; make sure your Vercel plan allows it.
