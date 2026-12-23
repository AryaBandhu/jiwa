# Troubleshooting

## Windows SmartScreen / macOS Gatekeeper Warning

- The Windows build is **unsigned** and the macOS build is **ad-hoc signed, not notarized**.
- Verify you downloaded the release directly from [`KaranAgarwal10/jiwa/releases`](https://github.com/KaranAgarwal10/jiwa/releases) before overriding the OS warning.
- On macOS, drag **Jiwa** into **Applications** first, then grant **Microphone**, **Screen Recording**, and **Accessibility** permissions in **System Settings → Privacy & Security**.

## “Hey Jiwa” Wake Word Not Triggering (Windows)

- Open **Voice** and confirm **Enable “Hey Jiwa”** is active and you selected **Start AI voice after wake** (or **Local commands**).
- Note that **“Hey Jiwa”** and Windows local dictation use the **Windows default recording device** — check Windows Sound Settings if you use a headset mic.
- If a packaged build fails to wake, ensure `app.asar.unpacked/app/wake.json`, `wake.ps1`, `dictate.ps1`, and `speak.ps1` exist (validated automatically in v0.9.4+ builds).
- Wait for the **Listening** state before speaking a multi-word request, or say a supported one-shot command like *"Hey Jiwa, open Chrome"*.

## Microphone Open but Silent / No Audio Detected

- Open **Voice → Audio input**, pick your headset/mic explicitly, and click **Test microphone** for six seconds.
- Check if another app is holding exclusive access to the mic — Jiwa retries a busy microphone once, then reports the error.
- Make sure OS microphone permissions allow desktop apps / Jiwa to access the mic.
- Quiet mics receive a limited volume boost; stereo headsets are supported from either channel.

## API Key Errors

| Error / Symptom | Fix |
| --- | --- |
| *"Choose OpenRouter for this key."* | OpenRouter keys begin with `sk-or-`. Select **OpenRouter** (or **OpenRouter Live**). |
| *"Choose Google for this key."* | Gemini keys begin with `AIza` or `AQ.`. Select **Google / Gemini**. |
| *"Choose OpenAI for this key."* | OpenAI keys (`sk-proj-`, `sk-svcacct-`, `sk-admin-`) cannot be used for DeepSeek, TrustedRouter, or AI/ML API. |
| *"Choose TrustedRouter for this key."* | Keys starting with `sk-tr-v1-` belong to **TrustedRouter**. |
| *"Use a Vercel AI Gateway API key."* | Vercel keys start with `vck_` or `vck-`. |
| *"The environment key is active."* | An env var (e.g. `GEMINI_API_KEY`) is overriding the saved key. Unset it or manage it via environment. |
| *"Unlock the system key store…"* | Your OS keyring returned `basic_text`. Unlock it or supply the key via environment variable. |
| HTTP `403` error | Confirm the API key is valid, has billing/quota enabled, and permits the selected model. |
| OpenRouter model missing | Only models supporting both **image** and **tools** inputs (excluding `:batch`) appear in the picker. |

## Pointer Clicks Missing or Refusing to Click

- Keep **Voice → Smart mouse** turned on.
- Leave the mouse still while Jiwa moves the pointer. Moving the pointer yourself cancels a follow-up click (*"ab ispe click karo"*), so name the button again.
- Follow-up clicks expire after **15 seconds**.
- Controls painted inside a `<canvas>` (or custom web frameworks without accessibility labels) may not expose names to UI Automation / Accessibility. Try zooming or using a vision-capable AI provider.
- Duplicate button names trigger disambiguation — answer *"right wala"*, *"left wala"*, *"upar wala"*, or *"neeche wala"*.

## Window Arrangement / Layout Issues

- Exit full screen before arranging windows (especially on macOS).
- Some apps have minimum window widths that prevent tight 4–9 cell grids on small displays.
- Display `1` is primary; extra displays are numbered left-to-right, then top-to-bottom.
- On failed layouts, newly opened browser windows stay open (Jiwa does not force-close them during rollback).

## `Ctrl + Space` Shortcut Conflict

- Check **Home** to see the active shortcut if another app or OS input-source switcher already claims **Ctrl + Space**.
- On macOS, check **System Settings → Keyboard → Keyboard Shortcuts → Input Sources**, then restart Jiwa.

## Gmail Attachment Fails

- On Windows, click Attach/Upload so the standard browser **Open** dialog (`#32770`) is in the foreground before running `attach_file`.
- On macOS or websites using custom file pickers, select the file manually.

## Automatic Updates Not Installing

- Finish any running task before clicking restart after the update icon turns yellow.
- If automatic installation fails, download the latest installer manually from [Releases](https://github.com/KaranAgarwal10/jiwa/releases/latest).
- For **Windows Portable ZIP**, extract the new release into a fresh folder.

## Offline Unit Tests Failing on Reference Fixtures

- Set `JIWA_REFERENCE_ROOT` to a local Git checkout containing commit `8ffbe2c883efc585fba64ecfbaec617b4bfb1991`, then run `npm test`.
