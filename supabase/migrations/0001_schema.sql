-- QuizVerse AI schema.
-- Principle: browsers never write game data. The Next.js server is the only
-- writer, through the service_role functions in 0002. Row level security lets a
-- signed-in user read their own rows and edit a few harmless profile columns.

create table public.profiles (
  id uuid primary key,
  auth_user_id uuid unique references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar text not null,
  xp integer not null default 0 check (xp >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  last_active_date date,
  preferred_topics text[] not null default '{}',
  learning_goal text not null default '' check (char_length(learning_goal) <= 200),
  daily_goal integer not null default 10 check (daily_goal between 1 and 100),
  is_guest boolean not null,
  has_sample_data boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A registered profile is its auth user; a guest has none.
  check (is_guest = (auth_user_id is null)),
  check (auth_user_id is null or auth_user_id = id)
);

create table public.quizzes (
  id uuid primary key,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  topic text not null,
  category text not null,
  difficulty text not null check (difficulty in ('beginner','intermediate','advanced','expert','adaptive')),
  format text not null check (format in ('multiple_choice','true_false','mixed')),
  language text not null,
  time_limit integer check (time_limit > 0),
  length integer not null check (length between 1 and 20),
  focus_concept text,
  source text not null check (source in ('ai','bank')),
  saved boolean not null default false,
  daily_date date,
  -- Battle snapshots are hidden from the host's own reads (see policies).
  is_battle boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index quizzes_owner_idx on public.quizzes (owner_id, created_at desc);

create table public.questions (
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  id text not null,
  position integer not null,
  type text not null check (type in ('multiple_choice','true_false')),
  question text not null,
  difficulty text not null check (difficulty in ('beginner','intermediate','advanced','expert')),
  topic text not null,
  concept text not null,
  created_at timestamptz not null default now(),
  primary key (quiz_id, id),
  unique (quiz_id, position)
);

create table public.question_options (
  quiz_id uuid not null,
  question_id text not null,
  position integer not null,
  text text not null,
  primary key (quiz_id, question_id, position),
  unique (quiz_id, question_id, text),
  foreign key (quiz_id, question_id) references public.questions (quiz_id, id) on delete cascade
);

-- Private. No policy and no grant exists for anon or authenticated.
create table public.question_answer_keys (
  quiz_id uuid not null,
  question_id text not null,
  correct_position integer not null,
  explanation text not null,
  hint text,
  primary key (quiz_id, question_id),
  foreign key (quiz_id, question_id, correct_position)
    references public.question_options (quiz_id, question_id, position) on delete cascade
);

create table public.quiz_sessions (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  title text not null,
  topic text not null,
  category text not null,
  mode text not null check (mode in ('practice','exam','adaptive')),
  status text not null check (status in ('active','completed')),
  length integer not null,
  version integer not null default 0,
  started_at timestamptz not null,
  completed_at timestamptz,
  expires_at timestamptz,
  per_question_seconds integer,
  current_question_id text,
  current_served_at timestamptz,
  current_hint_used boolean not null default false,
  current_pick jsonb,
  engine jsonb not null,
  score integer not null default 0 check (score >= 0),
  xp_awarded integer not null default 0,
  daily_date date,
  is_sample boolean not null default false,
  updated_at timestamptz not null default now()
);
create index quiz_sessions_user_idx on public.quiz_sessions (user_id, started_at desc);
create index quiz_sessions_quiz_idx on public.quiz_sessions (quiz_id);

-- The primary key is what makes a second submission impossible.
create table public.session_answers (
  session_id uuid not null references public.quiz_sessions (id) on delete cascade,
  question_id text not null,
  position integer not null,
  concept text not null,
  topic text not null,
  difficulty text not null,
  selected_index integer,
  correct boolean not null,
  timed_out boolean not null,
  hint_used boolean not null,
  response_ms integer not null check (response_ms >= 0),
  points integer not null check (points >= 0),
  mastery_before numeric(4,1) not null,
  mastery_after numeric(4,1) not null,
  target_after text not null,
  events jsonb not null default '[]',
  pick jsonb,
  answered_at timestamptz not null,
  primary key (session_id, question_id),
  unique (session_id, position)
);

create table public.concept_mastery (
  user_id uuid not null references public.profiles (id) on delete cascade,
  concept_key text not null,
  topic text not null,
  concept text not null,
  score numeric(4,1) not null check (score between 0 and 100),
  attempts integer not null check (attempts >= 0),
  correct integer not null check (correct between 0 and attempts),
  assisted integer not null default 0,
  total_ms bigint not null default 0,
  last_practiced_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, concept_key)
);

create table public.achievements (
  id text primary key,
  name text not null,
  condition text not null
);

create table public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

-- One row per reward. The primary key makes every reward claimable once.
create table public.xp_events (
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_key text not null,
  kind text not null check (kind in
    ('correct_answers','quiz_complete','daily_challenge','battle_win','battle_correct','battle_played')),
  amount integer not null check (amount between 0 and 500),
  created_at timestamptz not null default now(),
  primary key (user_id, event_key)
);
create index xp_events_time_idx on public.xp_events (created_at, user_id);

create table public.daily_challenges (
  challenge_date date primary key,
  topic text not null,
  difficulty text not null,
  created_at timestamptz not null default now()
);

create table public.challenge_completions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_date date not null references public.daily_challenges (challenge_date),
  session_id uuid not null references public.quiz_sessions (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, challenge_date)
);
create index challenge_completions_session_idx on public.challenge_completions (session_id);

