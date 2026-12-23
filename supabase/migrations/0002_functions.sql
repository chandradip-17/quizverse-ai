-- Server-only data access. Each function is one atomic unit of work, callable by
-- service_role alone. JSON shapes match src/types/index.ts (camelCase, epoch ms).

create function public.to_ms(t timestamptz) returns bigint
language sql immutable set search_path = '' as $$
  select round(extract(epoch from t) * 1000)::bigint
$$;
create function public.from_ms(ms text) returns timestamptz
language sql immutable set search_path = '' as $$
  select 'epoch'::timestamptz + (ms::bigint * interval '1 millisecond')
$$;

/* ------------------------------------------------------------- profiles */

create function public.qv_profile_json(p public.profiles) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'displayName', p.display_name, 'avatar', p.avatar, 'xp', p.xp,
    'currentStreak', p.current_streak, 'bestStreak', p.best_streak,
    'lastActiveDate', p.last_active_date, 'preferredTopics', to_jsonb(p.preferred_topics),
    'learningGoal', p.learning_goal, 'dailyGoal', p.daily_goal, 'isGuest', p.is_guest,
    'hasSampleData', p.has_sample_data, 'createdAt', public.to_ms(p.created_at))
$$;

create function public.qv_get_profile(p_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select public.qv_profile_json(p) from public.profiles p where p.id = p_id
$$;

create function public.qv_create_profile(p jsonb) returns void
language sql set search_path = '' as $$
  insert into public.profiles (id, auth_user_id, display_name, avatar, preferred_topics,
    learning_goal, daily_goal, is_guest, has_sample_data, created_at)
  values ((p->>'id')::uuid,
    case when (p->>'isGuest')::boolean then null else (p->>'id')::uuid end,
    p->>'displayName', p->>'avatar',
    array(select jsonb_array_elements_text(p->'preferredTopics')),
    p->>'learningGoal', (p->>'dailyGoal')::int, (p->>'isGuest')::boolean,
    (p->>'hasSampleData')::boolean, public.from_ms(p->>'createdAt'))
  on conflict (id) do nothing
$$;

create function public.qv_update_profile(p_id uuid, p jsonb) returns void
language sql set search_path = '' as $$
  update public.profiles set
    display_name = coalesce(p->>'displayName', display_name),
    avatar = coalesce(p->>'avatar', avatar),
    preferred_topics = case when p ? 'preferredTopics'
      then array(select jsonb_array_elements_text(p->'preferredTopics')) else preferred_topics end,
    learning_goal = coalesce(p->>'learningGoal', learning_goal),
    daily_goal = coalesce((p->>'dailyGoal')::int, daily_goal),
    has_sample_data = coalesce((p->>'hasSampleData')::boolean, has_sample_data)
  where id = p_id
$$;

create function public.qv_save_streak(p_id uuid, p jsonb) returns void
language sql set search_path = '' as $$
  update public.profiles set
    current_streak = (p->>'currentStreak')::int,
    best_streak = greatest(best_streak, (p->>'bestStreak')::int),
    last_active_date = (p->>'lastActiveDate')::date
  where id = p_id
$$;

/* -------------------------------------------------------------- quizzes */

create function public.qv_questions_json(p_quiz uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', q.id, 'type', q.type, 'question', q.question,
    'options', (select jsonb_agg(o.text order by o.position) from public.question_options o
                where o.quiz_id = q.quiz_id and o.question_id = q.id),
    'correctAnswerIndex', k.correct_position, 'explanation', k.explanation,
    'difficulty', q.difficulty, 'topic', q.topic, 'concept', q.concept, 'hint', k.hint
  ) order by q.position), '[]'::jsonb)
  from public.questions q
  join public.question_answer_keys k on k.quiz_id = q.quiz_id and k.question_id = q.id
  where q.quiz_id = p_quiz
$$;

