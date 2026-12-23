# Voice Commands

Jiwa understands natural spoken and typed requests in **English**, **Hindi (Devanagari)**, and **Hinglish (Roman Hindi + English)**, plus additional languages configured in [`app/languages.js`](https://github.com/KaranAgarwal10/jiwa/blob/main/app/languages.js).

## Wake Phrases (Windows)

Local wake-word phrases in [`app/wake.json`](https://github.com/KaranAgarwal10/jiwa/blob/main/app/wake.json) include variations of:
- `hey jiwa`, `hey jeeva`, `hey jiva`, `hey jeewa`
- `hi jiwa`, `hello jiwa`, `okay jiwa`, `ok jiwa`
- Legacy wake variants (`hey aru`, `hi aru`, `hello aru`, etc.)

You can also say quick local wake commands directly:
- `open notepad` / `notepad kholo`
- `open calculator` / `calculator kholo` / `calculator khol do`
- `open chrome` / `chrome kholo`
- `open youtube` / `youtube kholo` / `youtube khol do`
- `youtube search` / `search youtube` / `youtube search karo`
- `scroll down` / `neeche karo`
- `scroll up` / `upar karo`
- `show numbers` / `numbers dikhao`
- `what can you do` / `help` / `tum kya kar sakte ho`
- `go to sleep` / `sleep mode`
- `stop` / `stop listening` / `ruko`

## Common Commands (Hindi / English / Hinglish)

| Category | Example Command | What Jiwa does |
| --- | --- | --- |
| **Launch apps** | *"Notepad kholo"*, *"Calculator khol do"*, *"Chrome kholo"*, *"VS Code open karo"* | Opens the app (or brings an existing window forward). Supports Hindi names like `नोटपैड`, `कैलकुलेटर`, `क्रोम`, `पेंट`, `वीएस कोड`, `कमांड प्रॉम्प्ट`, `टर्मिनल`, `एंड्रॉयड स्टूडियो`. |
| **Browse & search** | *"Naye tab mein YouTube kholo"*, *"YouTube pe jazz search karo"*, *"Google par weather search karo"*, *"Search coffee on Maps"* | Opens allowlisted sites (`youtube.com`, `google.com`) or searches in a new/active browser tab. |
| **YouTube channels** | *"YouTube kholo aur yashudeveloper ka channel dikhao"* | Runs a channel-filtered YouTube search (`sp=EgIQAg%253D%253D`). |
| **Scroll** | *"Thoda sa page neeche kar do"*, *"Aadha page neeche scroll karo"*, *"Scroll up two pages"*, *"neeche scroll karo"* | Estimates scroll distance from the window size. Follow up with *"Thoda aur"* within 15 s. |
| **Typing / dictation** | *"Jiwa, likho Hello"*, *"लिखो नमस्ते"*, *"type meeting at ten"* | Types text literally (never splits chained joiners inside dictation). |
| **Tabs** | *"agla tab"*, *"pichla tab"*, *"naya tab"*, *"Close the second tab"*, *"Reload"* | Switches, opens, closes, or reloads browser tabs. |
| **Playback** | *"Pause the video"*, *"Mute the video"*, *"Play the second video"* | Targets visible accessible player controls and verifies state; skips recognizable ads/Shorts when ranking videos. |
| **Show desktop** | *"Desktop dikhao"*, *"Windows D dabao"*, *"Show the desktop"*, *"Minimize all"* | Windows only (`Win + D`). Disabled on macOS so `Cmd + D` never duplicates files. |
| **Math** | *"Multiply twenty three by seven"* | Shows the answer (`161`) in Jiwa. |

## Chained & Follow-Up Commands

Jiwa splits chained commands using joiners like `aur`, `and`, `phir`, `fir`, `then`, `and then`, `uske baad`, `iske baad`, `khol ke`, `kholkar`, `और`, `फिर`, `उसके बाद`:

- *"Notepad kholo aur usme hello likho"*
- *"Chrome kholo phir YouTube kholo"*
- *"calculator kholo, then type 5"*
- *"Paint kholo phir isko left laga do"*

Multi-step plans support up to **8 recognized steps**, show live progress, and stop remaining steps if one fails or becomes uncertain. Saying **Resume plan** within two minutes can continue eligible window steps.

Negated commands (for example *"Chrome mat kholo"*, *"don't open 4 browsers"*, *"open Maps phir Gmail mat kholo"*) are caught by `declinedAction()` before dispatch.

## Smart Pointer & Disambiguation

Turn on **Voice → Smart mouse** (on by default).

1. **Hover first:** *"Review button par mouse le jao"* or *"Save button par mouse le jao"* — moves the pointer without clicking.
2. **Disambiguate duplicate names:** *"right wala"*, *"left wala"*, *"upar wala"*, or *"neeche wala"*.
3. **Follow-up click:** *"ab ispe click karo"* or *"click it"* within **15 seconds**. Jiwa re-verifies pointer position, active window, and target control identity.
4. **One-shot click:** *"Click the Connect button"*, *"Click the gear icon"*, *"Right-click on Save"*, *"Turn on notifications"*.
   - If the layout shifts while approaching, Jiwa adjusts up to twice while verifying target identity.
   - Switches and checkboxes are idempotent (an already-enabled switch is not clicked off).
   - Jiwa never double-clicks blindly to verify whether the first click worked.
5. **Numbered overlay:** *"numbers dikhao"* / *"show numbers"* → *"4 pe click karo"*.

> Named clicks require controls exposed via OS accessibility APIs (UIA / macOS Accessibility / AT-SPI). Buttons drawn only on a `<canvas>` may lack accessible names.

## Window Management & Multi-Display Layouts

- **Position & control:** *"Chrome ko left side mein laga do"*, *"Chrome minimize karo"*, *"Chrome band kar de"*, *"Saari windows minimize kar do"*.
- **Side by side:** *"Chrome aur Notepad side by side laga do"*, *"Safari and TextEdit side by side"*, *"Dono ko side by side laga do"*.
- **Grids (2–9 windows):** *"Open six browser windows on display 2"*, *"Open YouTube, Gmail and Maps in a grid"*, *"Open Gmail in Edge and Maps in Brave"*.
- **Swap & undo:** *"Swap sides"*, *"Swap Gmail and Maps"*, *"Move Gmail to bottom left"*, *"Undo layout"* / *"Pichla layout wapas lao"*.
- **Repeat:** *"Repeat last layout"*, *"Wahi app kholo"*.

Display `1` is primary; additional displays are numbered left-to-right, then top-to-bottom. Browser grids support **Chrome**, **Brave**, **Edge**, and **Firefox** (on Windows).

## Screenshots, Files & Gmail Drafts

- **Save screenshot:** *"Screenshot lo"* saves a PNG to `Pictures/Jiwa`.
  - *"Screenshot desktop pe save kar do"* → Desktop
  - *"Screenshot yahan save karo"* → opens folder picker
- **Select & attach file:** Use **Connections → Choose file** (or voice `select_file`). Jiwa tracks one regular file in memory (verified by device/inode/size/mtime/ctime).
- **Attach in Gmail:** *"Screenshot lo, is Gmail draft mein attach karo aur send karo."* On Windows, `attach_file` interacts only with the verified native browser **Open** dialog (`#32770`). On macOS or custom web pickers, select the file manually.

## Routines, Memory, Reminders & Research

- **Routines:** *"Save routine Work mode as open Gmail and Maps side by side"* → say *"Work mode"* to run it.
- **Preferences:** *"Remember my preferred browser is Edge"*, *"Remember my project is Jiwa"*, *"What is my project?"*, *"Forget my project"*.
- **Conversation memory:** *"What did we discuss about Mars?"*, *"Last answer"*, *"What did I ask last?"*, *"Remember the last answer as planet"*.
  - Session memory holds up to **16 entries** for **30 minutes** (or **7 days** encrypted when **Remember after restart** is enabled under **Connections → Conversation memory**).
- **Reminders & research:** *"Remind me in 10 minutes to stretch"*, *"Research in 30 minutes Mars"*, *"Research Mars in the background while open Paint"*.
  - Research queries **Wikipedia** and **Wikidata** (Devanagari topics request Hindi content), supports up to **3 concurrent lookups**, and lets you export HTML reports/slides or unsent `.eml` drafts under **Tasks**.

## Keyboard Shortcut Phrases

Defined in [`app/shortcuts.js`](https://github.com/KaranAgarwal10/jiwa/blob/main/app/shortcuts.js) (`primary` maps to `Cmd` on macOS and `Ctrl` on Windows/Linux):

| Spoken Phrase | Shortcut |
| --- | --- |
| `new tab` / `open a new tab` | `primary+t` |
| `next tab` / `previous tab` / `last tab` | `ctrl+tab` / `ctrl+shift+tab` / `primary+9` |
| `tab 1` – `tab 9` | `primary+1` – `primary+9` |
| `reopen closed tab` | `primary+shift+t` |
| `address bar` / `focus the address bar` | `primary+l` |
| `find on page` | `primary+f` |
| `zoom in` / `zoom out` / `reset zoom` | `primary+=` / `primary+-` / `primary+0` |
| `go back` / `go forward` | `primary+[` / `primary+]` (macOS), `alt+left` / `alt+right` (Win/Linux) |
| `scroll to the top` / `scroll to the bottom` | `primary+up` / `primary+down` (macOS), `ctrl+home` / `ctrl+end` (Win/Linux) |
| `select all` / `copy selection` | `primary+a` / `primary+c` |
| `bold` / `italicize` / `underline the selection` | `primary+b` / `primary+i` / `primary+u` |
| `switch apps` | `primary+tab` (macOS), `alt+tab` (Win/Linux) |
| `take a screenshot` | Copies full region (`0,0,1000,1000`) |

Supported Windows app launcher keys (`app/windows-apps.js`): `androidstudio`, `brave`, `cmd`, `edge`, `excel`, `firefox`, `outlook`, `paint`, `powershell`, `powerpoint`, `snippingtool`, `taskmanager`, `teams`, `terminal`, `vlc`, `vscode`, `whatsapp`, `word` — plus dynamically indexed `shell:AppsFolder` Store/desktop apps.
