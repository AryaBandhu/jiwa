# API Providers

Jiwa supports cloud live-voice models, chat/vision tool-calling APIs, OpenAI-compatible custom gateways, and local models. All provider routing, defaults, environment variables, and key validation rules are defined in [`app/providers.js`](https://github.com/KaranAgarwal10/jiwa/blob/main/app/providers.js).

## Supported Cloud & Gateway Providers

| Provider ID | Display Name | Environment Variable | Default Model | Access / Notes |
| --- | --- | --- | --- | --- |
| `gemini` | Google (Gemini Live) | `GEMINI_API_KEY` | `gemini-4-live` | Live models: `gemini-4-live`, `gemini-3.8-live`. [Google AI Studio](https://aistudio.google.com/apikey) offers a limited free tier. |
| `google` | Google | `GEMINI_API_KEY` | `gemini-4-neon` | Shares encrypted key slot (`geminiSecret`) with `gemini`. |
| `api` | OpenAI (Realtime) | `OPENAI_API_KEY` | `gpt-realtime-2.1` | Overridable with `OPENSKY_MODEL`. Paid API ([OpenAI keys](https://platform.openai.com/api-keys)). |
| `openai` | OpenAI | `OPENAI_API_KEY` | `gpt-6.1-terra` | Shares encrypted key slot (`secret`) with `api`. |
| `openrouter` | OpenRouter | `OPENROUTER_API_KEY` | `openai/gpt-6.1-terra` | Requires a model with **image** and **tools** support. Selected `:free` models available ([OpenRouter keys](https://openrouter.ai/keys)). |
| `routerlive` | OpenRouter (Live) | `OPENROUTER_API_KEY` | `google/gemini-3.8-live` | Shares encrypted key slot (`routerSecret`) with `openrouter`. |
| `vercel` | Vercel AI Gateway | `AI_GATEWAY_API_KEY` | `openai/gpt-6.1-terra` | Uses Vercel AI Gateway key (`vck_...` / `vck-...`). |
| `deepseek` | DeepSeek | `DEEPSEEK_API_KEY` | `deepseek-flash` | Dedicated `deepseekSecret` slot. |
| `trustedrouter` | TrustedRouter | `TRUSTEDROUTER_API_KEY` | `anthropic/claude-haiku-5.5` | Dedicated `trustedRouterSecret` slot. |
| `aimlapi` | AI/ML API | `AIMLAPI_API_KEY` | `openai/gpt-6.1-terra` | Paid API ([AI/ML API keys](https://aimlapi.com/app/keys)). Public catalog cached for 60 s. |
| `custom` | OpenAI-compatible API | `OPENSKY_CUSTOM_API_KEY` + `OPENSKY_CUSTOM_BASE_URL` | *(user-supplied)* | Key is bound to the exact normalized base URL. |

## Local & Subscription Options

| Provider ID | Default Model | Notes |
| --- | --- | --- |
| *(Local commands)* | None | Free offline shortcuts (`Open Chrome`, `Scroll down`, etc.) with no API key required. |
| `ollama` | `qwen3-vl:2b-instruct` | Uses a locally installed Ollama vision model. Repeat detection supported. |
| `here` | `qwen3-vl-2b` | On-device model identifier. |
| `studio` | *(user-selected)* | Local LM Studio–compatible server (`studioId`). Repeat detection supported. |
| `minicpm` | `MiniCPM-o 4.5` | Local multimodal option (`shareControls` disabled automatically). |
| `chatgpt` | *(selected via Codex catalog)* | Subscription-based Codex protocol integration. Supports optional `localVoice` and `priority`/`ultrafast` tiers when available. |

## Fallback Priority

When checking for an available configured key, `availableKey()` uses this order:

`gemini` → `api` → `openrouter` → `vercel` → `deepseek` → `trustedrouter` → `aimlapi`

Adding another provider key does not reroute existing requests if a higher-priority key is already active.

## Environment Variable Isolation

At startup, `takeProviderEnvironment()` extracts only recognized provider variables (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `AI_GATEWAY_API_KEY`, `DEEPSEEK_API_KEY`, `OPENSKY_CUSTOM_API_KEY`, `OPENSKY_CUSTOM_BASE_URL`, `OPENSKY_MODEL`, `OPENROUTER_API_KEY`, `TRUSTEDROUTER_API_KEY`, `AIMLAPI_API_KEY`) and strips them (plus any `*_API_KEY` variable) from `process.env` so helpers, browsers, and launched apps do not inherit your credentials.

## Key Storage & Validation

- Saved API keys are encrypted with the operating system's secure storage (via Electron `safeStorage`).
- On Linux/systems where only `basic_text` storage is available, Jiwa refuses to save plaintext keys and asks you to unlock the system key store or use environment variables.
- Custom API keys are stored prefixed with `<customBaseUrl>\n<key>` and verified against the configured base URL at read time.
- Prefix validation prevents pasting the wrong provider's key:
  - `sk-tr-v1-...` → TrustedRouter
  - `vck_...` / `vck-...` → Vercel AI Gateway
  - `sk-or-...` → OpenRouter
  - `sk-proj-...`, `sk-svcacct-...`, `sk-admin-...` → OpenAI
  - `AIza...` / `AQ....` → Google / Gemini
- As of **v0.9.4**, `checkKey()` rejects unknown providers (`Unsupported provider.`) and rejects HTTP `403` responses across all providers.

## Cost Notes

- Live audio and vision sessions consume provider tokens continuously while active.
- Check your provider's pricing page and free-tier quotas before running extended live voice sessions.
- See [Build and Testing](Build-and-Testing) for CLI provider selection (`--provider`).
