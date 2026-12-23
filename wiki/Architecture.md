# Architecture

Jiwa is an **Electron** desktop application (`electron ^45.7.0`, Node.js `>=22.13.0`) combining native OS input/accessibility bindings (`koffi`), local OCR (`tesseract-wasm`), WebSocket live-audio streaming (`ws`), and an auto-updater (`electron-updater`).

## Repository Layout

```text
jiwa/
├── app/                   # Electron main process, renderer windows, voice & AI modules
│   ├── main.js            # Main process entrypoint & IPC registration
│   ├── preload.js         # Sandboxed preload bridge for dashboard
│   ├── bar.*, island.*    # Floating bar & notch/island status UI
│   ├── menu.*, pulse.*    # Tray menu & audio chime/pulse overlay
│   ├── setup.*, coach.*   # Onboarding & contextual hints
│   ├── jiwa*.js/css/html  # Jiwa command translation & view logic
│   ├── controls/          # Accessibility reading, pointer guards, review UI & OS drivers
│   │   ├── windows.js     # Windows UI Automation driver
│   │   ├── mac.js         # macOS Accessibility driver
│   │   ├── linux.js       # Linux AT-SPI driver
│   │   ├── guard.js       # Pre-/post-action verification guard
│   │   ├── map.js         # Control bounding-box map
│   │   ├── review.*       # Action approval/review overlay
│   │   └── worker.js      # Isolated worker for accessibility reads
│   ├── headless/          # Terminal CLI runner (opensky-cli)
│   │   ├── cli.js         # Argument parsing, provider selection & NDJSON output
│   │   ├── runner.js      # Headless action execution loop
│   │   ├── target.js      # Display/window binding & keyboard driver
│   │   └── approve.js     # Terminal confirmation prompt
│   ├── wake.ps1 / .json   # Windows local “Hey Jiwa” speech recognition helper
│   ├── dictate.ps1        # Windows local dictation helper
│   ├── speak.ps1          # Windows speech synthesis helper
│   └── gnome-portal.py    # Linux GNOME/Wayland RemoteDesktop portal helper
├── assets/                # App icon, tray icons, SVG logo
├── docs/                  # End-user desktop guide (guide.md)
├── media/                 # Screenshots, social card & animated demo GIF
├── packaging/             # macOS entitlements (entitlements.mac.plist)
├── releases/              # Versioned release notes (v0.6.0.md – v0.9.4.md)
├── scripts/               # Dev launcher, integration checks, packaging & verification
├── test/                  # Node built-in test runner suite (node --test)
├── wiki/                  # Source Markdown for this GitHub Wiki
└── .github/workflows/     # Release builds (release.yml) & wiki sync (sync-wiki.yml)
```

## Core Subsystems

### 1. Command & Planning Pipeline
- `app/jiwa-commands.js` — Strips wake prefixes (`Hey Jiwa`, etc.), translates Hindi/Hinglish shortcuts (`translateCommand`), parses YouTube/Google searches (`search`), and splits chained commands (`splitCommand`).
- `app/commands.js` — Local command parser, app aliases (English + Devanagari), chord normalization (`normalizeShortcut`), and negation guard (`declinedAction`).
- `app/shortcuts.js` — Cross-platform phrase-to-shortcut mapping (`primary` → `Cmd` on macOS, `Ctrl` on Windows/Linux).
- `app/task-plan.js` — Multi-step execution planner (up to 8 steps) with partial progress snapshots and resume support.
- `app/workflows.js` — Saved routines and user preferences.

### 2. AI & Voice Pipeline
- `app/providers.js` — Central registry of providers, models, encrypted key slots, env isolation, and key format validation.
- Live audio clients: `app/gemini.js` / `app/gemini-wire.js` (Gemini Live), `app/realtime.js` (OpenAI Realtime), `app/openrouter.js` (OpenRouter Live + tool-calling).
- Chat/vision tool-calling clients: `app/chat-completions.js`, `app/chat-stream.js`, `app/openai.js`, `app/deepseek.js`, `app/vercel.js`, `app/aimlapi.js`, `app/trustedrouter.js`, `app/codex.js`.
- Local inference: `app/local-vision.js`, `app/local-services.js`, `app/minicpm.js`, `app/whisper.js`, `app/on-device.js`.
- Audio & speech: `app/audio.js`, `app/mic-input.js`, `app/mic-check.js`, `app/speech.js`, `app/voice-math.js`, `app/double-space.js`.

