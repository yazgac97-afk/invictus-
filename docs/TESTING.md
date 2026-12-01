# Test report (29 Nov 2026, v0.1.0)

## Automated
- `npm test` → **31/31 passed** (vitest): adaptive exposure (6), calibration/Brier (2), NPC engine incl. "never continues after a pushed no" and all 24 settings × 13 personalities (4), crisis detection TR/EN, distortion hints, stats (missing days = null, rolling, Pearson n≥3), voice-activity analysis, store migration/retention, PIN AES-GCM round-trip + wrong PIN rejected, planner (4 modes), SRS, content consistency (refs/concepts/ids), AI request formats for Anthropic (incl. SSE streaming), OpenAI, Gemini, Ollama, error classification, crisis blocked before any request, context permissions + send log, real model listing.
- `npm run typecheck` → clean.

## Browser E2E (Playwright + Chromium, production build)
- 40 routes × 3 viewports (cover 412×915, unfolded 884×1000, desktop 1920×1080): **0 page errors, 0 console errors, no horizontal overflow, no error boundary**.
- Interactive flows (desktop): check-in saved and persisted after reload ✓ · Inner Critic A→F with evidence court and defusion, saved to history ✓ · offline NPC replies ✓ · game round to summary ✓ · exposure plan → completed ✓ · experiment saved → outcome "no" → dashboard ✓ · analytics charts render ✓ · TR↔EN switch ✓ · daily note created ✓ · Ctrl+K palette navigation ✓ · crisis text opens 112 support panel ✓ · PIN enable → reload shows lock → wrong PIN rejected → correct PIN unlocks, plaintext copy removed ✓ · JSON export contains data and no API key ✓.

## Electron (Linux, xvfb)
- Window title, bundled app renders, `/sim` route ✓ · no Node in renderer ✓ · secret stored encrypted, renderer only gets "••••" ✓ · `{{SECRET:x}}` filled in main for requests ✓ · non-https URL blocked ✓.

## Not tested (no device/SDK here)
- Running the .exe/Setup on real Windows 11; HiDPI 2560×1440/4K (layout is fluid, but not visually checked).
- Android APK build and real Galaxy Z Fold 8 cover/inner screens, back button, keyboard, notifications, native speech plugins.
- Real AI provider calls with real keys (formats are unit-tested with mocked network).
- Microphone recording/transcription on real hardware.
