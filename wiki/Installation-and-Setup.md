# Installation and Setup

This page walks through downloading, installing, configuring permissions, and enabling voice control in **Jiwa**.

## Download

| Platform | Download | Notes |
| --- | --- | --- |
| Windows 10/11 (x64) | [Jiwa-Windows-Setup.exe](https://github.com/KaranAgarwal10/jiwa/releases/latest/download/Jiwa-Windows-Setup.exe) | One-click per-user NSIS installer (unsigned). |
| Windows Portable (x64) | [Jiwa-Windows-Portable.zip](https://github.com/KaranAgarwal10/jiwa/releases/latest/download/Jiwa-Windows-Portable.zip) | Extract into a folder and run `Jiwa.exe`. |
| macOS (Apple silicon) | [Jiwa-Mac-AppleSilicon.dmg](https://github.com/KaranAgarwal10/jiwa/releases/latest/download/Jiwa-Mac-AppleSilicon.dmg) | Ad-hoc signed, not notarized. Drag **Jiwa** into **Applications**. |

All versions and checksums/blockmaps are published on the [Releases page](https://github.com/KaranAgarwal10/jiwa/releases).

## First Launch

> **Unsigned / Unnotarized Builds:** The Windows installer is currently unsigned and the macOS build is ad-hoc signed without notarization. Verify the source and release before opening.

### Windows
1. Run `Jiwa-Windows-Setup.exe` (installs per-user; does not require administrator elevation).
2. If Windows SmartScreen appears, verify the download came from `KaranAgarwal10/jiwa` before choosing to run.
3. On launch, the **Jiwa** dashboard and floating bar open.

### macOS
1. Open `Jiwa-Mac-AppleSilicon.dmg` and drag **Jiwa** into **Applications**.
2. Grant the required system permissions when prompted:
   - **Microphone** — required for voice input.
   - **Screen Recording** — required for screen understanding and visual pointer checks.
   - **Accessibility** — required for mouse clicks, typing, and window arrangement.
   - **Automation** — needed for browser/app window integration where applicable.

## Connect an AI Provider

1. Open **Connections → Add API key**.
2. Select a provider (for example **Google / Gemini**, **OpenRouter**, **OpenAI**, **Vercel AI Gateway**, **DeepSeek**, **AI/ML API**, **TrustedRouter**, or a local/custom endpoint).
3. Click **Choose model** to pick a supported model (select a Live model for native real-time voice conversation).

See [API Providers](API-Providers) for the full provider matrix, environment variables, and free-tier links.

> You can try **local commands** (such as *"Open Chrome"* or *"Scroll down"*) immediately with no API key.

## Configure Voice & Microphone

### Audio Input Check (Windows & macOS)
1. Open **Voice → Audio input** and select your headset or built-in microphone.
2. Click **Test microphone** and speak for six seconds.
   - This check runs strictly locally — no audio is recorded or sent to any server.
   - Stereo headsets are supported from either channel, with limited volume boost for quiet inputs.

### Wake Word: “Hey Jiwa” (Windows)
1. Open **Voice**.
2. Choose **Start AI voice after wake** (for your connected voice provider) or **Local commands** (for the offline command list).
3. Click **Enable “Hey Jiwa”**.
4. Recognition runs locally via Windows speech recognition (`app/wake.ps1` and `app/wake.json`). No audio leaves your computer until Jiwa wakes.
   - Note: Windows local dictation and **“Hey Jiwa”** use the Windows default input device.

### Gemini Live Voice Replies
- Open **Voice → Play Gemini Live voice replies** to toggle spoken responses from Gemini Live.
- You can say *"Hey Jiwa, open Chrome"* in one phrase, or say *"Hey Jiwa"* and wait for **Listening** before speaking a longer request.

### Reply Language
- Open **Settings → Language** to choose your preferred spoken/reply language (including Auto, English, Hindi, Hinglish `hi-Latn`, and additional languages defined in `app/languages.js`).

## Floating Bar & Keyboard Controls

| Shortcut | Action |
| --- | --- |
| **Ctrl + Space** | Toggle the floating bar on Windows and macOS. Check **Home** if another app conflicts with this shortcut. |
| **Esc** | Stop the current task / interrupt foreground desktop control. |
| **Double Space** *(optional)* | Enable **Voice → Use Space shortcuts** to start/stop a live session with two quick taps. |
| **Single Space** *(while listening)* | With Space shortcuts enabled, mutes/unmutes the microphone while screen sharing continues. |

> **Tip:** To hide the floating bar without quitting, click its close button or turn off **Floating bar** in the sidebar. The shortcut hint fades after two seconds.

## Updating Jiwa

- When a new release is available, the **update icon** at the top of the dashboard turns **yellow**.
- Click it to download the update and follow the progress bar.
- Finish any active task before restarting to install.
- For the **Windows Portable ZIP**, extract the new release into a fresh folder.
- If automatic update installation fails, download the latest installer directly from [Releases](https://github.com/KaranAgarwal10/jiwa/releases/latest).
