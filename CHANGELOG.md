# Changelog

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