create function public.qv_quiz_json(q public.quizzes) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', q.id, 'ownerId', q.owner_id, 'title', q.title, 'topic', q.topic, 'category', q.category,
    'difficulty', q.difficulty, 'format', q.format, 'language', q.language,
    'timeLimit', q.time_limit, 'length', q.length, 'focusConcept', q.focus_concept,
    'source', q.source, 'saved', q.saved, 'dailyDate', q.daily_date,
    'createdAt', public.to_ms(q.created_at), 'questions', public.qv_questions_json(q.id))
$$;

create function public.qv_save_quiz(p jsonb, p_battle boolean) returns void
language plpgsql set search_path = '' as $$
declare v_id uuid := (p->>'id')::uuid;
begin
  if p->>'dailyDate' is not null then
    insert into public.daily_challenges (challenge_date, topic, difficulty)
    values ((p->>'dailyDate')::date, p->>'topic', p->>'difficulty') on conflict do nothing;
  end if;
  insert into public.quizzes (id, owner_id, title, topic, category, difficulty, format, language,
    time_limit, length, focus_concept, source, saved, daily_date, is_battle, created_at)
  values (v_id, (p->>'ownerId')::uuid, p->>'title', p->>'topic', p->>'category', p->>'difficulty',
    p->>'format', p->>'language', (p->>'timeLimit')::int, (p->>'length')::int, p->>'focusConcept',
    p->>'source', (p->>'saved')::boolean, (p->>'dailyDate')::date, p_battle,
    public.from_ms(p->>'createdAt'));

  insert into public.questions (quiz_id, id, position, type, question, difficulty, topic, concept)
  select v_id, q.v->>'id', q.n - 1, q.v->>'type', q.v->>'question', q.v->>'difficulty',
    q.v->>'topic', q.v->>'concept'
  from jsonb_array_elements(p->'questions') with ordinality q(v, n);

  insert into public.question_options (quiz_id, question_id, position, text)
  select v_id, q.v->>'id', o.n - 1, o.v
  from jsonb_array_elements(p->'questions') q(v),
    jsonb_array_elements_text(q.v->'options') with ordinality o(v, n);

  insert into public.question_answer_keys (quiz_id, question_id, correct_position, explanation, hint)
  select v_id, q.v->>'id', (q.v->>'correctAnswerIndex')::int, q.v->>'explanation', q.v->>'hint'
  from jsonb_array_elements(p->'questions') q(v);
end $$;

create function public.qv_get_quiz(p_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select public.qv_quiz_json(q) from public.quizzes q where q.id = p_id and not q.is_battle
$$;

create function public.qv_set_quiz_saved(p_id uuid, p_owner uuid, p_saved boolean) returns void
language sql set search_path = '' as $$
  update public.quizzes set saved = p_saved where id = p_id and owner_id = p_owner
$$;

create function public.qv_list_quizzes(p_owner uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.qv_quiz_json(q) order by q.created_at desc), '[]'::jsonb)
  from public.quizzes q where q.owner_id = p_owner and q.saved and not q.is_battle
$$;

/* ------------------------------------------------------------- sessions */

create function public.qv_session_json(s public.quiz_sessions) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id, 'userId', s.user_id, 'quizId', s.quiz_id, 'title', s.title, 'topic', s.topic,
    'category', s.category, 'mode', s.mode, 'status', s.status, 'length', s.length,
    'version', s.version, 'startedAt', public.to_ms(s.started_at),
    'completedAt', public.to_ms(s.completed_at), 'expiresAt', public.to_ms(s.expires_at),
    'perQuestionSeconds', s.per_question_seconds, 'currentQuestionId', s.current_question_id,
    'currentServedAt', public.to_ms(s.current_served_at), 'currentHintUsed', s.current_hint_used,
    'currentPick', s.current_pick, 'engine', s.engine, 'score', s.score,
    'xpAwarded', s.xp_awarded, 'dailyDate', s.daily_date, 'isSample', s.is_sample,
    'answers', coalesce((select jsonb_agg(jsonb_build_object(
      'questionId', a.question_id, 'concept', a.concept, 'topic', a.topic,
      'difficulty', a.difficulty, 'selectedIndex', a.selected_index, 'correct', a.correct,
      'timedOut', a.timed_out, 'hintUsed', a.hint_used, 'responseMs', a.response_ms,
      'points', a.points, 'masteryBefore', a.mastery_before, 'masteryAfter', a.mastery_after,
      'targetAfter', a.target_after, 'events', a.events, 'pick', a.pick,
      'answeredAt', public.to_ms(a.answered_at)) order by a.position)
      from public.session_answers a where a.session_id = s.id), '[]'::jsonb))
