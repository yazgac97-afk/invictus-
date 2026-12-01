# Architecture

```
src/
  core/      store (state, IndexedDB, migrations, PIN encryption), crypto, idb, i18n, router (hash), platform (secrets, HTTP, TTS/STT, recording, notifications, files), ai (providers), safety (crisis screen)
  engines/   adaptive (exposure), calibration (Brier), npc (offline dialogue engine), planner (daily plan / 90-day phases), stats (series, rolling, pearson), srs (Leitner), rng
  content/   distortions, social (24 settings, 13 personalities), missions, games (15), lessons, concepts, references (verified), misc (calm scripts, values, activities, assertiveness, approach modules & scenarios, dialogues, listening stories, profile areas, phases)
  ui/        styles.css (6 themes), kit (components), Chart (zoom/pan/tooltip/export/fullscreen/compare/notes), AIChat
  screens/   one file per module (Today, DayZero, Checkin, Calm, Coach, Critic, Dialogue, Sim, Approach + RejectionLab, Exposure, Missions, Experiments, Attention, Rumination, Confidence, Happiness, Games, Academy, Journal + Manual + Weekly, KnowledgeMap, Analytics, Program, Research, Settings, Voice)
electron/    main.cjs (window, DPAPI secrets, HTTP proxy with secret placeholders, PDF), preload.cjs (contextBridge)
android/     Capacitor project (configChanges keeps the activity alive on fold/unfold)
tests/       vitest unit tests
```

## Principles
- **Clean, modular feature structure**: content (data) ↔ engines (pure, unit-tested logic) ↔ screens (UI).
- **Repository pattern / DI (lightweight)**: all persistence goes through `core/store.ts`; all network through `core/platform.http`; all AI through `core/ai.ask` (provider abstraction).
- **Local-first**: everything works offline except AI, PubMed and web research.
- **State restoration**: drafts (`useDraft`) are persisted, so folding/unfolding, navigation or restarts don't lose typed text; "Continue where you left off" stores the last route.
- **Responsive layout**: `<700px` cover-screen single column + bottom nav; `700–1199px` unfolded/tablet dual-pane (icon sidebar + main + right panel); `≥1200px` full desktop with resizable/closable/maximisable right panel, collapsible sidebar, fullscreen workspace, draggable dashboard cards and savable layouts (A/B/C).
- **Security**: Electron renderer has no Node, contextIsolation + sandbox, CSP, navigation lock, only https/local-Ollama requests from main, API keys never reach the renderer.
