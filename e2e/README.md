# UI tests (Playwright, Python)

Run against `npx vite preview --port 4173` from the repo root:

- `python3 e2e/e2e.py /tmp/shots` — every route at 412, 884 and 1920 px, no errors / horizontal overflow
- `python3 e2e/flows.py` — interactive flows (onboarding, check-in, critic resume, sim, game, exposure, experiment, PIN lock, export, palette, quick log)
- `python3 e2e/books.py` — Books module: exercise → journal, cards → spaced repetition (no duplicates), quiz, read marks, persistence, palette, EN, 360 px
- `python3 e2e/verify03.py` — 0.3 regressions: single primary action, 7-day count, knowledge-map label overlap at 1440 (panel open) and 884, simulator observations, Turkish palette search, phone overflow at 360/412

`fixtures/demo-state.json` is a separate demo profile loaded into a fresh browser context; it never touches real user data.
