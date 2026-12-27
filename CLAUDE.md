# La fièvre

A browser game that teaches the player French through a story. The person you're talking to is the player.

**Never reveal the story to them** in chat, plans, commit messages, screenshots or summaries. Say "a scene in the garden", not what happens. Files named `SPOILERS-*` and everything in `data/` are for you only. Decide story questions yourself.

## Read before doing anything
1. `docs/rules.md`: non-negotiables, quality bar, what a day needs before it's finished, how we work
2. `docs/status.md`: what's finished, known bugs, what's next
3. `docs/decisions.md`: what has been agreed

## Read before writing any story
4. `docs/SPOILERS-story-bible.md`: the plot. Follow it
5. `docs/SPOILERS-continuity.md`: what the player has seen, open threads, flags to bring back
6. `docs/stage-3-request.md`: standing rules for clues, exploring, drama and Soir mode
7. `docs/brief.md`: the full original brief, the player's level and the syllabus for each day
8. Day one itself, as the standard to match: `data/scene-chambre.json`, `data/scene-jardin.json`, `data/scene-nuit.json`

## Read before changing code
9. `docs/how-it-works.md`: files, story steps, checks, publishing

## Always
- Run every check in `docs/how-it-works.md` before pushing to `main`
- The player's existing save must keep working
- After each day, update `docs/status.md` and `docs/SPOILERS-continuity.md`