$$;

create function public.qv_get_session(p_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select public.qv_session_json(s) from public.quiz_sessions s where s.id = p_id
$$;

create function public.qv_list_sessions(p_user uuid, p_limit int) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.qv_session_json(s) order by s.started_at desc), '[]'::jsonb)
  from (select * from public.quiz_sessions where user_id = p_user
        order by started_at desc limit p_limit) s
$$;

-- Compare-and-swap. Session, answers and mastery are written together or not at all.
create function public.qv_commit_session(p jsonb, p_expected int, p_mastery jsonb) returns boolean
language plpgsql set search_path = '' as $$
declare v_id uuid := (p->>'id')::uuid; v_user uuid := (p->>'userId')::uuid;
begin
  if p_expected is null then
    insert into public.quiz_sessions (id, user_id, quiz_id, title, topic, category, mode, status,
      length, version, started_at, completed_at, expires_at, per_question_seconds,
      current_question_id, current_served_at, current_hint_used, current_pick, engine, score,
      xp_awarded, daily_date, is_sample)
    values (v_id, v_user, (p->>'quizId')::uuid, p->>'title', p->>'topic', p->>'category',
      p->>'mode', p->>'status', (p->>'length')::int, 0, public.from_ms(p->>'startedAt'),
      public.from_ms(p->>'completedAt'), public.from_ms(p->>'expiresAt'),
      (p->>'perQuestionSeconds')::int, p->>'currentQuestionId',
      public.from_ms(p->>'currentServedAt'), (p->>'currentHintUsed')::boolean,
      nullif(p->'currentPick', 'null'::jsonb), p->'engine', (p->>'score')::int,
      (p->>'xpAwarded')::int, (p->>'dailyDate')::date, (p->>'isSample')::boolean)
    on conflict (id) do nothing;
  else
    update public.quiz_sessions set
      status = p->>'status', version = version + 1,
      completed_at = public.from_ms(p->>'completedAt'),
      current_question_id = p->>'currentQuestionId',
      current_served_at = public.from_ms(p->>'currentServedAt'),
      current_hint_used = (p->>'currentHintUsed')::boolean,
      current_pick = nullif(p->'currentPick', 'null'::jsonb),
      engine = p->'engine', score = (p->>'score')::int, xp_awarded = (p->>'xpAwarded')::int
    where id = v_id and user_id = v_user and version = p_expected;
  end if;
  if not found then return false; end if;

  insert into public.session_answers (session_id, question_id, position, concept, topic, difficulty,
    selected_index, correct, timed_out, hint_used, response_ms, points, mastery_before,
    mastery_after, target_after, events, pick, answered_at)
  select v_id, a.v->>'questionId', a.n - 1, a.v->>'concept', a.v->>'topic', a.v->>'difficulty',
    (a.v->>'selectedIndex')::int, (a.v->>'correct')::boolean, (a.v->>'timedOut')::boolean,
    (a.v->>'hintUsed')::boolean, (a.v->>'responseMs')::int, (a.v->>'points')::int,
    (a.v->>'masteryBefore')::numeric, (a.v->>'masteryAfter')::numeric, a.v->>'targetAfter',
    a.v->'events', nullif(a.v->'pick', 'null'::jsonb), public.from_ms(a.v->>'answeredAt')
  from jsonb_array_elements(p->'answers') with ordinality a(v, n)
  on conflict do nothing;

  insert into public.concept_mastery (user_id, concept_key, topic, concept, score, attempts,
    correct, assisted, total_ms, last_practiced_at)
  select v_user, lower(btrim(m->>'topic')) || '::' || lower(btrim(m->>'concept')), m->>'topic',
    m->>'concept', (m->>'score')::numeric, (m->>'attempts')::int, (m->>'correct')::int,
    (m->>'assisted')::int, (m->>'totalMs')::bigint, public.from_ms(m->>'lastPracticedAt')
  from jsonb_array_elements(p_mastery) m
  on conflict (user_id, concept_key) do update set
    score = excluded.score, attempts = excluded.attempts, correct = excluded.correct,
    assisted = excluded.assisted, total_ms = excluded.total_ms,
    last_practiced_at = excluded.last_practiced_at;

  if p->>'status' = 'completed' and p->>'dailyDate' is not null then
    insert into public.challenge_completions (user_id, challenge_date, session_id)
    values (v_user, (p->>'dailyDate')::date, v_id) on conflict do nothing;
  end if;
  return true;
