# Status

Update this file whenever something is finished, fixed or found. No spoilers here.

## Finished
- **Day one**, approved by the player: 345 story steps, two places, two talking characters, the cat, the clue notebook
- **Day two**, tested, waiting for the player to play it: 486 more story steps, one new place, new characters to talk to and six new clues
- **Days:** each new day opens on the next real date and keeps everything from before
- **Soir mode:** diary, two bedtime stories, a new visitor, cat, blanket, fire, window, tidying up
- **Le médecin** baseline check
- Whole-sentence French checker, autosave, export and import, minutes and words recorded by real date
- The player says saving works on their Android phone

## Known bugs and limits
- No open bugs reported by the player
- **French checker:** can miss a mistake and say "I can't see anything to fix". Sometimes it is unsure where a person wouldn't be ("Je vais au la maison", "Vous parlez trop vit"). Add every wrong correction the player reports to `tests/french-cases.json`
- **Voice, microphone and sound effects** can't be tested in this environment. Ask the player
- **Length** of a day has never been timed. The target is about 20 minutes of story
- Séverine's portrait has only one expression
- The automatic playthroughs don't follow every reply branch in order, but every story step is opened once on a small phone, and `check-data.mjs` checks the links
- Words missed or looked up are counted, but nothing brings them back yet

## Next: days three to seven
Read the story bible and continuity file first. Finish and publish each day before starting the next.

### Adding a day
- Days are listed in `data/days.json`: start step, end step, scene files and the world it opens in. Nothing else about a day is hard-wired
- A day opens on the next real date after the one before it ended (`ended` in the save). The menu and the end-of-day screen can open it early for testing, and "Play day N again" returns to that morning
- New places go in `PLACES` in `js/room.js` and in `data/places.json`. New characters need portraits, a sprite if they walk about, and entries in `data/characters.json` and `data/clues.json`
- New clues need a picture in `js/carnet.js`. `check-data.mjs` says so if one is missing
- Start tests from `tests/saves/day2-*.json`, and add plays to `tests/play.mjs` and `tests/all.mjs`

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
- How day two felt: length, difficulty, anything flat, and whether the new sounds work
- On 1 January, will they replay from day one or carry on? Replaying resets the story but keeps words, minutes and Soir mode

### Agreed timing
- Build Le journal (calendar and hours tracker) by 1 January 2027, when days start counting. The player said yes
- Suggested, not yet confirmed: the weekly check-up ready before day seven