create table public.battle_rooms (
  id uuid primary key,
  code text not null,
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  host_id text not null,
  status text not null check (status in ('waiting','active','round_results','completed','cancelled')),
  version integer not null default 0,
  title text not null,
  topic text not null,
  difficulty text not null,
  source text not null,
  seconds_per_round integer not null check (seconds_per_round between 5 and 120),
  round integer not null default -1,
  round_starts_at timestamptz,
  round_ends_at timestamptz,
  results_end_at timestamptz,
  created_at timestamptz not null,
  expires_at timestamptz not null,
  completed_at timestamptz,
  cancel_reason text,
  settled boolean not null default false,
  updated_at timestamptz not null default now()
);
-- A code is unique among rooms that are still open, so codes can be reused later.
create unique index battle_rooms_open_code_idx on public.battle_rooms (code)
  where status in ('waiting','active','round_results');
create index battle_rooms_code_idx on public.battle_rooms (code, created_at desc);
create index battle_rooms_quiz_idx on public.battle_rooms (quiz_id);

create table public.battle_players (
  room_id uuid not null references public.battle_rooms (id) on delete cascade,
  player_id text not null,
  user_id uuid references public.profiles (id) on delete cascade,
  name text not null,
  avatar text not null,
  level integer not null,
  is_bot boolean not null,
  bot_skill numeric(3,2),
  ready boolean not null,
  score integer not null default 0 check (score >= 0),
  streak integer not null default 0,
  correct_count integer not null default 0,
  correct_ms integer not null default 0,
  joined_at timestamptz not null,
  last_seen_at timestamptz not null,
  left_at timestamptz,
  primary key (room_id, player_id),
  -- Bots can never be mistaken for, or credited to, a real user.
  check (is_bot = (user_id is null))
);
create index battle_players_user_idx on public.battle_players (user_id);

create table public.battle_rounds (
  room_id uuid not null references public.battle_rooms (id) on delete cascade,
  round integer not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  primary key (room_id, round)
);

-- One submission per player per round, enforced by the primary key.
create table public.battle_submissions (
  room_id uuid not null,
  round integer not null,
  player_id text not null,
  selected_index integer not null,
  correct boolean not null,
  response_ms integer not null check (response_ms >= 0),
  base_points integer not null check (base_points >= 0),
  time_bonus integer not null check (time_bonus >= 0),
  streak_bonus integer not null check (streak_bonus >= 0),
  submitted_at timestamptz not null,
  primary key (room_id, round, player_id),
  foreign key (room_id, round) references public.battle_rounds (room_id, round) on delete cascade
);

