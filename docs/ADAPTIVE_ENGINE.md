# The adaptive engine

Code: `src/lib/adaptive/engine.ts`. Constants: `src/constants/config.ts`. Tests: `tests/adaptive`.

The engine is plain arithmetic. It makes no AI calls, uses no randomness, and gives the same result for the same history. Claude may write questions, but it never decides difficulty, mastery or scores.

## Mastery: 0 to 100 for each concept

Every concept starts at 0. Each answer moves the score part of the way towards a limit set by the question's level.

```
right:  score += (ceiling - score) * gain     (never negative)
wrong:  score -= (score - floor)   * 0.30     (never negative)
```

| Level | Ceiling | Floor | Expected time |
|---|---|---|---|
| Beginner | 40 | 0 | 15 s |
| Intermediate | 65 | 10 | 20 s |
| Advanced | 85 | 25 | 30 s |
| Expert | 100 | 40 | 40 s |

- `gain` is 0.35, or 0.15 when a hint was used.
- If a right answer took more than twice the expected time, `gain` is multiplied by 0.8.

**Why ceilings?** Easy questions cannot prove deep knowledge: beginner questions alone never lift a concept above 40. **Why floors?** Missing an expert question says little about the basics, so it cannot pull a score below 40.

Example: a concept at 50. A right intermediate answer gives 50 + 15 × 0.35 = 55.3. A wrong one gives 50 − 40 × 0.30 = 38.

Bands: below 40 is weak, 40 to 64 developing, 65 to 79 strong, 80 and above mastered.

## Difficulty

- Three right answers in a row without hints raise the level by one.
- Two wrong answers in a row lower it by one.
- A right answer with a hint ends a losing run but does not count towards a rise.
- The counter resets after each change, so every move is earned again.

The opening level is the learner's average mastery over the quiz's concepts: below 25 starts at beginner, below 65 at intermediate, otherwise advanced. With no history it is intermediate.

## Choosing the next question

Each unasked question gets a cost, and the lowest wins:

| Factor | Cost |
|---|---|
| Distance from the target level | +10 per level |
| Mastery of the concept (50 if unknown) | +0.06 per point |
| Times the concept appeared this session | +3 each |
| Same concept as the previous question | +6 |
| Concept missed this session, not the previous question | −14 |
| Concept this practice is focused on | −24 |
| Position in the pool (unseen questions come first) | +0 to 4 |

So a missed concept returns after at least one other question, then level fit matters most, then weak concepts, then variety. The player shows the reason for each choice.

## Messages

| Message | Cause |
|---|---|
| Difficulty increased | Level rose |
| New challenge unlocked | Expert level reached for the first time in the session |
| Easing back a level | Level fell |
| Let's reinforce this concept | A wrong answer |
| Mastery improved | A concept moved up a band |

## Limits

The constants are design choices, not values fitted to learner data. The engine has no forgetting curve, so mastery does not decay with time.