end $$;

create function public.qv_get_mastery(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'topic', m.topic, 'concept', m.concept, 'score', m.score, 'attempts', m.attempts,
    'correct', m.correct, 'assisted', m.assisted, 'totalMs', m.total_ms,
    'lastPracticedAt', public.to_ms(m.last_practiced_at))), '[]'::jsonb)
  from public.concept_mastery m where m.user_id = p_user
$$;

/* -------------------------------------------------------------- rewards */

create function public.qv_award_xp(p_user uuid, p_events jsonb) returns int
language sql set search_path = '' as $$
  with granted as (
    insert into public.xp_events (user_id, event_key, kind, amount, created_at)
    select p_user, e->>'key', e->>'kind', (e->>'amount')::int, public.from_ms(e->>'createdAt')
    from jsonb_array_elements(p_events) e
    on conflict do nothing
    returning amount)
  select coalesce(sum(amount), 0)::int from granted
$$;

create function public.qv_list_xp(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('key', x.event_key, 'kind', x.kind,
    'amount', x.amount, 'createdAt', public.to_ms(x.created_at)) order by x.created_at), '[]'::jsonb)
  from public.xp_events x where x.user_id = p_user
$$;

create function public.qv_list_achievements(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('achievementId', a.achievement_id,
    'unlockedAt', public.to_ms(a.unlocked_at))), '[]'::jsonb)
  from public.user_achievements a where a.user_id = p_user
$$;

create function public.qv_unlock(p_user uuid, p_ids text[], p_now bigint) returns jsonb
language sql set search_path = '' as $$
  with fresh as (
    insert into public.user_achievements (user_id, achievement_id, unlocked_at)
    select p_user, i, public.from_ms(p_now::text) from unnest(p_ids) i
    on conflict do nothing
    returning achievement_id)
  select coalesce(jsonb_agg(achievement_id), '[]'::jsonb) from fresh
$$;

create function public.qv_leaderboard(p_kind text, p_since bigint, p_limit int) returns jsonb
language sql stable set search_path = '' as $$
  with recent as (
    select user_id, sum(amount)::int as xp, count(*) filter (where kind = 'battle_win')::int as wins
    from public.xp_events
    where p_since is null or created_at >= public.from_ms(p_since::text)
    group by user_id
  ), ranked as (
    select p.id, p.display_name, p.avatar, p.xp, r.xp as period_xp, r.wins
    from public.profiles p join recent r on r.user_id = p.id
    where not p.is_guest and case when p_kind = 'battle' then r.wins > 0 else r.xp > 0 end
    order by case when p_kind = 'battle' then r.wins else r.xp end desc,
             case when p_kind = 'battle' then p.xp else r.wins end desc
    limit p_limit)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'displayName', display_name,
    'avatar', avatar, 'xp', xp, 'periodXp', period_xp, 'wins', wins)
    order by case when p_kind = 'battle' then wins else period_xp end desc,
             case when p_kind = 'battle' then xp else wins end desc), '[]'::jsonb)
  from ranked
