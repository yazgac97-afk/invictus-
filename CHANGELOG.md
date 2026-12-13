# Changelog

## 0.3.5 — 2026-12-13
**New: Books (Kitaplar)** — a library module under *Learn* (`#/library`) built from the six books uploaded for overcoming social fear. Nothing existing was moved or changed; the menu gets one new item at the end of *Learn*.
- Books: Hope, Heimberg & Turk — *Managing Social Anxiety, Client Workbook* (3rd ed., 13 chapters); Russ Harris — *The Confidence Gap* (25); Neff & Germer — *The Mindful Self-Compassion Workbook* (25); Ellen Hendriksen — *How to Be Yourself* (19); Gillian Butler — *Overcoming Social Anxiety and Shyness Self-Help Course, Part One* (8; the uploaded file is Part One only); Jennifer Shannon — *The Shyness and Social Anxiety Workbook for Teens* (18, comic-panel content included). The second copy of the Hope workbook was a duplicate.
- 108 chapters, each fully bilingual (TR/EN) and written in our own words — summary, chapter content, fillable exercises (text, list, checklist), flashcards and a true/false quiz. Content is a summary and does not replace the books; crisis content points to 112.
- Exercises save to the Journal (folder *Kitaplar/Books*, tagged `book:<id>`) after the crisis check; unsaved answers persist as drafts. Chapter cards can be added to spaced repetition (no duplicates). Quiz answers, read marks and "continue where you left off" are kept per book.
- Each exercise links to the matching existing tool (Exposure, Inner Critic, Experiments, Missions, Journal, Quick Support…). Selected text can be highlighted or turned into notes/cards with the existing selection menu; chapters can be read aloud.
- Command palette finds books and chapters (Turkish-aware search).
- Chapters load lazily (one small chunk each), so startup size barely changes.

**Data:** schema unchanged (v1). One additive field `books` (reading progress); migration adds it empty and repairs malformed entries. Existing notes, cards, drafts, PIN and encrypted backups are untouched (tested).

**Tests:** `tests/books.test.ts` (content integrity for every chapter, routes, lazy loading, migration); `e2e/books.py` (save exercise to journal, add cards without duplicates, quiz, mark read, persistence after reload, palette, English, 360 px overflow); library routes added to `e2e/e2e.py`.

## 0.3.0 — 2026-12-12
Usability and interface pass based on the 0.2 user guide. Existing data is kept (ids, notes, drafts, PIN/encrypted backups, pins, preferences); see "Data" below.

**Required fixes**
- **Today:** one primary action. "Next step" panel with reason, duration, a single Start button and a small "2 / 6 steps" tag; "Not right now" offers 90-sec support, a lighter plan (Recovery) or skipping the step for today (a skipped step is never counted as done, undo available). Four quick actions + "More actions" (mission, AI Coach, training hub). Mode selector shows duration and purpose; changing mode asks for confirmation; the Recovery suggestion can be accepted or declined for the day. Card editor gains Move up / Move down buttons and Reset to default.
- **"8 / 7 days practised":** root cause was a rolling 7×24 h window, which touches 8 calendar dates. A shared engine (`engines/summary.ts`) now uses the last 7 local calendar days, de-duplicates by day, ignores simulated and future records, and is the single source for Today and Analytics. Real-life actions (exposure, missions incl. partial, experiments acted on) and simulations are counted separately.
- **Knowledge map:** searchable list is the default; graph mode has "selected + nearby" and "full network", zoom in/out, fit, reset, centre selection, pan/drag, keyboard selection; real-pixel sizing with ResizeObserver, 12 px minimum label size and priority-based collision-free label placement; side panel / Fold widths re-measure; system, approved and pending-AI links use different line styles with a legend.
- **Simulator observation:** each character turn now carries its own id, source (local/AI) and an observation derived only from that turn's text (length, question or not, bracketed stage directions, how it ended). A short "İyi günler." can no longer inherit "long answer + asked a question".

