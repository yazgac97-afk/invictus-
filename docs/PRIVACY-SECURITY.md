# Privacy, security & psychological safety

- Local storage by default (IndexedDB). No ads, no analytics, no third-party tracking, no hidden data collection.
- Optional **PIN**: whole database encrypted with AES-256-GCM, key from PBKDF2-SHA256 (210,000 iterations). Lock screen on start; "Lock now". Forgotten PIN = unrecoverable data. Biometric lock: not implemented.
- Encrypted backups (password-protected), JSON export/import, retention (30/90/180/365 days), delete single entries, delete AI history, delete everything.
- Voice: recordings are **not stored by default**; analysis only with explicit consent; no camera/video features.
- AI: only permitted context; crisis text is blocked before any request; every request logged; user-editable "AI notes about you".
- Web research sends only the typed query.
- Notifications: optional, calm wording, "hide sensitive content on lock screen".
- Safety rules enforced in the shared system prompt and UI: no diagnosis, no medication advice, no cure promises, no manipulation, no persistence after "no", no reassurance loops, crisis → stop + 112 / trusted person / professional, "not an emergency service".