$$;

/* -------------------------------------------------------------- battles */

create function public.qv_room_json(r public.battle_rooms) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id, 'code', r.code, 'quizId', r.quiz_id, 'hostId', r.host_id, 'status', r.status,
    'version', r.version, 'title', r.title, 'topic', r.topic, 'difficulty', r.difficulty,
    'source', r.source, 'secondsPerRound', r.seconds_per_round, 'round', r.round,
    'roundStartsAt', public.to_ms(r.round_starts_at), 'roundEndsAt', public.to_ms(r.round_ends_at),
    'resultsEndAt', public.to_ms(r.results_end_at), 'createdAt', public.to_ms(r.created_at),
    'expiresAt', public.to_ms(r.expires_at), 'completedAt', public.to_ms(r.completed_at),
    'cancelReason', r.cancel_reason, 'settled', r.settled,
    'questions', public.qv_questions_json(r.quiz_id),
    'players', coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.player_id, 'name', p.name, 'avatar', p.avatar, 'level', p.level, 'isBot', p.is_bot,
      'botSkill', p.bot_skill, 'ready', p.ready, 'score', p.score, 'streak', p.streak,
      'correctCount', p.correct_count, 'correctMs', p.correct_ms,
      'joinedAt', public.to_ms(p.joined_at), 'lastSeenAt', public.to_ms(p.last_seen_at),
      'leftAt', public.to_ms(p.left_at)) order by p.joined_at, p.player_id)
      from public.battle_players p where p.room_id = r.id), '[]'::jsonb),
    'submissions', coalesce((select jsonb_agg(jsonb_build_object(
      'round', s.round, 'playerId', s.player_id, 'selectedIndex', s.selected_index,
      'correct', s.correct, 'responseMs', s.response_ms, 'basePoints', s.base_points,
      'timeBonus', s.time_bonus, 'streakBonus', s.streak_bonus,
      'submittedAt', public.to_ms(s.submitted_at)) order by s.round, s.submitted_at)
      from public.battle_submissions s where s.room_id = r.id), '[]'::jsonb))
$$;

create function public.qv_get_room(p_code text) returns jsonb
language sql stable set search_path = '' as $$
  select public.qv_room_json(r) from public.battle_rooms r
  where r.code = p_code order by r.created_at desc limit 1
$$;

create function public.qv_write_room_children(p jsonb) returns void
language plpgsql set search_path = '' as $$
declare v_id uuid := (p->>'id')::uuid;
begin
  delete from public.battle_players bp where bp.room_id = v_id
    and not exists (select 1 from jsonb_array_elements(p->'players') x where x->>'id' = bp.player_id);

  insert into public.battle_players (room_id, player_id, user_id, name, avatar, level, is_bot,
    bot_skill, ready, score, streak, correct_count, correct_ms, joined_at, last_seen_at, left_at)
  select v_id, x->>'id', case when (x->>'isBot')::boolean then null else (x->>'id')::uuid end,
    x->>'name', x->>'avatar', (x->>'level')::int, (x->>'isBot')::boolean,
    (x->>'botSkill')::numeric, (x->>'ready')::boolean, (x->>'score')::int, (x->>'streak')::int,
    (x->>'correctCount')::int, (x->>'correctMs')::int, public.from_ms(x->>'joinedAt'),
    public.from_ms(x->>'lastSeenAt'), public.from_ms(x->>'leftAt')
  from jsonb_array_elements(p->'players') x
  on conflict (room_id, player_id) do update set
    ready = excluded.ready, score = excluded.score, streak = excluded.streak,
    correct_count = excluded.correct_count, correct_ms = excluded.correct_ms,
    last_seen_at = greatest(public.battle_players.last_seen_at, excluded.last_seen_at),
    left_at = excluded.left_at;

  if (p->>'round')::int >= 0 then
    insert into public.battle_rounds (room_id, round, starts_at, ends_at)
    values (v_id, (p->>'round')::int, public.from_ms(p->>'roundStartsAt'),
      public.from_ms(p->>'roundEndsAt'))
    on conflict do nothing;
  end if;

  insert into public.battle_submissions (room_id, round, player_id, selected_index, correct,
    response_ms, base_points, time_bonus, streak_bonus, submitted_at)
  select v_id, (s->>'round')::int, s->>'playerId', (s->>'selectedIndex')::int,
    (s->>'correct')::boolean, (s->>'responseMs')::int, (s->>'basePoints')::int,
    (s->>'timeBonus')::int, (s->>'streakBonus')::int, public.from_ms(s->>'submittedAt')
  from jsonb_array_elements(p->'submissions') s
  on conflict do nothing;