create table public.rate_limits (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null
);

/* ------------------------------------------------------------- triggers */

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger quizzes_updated before update on public.quizzes
  for each row execute function public.set_updated_at();
create trigger quiz_sessions_updated before update on public.quiz_sessions
  for each row execute function public.set_updated_at();
create trigger concept_mastery_updated before update on public.concept_mastery
  for each row execute function public.set_updated_at();
create trigger battle_rooms_updated before update on public.battle_rooms
  for each row execute function public.set_updated_at();

-- profiles.xp is always the sum of xp_events.
create function public.apply_xp_event() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.profiles set xp = xp + new.amount where id = new.user_id;
  return null;
end $$;
create trigger xp_events_apply after insert on public.xp_events
  for each row execute function public.apply_xp_event();

-- Realtime: every committed room change broadcasts its version number and
-- nothing else. Clients respond by asking the server for their own view.
create function public.broadcast_battle_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(
    jsonb_build_object('version', new.version),
    'changed',
    'battle:' || new.code,
    false
  );
  return null;
end $$;
create trigger battle_rooms_broadcast after insert or update of version on public.battle_rooms
  for each row execute function public.broadcast_battle_change();

/* --------------------------------------------------- row level security */

alter table public.profiles enable row level security;
alter table public.quizzes enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.question_answer_keys enable row level security;
alter table public.quiz_sessions enable row level security;
alter table public.session_answers enable row level security;
alter table public.concept_mastery enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.xp_events enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.challenge_completions enable row level security;
alter table public.battle_rooms enable row level security;
alter table public.battle_players enable row level security;
alter table public.battle_rounds enable row level security;
alter table public.battle_submissions enable row level security;
alter table public.rate_limits enable row level security;

-- Supabase grants broad table privileges by default. Start from nothing.
revoke all on all tables in schema public from anon, authenticated;

grant select on public.profiles, public.quizzes, public.questions, public.question_options,
  public.concept_mastery, public.user_achievements, public.xp_events,
  public.challenge_completions to authenticated;
grant select on public.achievements, public.daily_challenges to anon, authenticated;
-- XP, streaks and identity columns are deliberately missing from this list.
grant update (display_name, avatar, preferred_topics, learning_goal, daily_goal)
  on public.profiles to authenticated;

create policy "read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "edit own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read own quizzes" on public.quizzes
  for select to authenticated using (owner_id = (select auth.uid()) and not is_battle);
create policy "read own questions" on public.questions
  for select to authenticated using (exists (
    select 1 from public.quizzes q
    where q.id = quiz_id and q.owner_id = (select auth.uid()) and not q.is_battle));
create policy "read own options" on public.question_options
  for select to authenticated using (exists (
    select 1 from public.quizzes q
    where q.id = quiz_id and q.owner_id = (select auth.uid()) and not q.is_battle));

create policy "read own mastery" on public.concept_mastery
  for select to authenticated using (user_id = (select auth.uid()));
create policy "read own achievements" on public.user_achievements
  for select to authenticated using (user_id = (select auth.uid()));
create policy "read own xp" on public.xp_events
  for select to authenticated using (user_id = (select auth.uid()));
create policy "read own completions" on public.challenge_completions
  for select to authenticated using (user_id = (select auth.uid()));

create policy "read achievement catalogue" on public.achievements
  for select to anon, authenticated using (true);
create policy "read daily challenges" on public.daily_challenges
  for select to anon, authenticated using (true);

-- quiz_sessions, session_answers, question_answer_keys, battle_* and rate_limits
-- have no policy and no grant. An exam in progress stores correctness, and a
-- live battle stores answers, so only the server may read them.
