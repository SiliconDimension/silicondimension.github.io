## Local dialogue preview

Run `python3 server/life.py` (Python 3.10+) and visit `http://127.0.0.1:39706/#life`. Static Pages and the default preview use scripted dialogue. Profiles are local to the browser and links contain only the numeric recipe. Anyone with the link can recreate the profile.

To enable model chat set environment variables before starting the server:
* LIFE_CHAT_URL — complete chat completions endpoint (HTTPS or local loopback HTTP).
* LIFE_CHAT_MODEL — provider model identifier.
* LIFE_CHAT_KEY — optional server-side bearer token. Never store credentials in the site or Git.

In this mode submitting sends the fictional profile and up to six earlier chat messages to the configured provider. Introductions send the generated profiles and their exchange to the same provider. Requests may incur charges. The preview only binds to loopback. Do not expose it publicly. A production backend would require access control, usage limits and privacy review.

For a local Ollama model that supports disabling thinking, run from the repo root:

```sh
LIFE_CHAT_URL=http://127.0.0.1:11434/api/chat LIFE_CHAT_MODEL=qwen3.5:2b python3 server/life.py
```

This uses the native loopback endpoint. It assumes the model is already present. No API key is required.
