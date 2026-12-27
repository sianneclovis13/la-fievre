# La fièvre

A small browser game for learning French. **Spoilers:** the story is in `data/`, so don't read that folder, or any file named `SPOILERS`, if you plan to play.

Run it locally with `python3 -m http.server` and open http://localhost:8000.

- `data/`: story, vocabulary and characters
- `art/portraits/<name>/<face>.svg`: placeholder portraits. Replace the files to swap the art
- `tests/check-data.mjs`: checks the story has no dead ends and every French word has a meaning
- `js/french.js`: checks whole sentences. It only corrects when it finds a small repair that gives good French, and otherwise says it is unsure
- `js/soir.js`: Soir mode, which never touches the story
- `tests/check-french.mjs`: good sentences, beginner mistakes and unclear ones, plus every line in the story
- After changing any file in `js/` or `css/`, raise the `?v=` number in `index.html` so phones fetch the new version
- `tests/all.mjs`: runs every check
- `tests/play.mjs`: plays the game in a phone-sized browser (needs Playwright)
- `CREDITS.md`: sources and licences
