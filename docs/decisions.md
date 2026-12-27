# Decisions so far

No spoilers here. Later messages from the player override the brief.

## Agreed with the player
- **Hosting:** public GitHub repo, GitHub Pages from `main`, root folder: https://sianneclovis13.github.io/la-fievre/. The player knows the story files are publicly readable. Push straight to `main`.
- **Pace:** one game day per real day, starting properly on 1 January 2027. Seven new days are requested each week, and the game stays about a week ahead. This replaces "stop after each stage" from the brief's build order, but still build and finish one day at a time.
- **Days:** a new story day opens on the next real date. Missed days wait, with no guilt. Soir mode is always open.
- **Tracker:** play before 1 January is recorded, but doesn't count in the 2027 calendar.
- **Baseline test (Le médecin):** moved from stage 5 to day one. It is on the title page, optional, and disappears once done.
- **Soir mode:** never changes the story, spoils it or moves the player's place. It shares minutes, and playing it alone counts as the day. No scores, tests or corrections. "Garden and letters" wait until they fit the story.
- **French feedback:** check whole sentences, never correct what is right, and say so when unsure.
- **Approved:** stage 2 (one scene) and stage 3 (all of day one).

## Made while building
- A finished day shows a button that opens the next one early, marked "for testing", so the player can test before the real date. "Play day N again" goes back to that morning.
- Pushing to `main` was confirmed again for day two, as long as every check passes.
- Plain HTML, CSS and JavaScript modules. No build step, server or dependencies.
- The story follows what the player meant (the repaired sentence). The notes after each part come from the checker.
- An evening lasts until 4 am, so a row crocheted after midnight belongs to the same evening.
- "Play day one again" in the menu is for testing. It resets the story but keeps words, minutes and Soir mode.
- Opinion and suspicion changes from one moment count once, however often it is revisited.
- Characters sometimes tell past events in the present tense, to stay at the player's level. The player has been told.
- Word list: FrequencyWords. Word forms: Lefff. Licences are in `CREDITS.md`.
- Portraits are placeholders until the player supplies final art. Swap the files in `art/portraits/`.
- The story bible and continuity notes are in this public repository because the player asked for them to be saved in the project. They are only loaded by Claude, never by the game.
