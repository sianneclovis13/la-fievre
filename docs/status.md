# Status

Update this file whenever something is finished, fixed or found. No spoilers here.

## Finished
- **Day one**, approved by the player: 345 story steps, two places, two talking characters, the cat, the clue notebook
- **Soir mode:** diary, one bedtime story, cat, blanket, fire, window, tidying up
- **Le médecin** baseline check
- Whole-sentence French checker, autosave, export and import, minutes and words recorded by real date
- The player says saving works on their Android phone

## Known bugs and limits
- No open bugs reported by the player
- **French checker:** can miss a mistake and say "I can't see anything to fix". Sometimes it is unsure where a person wouldn't be ("Je vais au la maison", "Vous parlez trop vit"). Add every wrong correction the player reports to `tests/french-cases.json`
- **Voice, microphone and sound effects** can't be tested in this environment. Ask the player
- **Length** of a day has never been timed. The target is about 20 minutes of story
- Séverine's portrait has only one expression
- The automatic playthroughs don't reach every reply branch. `check-data.mjs` checks the links for all of them
- Words missed or looked up are counted, but nothing brings them back yet

## Next: days two to seven
Read the story bible and continuity file first. Finish and publish each day before starting the next.

### Needed in the engine for day two
- Day one is hard-wired in `js/main.js`: the start step, the "Jour 1" labels, the scene list in `boot()`, `finished()`, `title()`, `restart()` and the `encounters` count
- The player's save will be at step `fin` (or `end3`) of day one. Day two must carry on from there, keeping flags, clues, questions and opinions
- Lock each new day until the next real date, using the date day one ended. Keep a way to test days early
- New places go in `PLACES` in `js/room.js` and in `data/places.json`. New characters need portraits, a sprite, and entries in `data/characters.json` and `data/clues.json`

### Promised in the brief, not built yet
- Le journal: real-date calendar for 2027, logging French done elsewhere, hours out of 365, words out of 2,500
- Weekly check-up after 7 days played: 10 questions, using only words not seen that day
- Missed words returning in later scenes, and a repeatable set of encounters
- Welcome back with a recap after a gap
- Buttons and menus moving into French as words are learned
- Voice speeding up only as listening improves
- One spy mission, one letter to answer and one crop in chapter one
- Chapter one's court event with three endings, and waking on day one after an execution
- Final art and sound

### To ask the player
- On 1 January, will they replay day one or go straight to day two? Replaying resets the story but keeps words, minutes and Soir mode

### Agreed timing
- Build Le journal (calendar and hours tracker) by 1 January 2027, when days start counting. The player said yes
- Suggested, not yet confirmed: the weekly check-up ready before day seven
