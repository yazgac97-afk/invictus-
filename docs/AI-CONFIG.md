# AI configuration

Settings → AI configuration:
1. Choose a provider: **Anthropic**, **OpenAI**, **Google Gemini**, **OpenAI-compatible endpoint**, **Local Ollama** (`http://localhost:11434`).
2. Paste the API key → **Save**. On Windows it is encrypted with DPAPI (Electron `safeStorage`) in the main process; the renderer only ever sees "••••". Keys are never in source code or exports.
3. **Fetch models** lists the provider's real models (no hard-coded names) → pick one.
4. **Test connection**.
5. Optional: temperature, max response length, streaming (Anthropic & OpenAI-compatible), web research (Anthropic `web_search` tool / Gemini Google Search grounding), speech recognition (OpenAI Whisper or Gemini for Windows voice input).
6. **Context permissions** decide which record summaries may be sent. "Show personal context sent to AI" shows the exact text. Every call is logged (Settings → AI → "What was sent to AI?").
7. Token usage is read from provider responses; cost = your entered $/1M prices (the app never invents prices).

Without AI, all core modules work offline (offline NPC engine, scripted inner dialogue, distortion hints, planners, analytics).
