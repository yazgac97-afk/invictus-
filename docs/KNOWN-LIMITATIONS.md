# Known limitations (v0.1.0)

1. **Android APK not built here.** No Android SDK/Gradle access in this environment. The Capacitor project and GitHub Actions workflow are ready; nothing fake was produced.
2. **Windows builds not executed on Windows.** Built on Linux; Electron shell smoke-tested on Linux. The `.exe` file icon is the default Electron icon because editing exe resources requires Wine (the window/taskbar icon is INVICTUS'). Building on a Windows CI runner fixes this.
3. **Voice input on Windows** needs an OpenAI or Gemini key (Chromium's built-in speech recognition doesn't work inside Electron). Read-aloud works offline with installed Windows voices; Turkish voice depends on the Windows Turkish language pack.
4. **Content below targets**: 15/15 games, 143 game items — 121 authored questions + 22 attention-switch items (target 300+), 38 missions (100+), 12 lessons (60+), 37 concepts (200+ incl. flashcards), 24 settings × 13 personalities with an offline engine (120+ authored scenarios not yet written), 3 branching approach scenarios (50+), 4 audio calm scripts (30+). Counts are shown honestly in Settings → About.
5. **Biometric lock** not implemented (PIN only).
6. **Panels**: right panel is resizable/closable/maximisable, sidebar collapsible, dashboard cards draggable/hideable, layouts savable; panels cannot be freely re-docked like Thinkorswim.
7. **Animations** use CSS/SVG (no Rive/Lottie). Character faces are original abstract SVGs.
8. **Desktop reminders** fire only while the app is running.
9. **AI web research** works with Anthropic (web_search tool) or Gemini (Google Search grounding); other providers can use the PubMed tab.
10. **Speech-recognition plugin** (`@capacitor-community/speech-recognition` 7.x) on Capacitor 8 is unverified until the first CI build.
11. Real AI calls weren't exercised with a live key in this environment.