### 3. Screen Verification & Desktop Control
- `app/controls/guard.js` & `app/evidence.js` — Captures before/after frames and accessibility maps to verify action outcomes (`expectation()`, `proves()`, `Attempts`, `Progress`).
  - Rejects false positives like spinning indicators alone.
  - Blocks duplicate unconfirmed input on repeated retries.
  - Enforces a `400 ms` settle window on approval shortcuts.
- `app/visual-target.js` & `app/label-worker.js` — Resolves spoken targets, ordinals (e.g., *"play the second video"* while filtering ads/Shorts), and local OCR fallback (`tesseract-wasm`).
- `app/window-control.js`, `app/layout.js`, `app/bar-bounds.js`, `app/browser-tabs.js` — Multi-monitor window snapping, 2–9 window grids, swap/undo, and browser tab operations.
- `app/native.js` — Cross-platform native keyboard/mouse input via `koffi`.
- `app/windows-apps.js` — Safe Windows app launcher (known paths, Store apps via `GetPackagesByPackageFamily`, `shell:AppsFolder` index with strict symlink/executable checks, no arbitrary `PATH` execution).

### 4. Persistence, Memory & Background Tasks
- `app/settings.js` — Atomic writes (`wx`, `0o600` temp file + `renameSync`) for `preferences.json`.
- `app/context-memory.js` — In-memory 16-entry / 30-min conversation history with optional 7-day OS-encrypted persistence (`jiwa-history.enc`).
- `app/task-files.js` — Screenshot saving (`Pictures/Jiwa` by default), regular-file identity checks (`dev`/`ino`/`size`/`mtime`/`ctime`), and verified Windows `#32770` browser Open dialog attachment.
- `app/research.js` — Concurrent background Wikipedia/Wikidata research (max 3), HTML report/slide export, and unsent `.eml` draft generation.
- `app/analytics.js` — Opt-in GA4 telemetry isolated in an in-memory `https://jiwa.invalid/` sandboxed Electron session.

### 5. Packaging & Verification
`electron-builder` packages only `app/**` and `assets/**` (plus `LICENSE` as `extraResources`). After packing, `scripts/verify-package.js` calls `scripts/verify-sources.js` to compare `app.asar` byte-for-byte against source files in both directions, ensuring:
- No private files (`.env`, `.npmrc`, `.git`, keys, certs, `preferences.json`) leak into the package or `extraResources`.
- No build tools leak into the shipped app.
- Platform-specific unpacked helpers are present (`wake.json`, `wake.ps1`, `dictate.ps1`, `speak.ps1` on Windows; `gnome-portal.py` on Linux).
- Correct architecture native binary (`koffi-<platform>-<arch>/koffi.node`) is bundled.

## CI/CD Release Pipeline

Defined in [`.github/workflows/release.yml`](https://github.com/KaranAgarwal10/jiwa/blob/main/.github/workflows/release.yml):
1. Pushing a tag matching `v*` (or running `workflow_dispatch`) validates that the tag matches `package.json` `version` and creates a draft GitHub release using `releases/<tag>.md`.
2. **Windows job** (`windows-latest`, Node 24): runs `node scripts/check-lockfile.js`, `npm ci --ignore-scripts`, `npx electron-builder --win --x64 --publish never`, `node scripts/verify-update.js win32 x64`, and uploads installer, portable ZIP, blockmap, and `latest.yml`.
3. **macOS job** (`macos-15-intel`, Node 24): verifies lockfile, installs `@koromix/koffi-darwin-arm64` pinned from `package-lock.json`, builds ad-hoc signed `dmg`/`zip` for `arm64`, verifies update metadata, and uploads artifacts + `latest-mac.yml`.
4. **Publish job** (`ubuntu-latest`): checks that all 10 expected release assets are uploaded and non-empty before flipping the release from draft to published latest.
