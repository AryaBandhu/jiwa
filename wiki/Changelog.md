# Changelog

Summary of published releases for **Jiwa**. Full notes live in [`releases/`](https://github.com/KaranAgarwal10/jiwa/tree/main/releases).

## [v0.9.4](https://github.com/KaranAgarwal10/jiwa/blob/main/releases/v0.9.4.md) *(Latest)*
Stability, security, performance, and cross-platform fixes across the desktop app, voice pipeline, UI, and release pipeline.
- **Security & reliability:** Hardened IPC `mainFrame` validation across handlers, atomic temp-file + rename persistence (`wx`, `0o600`), `runBatch()` overlap and `isDestroyed()` crash fixes, stricter provider key/403 checks, `400 ms` approval settle window, and subprocess timeouts.
- **Performance & memory:** Skipped hidden `#sky`/`#island`/reduced-motion loops, cached styles and lookups, single-pass screenshot decoding, exponential backoff in Whisper health checks, and audio/timer/listener/process leak fixes.
- **Voice, AI & controls:** Gemini/OpenRouter/Codex error & barge-in fixes, Hindi synonym (`jyada`/`ज्यादा`/`ज़्यादा`, `ghatao`/`घटाओ`) and negation matching, UTF-8 + culture fallback in `wake.ps1`/`dictate.ps1`, Windows `ia32`/extended-key and Linux AT-SPI fixes.
- **CI & packaging:** Added `check-lockfile.js`, `npm ci --ignore-scripts`, dynamic `@koromix/koffi-darwin-arm64` lockfile version lookup, unpacked Windows helper checks, architecture verification, and `extraResources` private-file scanning.

## [v0.9.3](https://github.com/KaranAgarwal10/jiwa/blob/main/releases/v0.9.3.md)
- Selectable microphone input (**Voice → Audio input**) on Windows and macOS.
- Local 6-second **Test microphone** meter.
- Stereo headset support (either channel), quiet-input boost, busy-mic retry, and clearer disconnect/block errors.

## [v0.9.2](https://github.com/KaranAgarwal10/jiwa/blob/main/releases/v0.9.2.md)
- Smart pointer hover & follow-up disambiguation (*"right wala"*, *"ab ispe click karo"* within 15 s).
- Layout-shift retry checks (up to 2 adjustments) preserving target identity.
- Improved new tabs, Maps/YouTube search, fractional scrolling (*"aadha page"*), playback pause/mute verification, reload, and spoken math.

## [v0.9.0](https://github.com/KaranAgarwal10/jiwa/blob/main/releases/v0.9.0.md)
- Multi-window layouts supporting **2 to 9 windows** across Chrome, Brave, Edge, and Firefox (Windows), plus multi-monitor placement, swap, and undo.
- Saved **routines**, named **preferences**, and local conversation search.
- One-time **reminders** and concurrent background **Wikipedia/Wikidata research** (with Hindi Devanagari support), HTML report/slide export, and unsent `.eml` drafts.
- Stronger verification for switches, icons, and video ordinals (filtering ads/Shorts).

## [v0.8.0](https://github.com/KaranAgarwal10/jiwa/blob/main/releases/v0.8.0.md)
- Multi-step task plans (up to 8 steps) with live progress and **Resume plan**.
- Encrypted 7-day **Remember after restart** conversation memory (`Connections → Conversation memory`).
- Local OCR zoom fallback for English labels on the primary display.
- Multi-site Chrome grids and memory commands (*"Wahi app kholo"*, *"Last answer"*).

## [v0.7.0](https://github.com/KaranAgarwal10/jiwa/blob/main/releases/v0.7.0.md)
- **Smart mouse** enabled by default with pointer preview animation.
- Side-by-side snapping, Chrome window tiling, 2×2 grids, monitor 2 layouts, swap/undo.
- New tab verification and minimize-all windows command.

## [v0.6.3](https://github.com/KaranAgarwal10/jiwa/blob/main/releases/v0.6.3.md)
- Initial **Test microphone** tool and busy-device retry.
- Launch self-correction (*"Chrome kholo, nahi, Calculator kholo"*) and direct negation handling.
- Windows focus recheck before typing and optional ChatGPT direct audio toggle.

## [v0.6.2](https://github.com/KaranAgarwal10/jiwa/blob/main/releases/v0.6.2.md)
- Floating bar opens with Jiwa; sidebar toggle and single Windows taskbar preview.
- Broader Windows app recognition and window reuse.
- Verified tab closing (*"Close the second tab"*).

## [v0.6.0](https://github.com/KaranAgarwal10/jiwa/blob/main/releases/v0.6.0.md)
- In-app yellow update indicator with progress bar.
- Gemini Live spoken replies, barge-in interruption, and single-phrase Windows wake commands.
- Screenshots, verified Windows file picker attachments, and opt-in Google Analytics.