**Interface**
- New semantic colour tokens (Gece Laciverti default, Light, and the other themes mapped to the same tokens); theme toggle remembers the last dark theme. Radii 8/12/6, 36 px buttons, 44 px touch targets on phones, 2 px focus ring.
- Shell: 224 px menu; 52 px top bar; helper panel closed by default, 328 px (280–420, keyboard-resizable, Home resets), tabs never truncated; on screens below 1100 px it opens as an overlay drawer and closes on navigation. Tablet/Fold-open: 64 px icon rail that opens as a labelled drawer. Phones: back button, quick support, search and an overflow menu (language, theme, panel, pin). Android Back closes dialogs, palette, sheets, drawers first.
- Command palette: Turkish-aware search (İ/ı/I/i), recents and commands on empty query, Esc closes; Alt+1–5 is ignored while typing and with AltGr.
- Dialogs trap focus and return it on close. Crisis dialog: 112 with official source and check date, ways to reach a trusted person; closing it never resumes the blocked action.

**Modules**
- Check-in: Quick (3) or Full (7); every field starts empty, only answered values are saved; edit today's last record.
- Quick log (+): nothing pre-filled; last values are offered as a suggestion you must accept.
- Inner critic: stage and all fields persist across navigation/restart; defusion shows the original sentence and the distanced versions separately; starting belief is no longer pre-set.
- Missions: Done / Partly done / Didn't do it today; partial counts as action.
- Experiments: calibration header shows mean forecast, observed rate and difference with n, a "x / 5 resolved" status, outcome filter, and KaTeX formulas for the Brier score.
- Flashcards: answer hidden until "Show answer"; "Show again" returns the card after a short break instead of instantly; next due date is shown; the revealed state survives a restart.
- AI: mode and provider shown above the chat; cancel request; failed requests keep your text; three main actions + "More"; flashcards / notes from AI open as an editable draft before saving.
- Text selection menu: Highlight, Add note, Create flashcard, Explain with AI + "More".
- Settings: local search.

**Data:** schema unchanged (v1). Migration clamps the panel width to 420 px and records the last dark theme. 0.2 encrypted backups restore (tested).

## 0.2.0 — 2026-12-01
UX overhaul focused on daily usefulness. No data migration needed; 0.1 data is kept.

- **Language:** always-visible TR | EN switch in the top bar, on the lock screen and in the mobile menu; `Ctrl+Shift+L` shortcut; palette command; large switch in Settings. First run starts with a language choice.
- **First-run setup (skippable):** language → what INVICTUS is (privacy, no diagnosis, 112) → focus areas + daily time → theme and text size → start with Day Zero, a check-in or Today. Can be re-run from Settings.
- **Today:** "next step" hero with one-click start and progress ring; six quick actions; 7-day tiles (days practised, acted despite fear, average anxiety vs previous 7 days, mood) with 14-day sparklines that leave gaps for days without data; suggestions for chosen focus areas.
- **Training hub (new):** every exercise on one page grouped by goal, with search, goal filters, approximate duration, method label, how many times you logged it and when.
- **Navigation:** sidebar grouped into Daily / Training / Learn / Progress / Coach / System, collapsible sections, menu filter, pinned modules (star) at the top, breadcrumb in the top bar, recently used list. Mobile bottom bar: Today · Train · Coach · Progress · Menu; menu is a grouped bottom sheet.
- **Quick log (+):** floating button for a 15-second check-in (anxiety, mood, energy), a note to the journal, or a thought sent to the Inner Critic lab.
- **Command palette:** recent pages first, commands (language, theme, check-in, today's note, side panel, lock), keyboard hint footer; `Alt+1–5` quick jumps.
- **Foldables/tablets:** side panel starts closed below 1200 px; compact top bar; no horizontal overflow at 412 / 884 / 1920 px.
- **Android:** `APK-OLUSTUR.cmd` (Windows) and `build-apk.sh` build the signed sideload APK locally; versionCode 2.

## 0.1.0 — 2026-11-29
First release (Windows portable/installer; Android project + CI workflow).
