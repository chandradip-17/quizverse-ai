-- QuizVerse AI schema for plain Postgres (Neon).
-- Principle: browsers never reach the database. The Next.js server holds the
-- only connection and works through the functions in 0002 and 0003.

create table public.profiles (
  id uuid primary key,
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
  updated_at timestamptz not null default now()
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
  -- Battle snapshots are hidden from the host's own reads (see qv_get_quiz).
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

-- Kept apart so that no query for questions can return answers by accident.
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
