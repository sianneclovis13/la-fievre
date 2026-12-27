# La fièvre

A small browser game for learning French. **Spoilers:** the story is in `data/`, so don't read that folder if you plan to play.

Run it locally with `python3 -m http.server` and open http://localhost:8000.

- `data/`: story, vocabulary and characters
- `art/portraits/<name>/<face>.svg`: placeholder portraits. Replace the files to swap the art
- `tests/check-data.mjs`: checks the story has no dead ends and every French word has a meaning
- `tests/play.mjs`: plays the game in a phone-sized browser (needs Playwright)
- `CREDITS.md`: sources and licences
