-- Reference data. Safe to run more than once. Demo learners and the fictional
-- leaderboard are never written to the database (see src/lib/demo).
insert into public.achievements (id, name, condition) values
  ('first-quiz', 'First Quiz', 'Finish one quiz'),
  ('perfect-score', 'Perfect Score', 'Get every answer right in a quiz of 5 or more'),
  ('streak-3', 'Three-Day Streak', 'Finish a quiz on 3 days in a row'),
  ('streak-5', 'Five-Day Streak', 'Finish a quiz on 5 days in a row'),
  ('streak-10', 'Ten-Day Streak', 'Finish a quiz on 10 days in a row'),
  ('battle-champion', 'Battle Champion', 'Win a battle against another person'),
  ('rapid-thinker', 'Rapid Thinker', 'Give 5 correct answers under 5 seconds in one quiz'),
  ('topic-master', 'Topic Master', 'Reach 80 mastery in 3 concepts of one topic')
on conflict (id) do update set name = excluded.name, condition = excluded.condition;