end $$;

create function public.qv_create_room(p jsonb) returns boolean
language plpgsql set search_path = '' as $$
begin
  insert into public.battle_rooms (id, code, quiz_id, host_id, status, version, title, topic,
    difficulty, source, seconds_per_round, round, created_at, expires_at)
  values ((p->>'id')::uuid, p->>'code', (p->>'quizId')::uuid, p->>'hostId', p->>'status', 0,
    p->>'title', p->>'topic', p->>'difficulty', p->>'source', (p->>'secondsPerRound')::int,
    (p->>'round')::int, public.from_ms(p->>'createdAt'), public.from_ms(p->>'expiresAt'))
  on conflict do nothing;
  if not found then return false; end if;
  perform public.qv_write_room_children(p);
  return true;
end $$;

-- Compare-and-swap on version. The row lock serialises concurrent submissions.
create function public.qv_commit_room(p jsonb, p_expected int) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.battle_rooms set
    host_id = p->>'hostId', status = p->>'status', version = version + 1,
    round = (p->>'round')::int, round_starts_at = public.from_ms(p->>'roundStartsAt'),
    round_ends_at = public.from_ms(p->>'roundEndsAt'),
    results_end_at = public.from_ms(p->>'resultsEndAt'),
    expires_at = public.from_ms(p->>'expiresAt'),
    completed_at = public.from_ms(p->>'completedAt'),
    cancel_reason = p->>'cancelReason', settled = (p->>'settled')::boolean
  where id = (p->>'id')::uuid and version = p_expected;
  if not found then return false; end if;
  perform public.qv_write_room_children(p);
  return true;
end $$;

create function public.qv_touch_player(p_code text, p_player text, p_now bigint) returns void
language sql set search_path = '' as $$
  update public.battle_players bp
  set last_seen_at = greatest(bp.last_seen_at, public.from_ms(p_now::text))
  from public.battle_rooms r
  where r.id = bp.room_id and r.code = p_code and bp.player_id = p_player
    and r.status in ('waiting','active','round_results')
$$;

/* ----------------------------------------------------------------- misc */

create function public.qv_hit_rate_limit(p_key text, p_max int, p_window_ms int) returns boolean
language sql set search_path = '' as $$
  insert into public.rate_limits as r (key, count, reset_at)
  values (p_key, 1, now() + p_window_ms * interval '1 millisecond')
  on conflict (key) do update set
    count = case when r.reset_at <= now() then 1 else r.count + 1 end,
    reset_at = case when r.reset_at <= now() then excluded.reset_at else r.reset_at end
  returning count <= p_max
$$;

create function public.qv_reset_user(p_user uuid) returns void
language plpgsql set search_path = '' as $$
begin
  -- Battle snapshots stay: other players may still be in that match.
  delete from public.quizzes where owner_id = p_user and not is_battle;
  delete from public.quiz_sessions where user_id = p_user;
  delete from public.concept_mastery where user_id = p_user;
  delete from public.xp_events where user_id = p_user;
  delete from public.user_achievements where user_id = p_user;
  update public.profiles set xp = 0, current_streak = 0, best_streak = 0,
    last_active_date = null, has_sample_data = false where id = p_user;
end $$;

-- Functions are executable by everyone by default. Lock all of them down.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant all on all tables in schema public to service_role;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
