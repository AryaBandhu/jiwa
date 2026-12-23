# Privacy and Security

Jiwa can view your screen and control your mouse and keyboard. Security and local-first privacy are core design principles.

See also [`SECURITY.md`](https://github.com/KaranAgarwal10/jiwa/blob/main/SECURITY.md) and [`ANALYTICS.md`](https://github.com/KaranAgarwal10/jiwa/blob/main/ANALYTICS.md) in the repository.

## Core Protections

- **Encrypted API keys:** Stored using your OS secure keystore (Electron `safeStorage`). Keys never leave your computer except in requests to the AI provider you selected. Plaintext `basic_text` storage is rejected.
- **Credential isolation:** `takeProviderEnvironment()` removes provider API keys from `process.env` before spawning helpers, browsers, or launched applications.
- **Local wake word:** **“Hey Jiwa”** is processed locally by Windows speech recognition. No audio leaves your machine until Jiwa wakes.
- **Scoped screen & voice sharing:** Screen frames and audio are sent only to your chosen AI provider while an active session is running. Close sensitive windows before starting a session.
- **Prompt-injection boundary:** Screen text is treated as data, never as executable instructions.
- **Verified file selection:** Active file selection is kept in memory and validated by inode/size/timestamps before attaching to a verified native browser **Open** dialog (`#32770` on Windows). Saved screenshots remain on disk after quitting.
- **Emergency stop:** Press **Esc** or click **Stop** at any time to immediately halt desktop control and voice work.

## Approval Modes

By default, Jiwa runs hands-free (`reviewMode: "never"`). Under **Connections → Approvals**, you can switch modes so Jiwa asks before executing sensitive or all actions:

| Mode | Behavior |
| --- | --- |
| `never` *(default)* | Hands-free execution without approval popups (acts immediately on uploads, sends, clicks, etc.). |
| `matters` | Prompts for review before high-impact/sensitive actions. |
| `all` | Prompts for review before actions. |

> **Warning:** In hands-free mode, automatic actions can misinterpret requests or click the wrong control (including Send, uploads, or purchases). Keep your screen visible while running sessions.

## Desktop Context & Conversation Memory

- **Connections → Share desktop context with AI** *(off by default)*: when enabled, supported requests can include open window titles and up to 12 recent Jiwa actions from the last 30 minutes (held in memory).
- **Connections → Conversation memory**: keeps up to 16 recent entries in memory for 30 minutes.
  - Enable **Remember after restart** to store encrypted history (`jiwa-history.enc`) for up to 7 days.
  - Only when **both** saved memory and desktop context sharing are on can supported requests include the last 3 saved exchanges.
  - Click **Clear memory** to remove local conversation history, saved routines, and preferences. (This does not delete data already sent to an AI provider.)

## Security Hardening in v0.9.4

- **IPC hardening:** Strict `mainFrame` validation across `resize`, `quit`, `audio`, `voice`, `waylandCommand`, `command`, and `next`; restricted `result` screen-capture replies to the floating bar main frame; removed unauthenticated `stop` fallback; capped typed `command` length at 5,000 chars; validated `ArrayBuffer.isView` on `audio`.
- **Atomic file writes:** Switched `preferences.json`, `jiwa-history.enc`, `studio` tasks, GNOME session tokens, and theme/sound prefs to atomic temp-file (`wx`, `0o600`) + `renameSync`.
- **Provider hardening:** Rejected unknown providers in `checkKey()`, rejected HTTP `403` for all providers, blocked OpenAI `sk-svcacct-`/`sk-admin-` keys on DeepSeek and TrustedRouter, and hardened the `pulse` window with navigation/popup guards.
- **Approval & subprocess safety:** Enforced the `400 ms` settle window on global shortcut approvals, added timeouts to `paste.js:owns()` and `Portal.send()`, and hardened `research.js` with `O_NOFOLLOW` and `bytesRead` verification.
- **Packaging verification:** `scripts/verify-sources.js` scans `app.asar` and `extraResources` to prevent private files (`.env`, `.npmrc`, keys, certs, `preferences.json`) from entering release builds.

## Optional Usage Analytics

Usage analytics is **off by default**. Toggle it on Windows/macOS via **Activity → Share usage with Google Analytics**.

- Runs inside a separate sandboxed Electron session serving `https://jiwa.invalid/` in memory (no preload, no Node access, no device permissions, no dashboard access).
- **Never receives** commands, API keys, screenshots, recordings, or model responses.
- Predefined events: `first_opt_in`, `desktop_open`, `desktop_close`, `active_minute`, `command_started`, `voice_started`, `update_downloaded`, `update_installed`.
- Event-scoped dimensions: `desktop_version`, `desktop_os`, `provider_group` (plus optional `active_seconds` metric).
- Turning analytics off stops future events and clears local analytics storage (it does not delete events already received by Google). See [Google's Privacy Policy](https://policies.google.com/privacy).

## Reporting a Security Issue

Please **do not open a public GitHub issue** for security vulnerabilities.

- For repository/fork maintenance issues: contact **Karan Agarwal** via [GitHub](https://github.com/KaranAgarwal10) or [LinkedIn](https://www.linkedin.com/in/karan-agarwal-ai/).
- For upstream disclosures (per [`SECURITY.md`](https://github.com/KaranAgarwal10/jiwa/blob/main/SECURITY.md)): direct message **@aru_code** or **@yashudeveloper** on Instagram with reproduction steps.
