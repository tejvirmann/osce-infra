# osce-infra

Server infrastructure for the OSCE Voice Simulation Platform. Runs on Hetzner CPX21 at `178.156.220.170`.

**Related repos:**
- `osce-app` — Next.js professor/student UI (Vercel)
- `osce-voice-poc` — planning docs only

---

## Services

| Service | What it does |
|---|---|
| Dograh | Voice AI runtime — STT → LLM → TTS pipeline, Twilio integration |
| tts-proxy | Forwards Dograh TTS requests to OpenRouter (OpenAI-compatible) |
| Postgres | Dograh's internal database |
| Redis | Dograh's cache/queue |
| MinIO | Audio file storage |
| Cloudflared | Cloudflare Tunnel — exposes API publicly over HTTPS/WSS |

---

## TTS Proxy

A lightweight Node.js proxy that lets Dograh use any OpenRouter TTS model. Dograh sends standard OpenAI-compatible TTS requests to the proxy, which injects the OpenRouter API key and forwards them.

**Available models** (set via `TTS_MODEL` in `.env`):

| Model ID | Notes |
|---|---|
| `openai/gpt-4o-mini-tts-2025-12-15` | Fast, natural — default |
| `canopylabs/orpheus-3b-0.1-ft` | Most emotional — best for patient simulation |
| `x-ai/grok-voice-tts-1.0` | Grok's voice, expressive |
| `hexgrad/kokoro-82m` | Cheapest |
| `mistralai/voxtral-mini-tts-2603` | Zero-shot voice cloning |
| `google/gemini-3.1-flash-tts-preview` | Google, wide emotional range |
| `zyphra/zonos-v0.1-hybrid` | Expressive, hybrid architecture |

**Dograh settings** → Local Models (Speaches):
- Endpoint: `http://tts-proxy:8080/v1`
- Model: (whatever `TTS_MODEL` is set to)
- Voice ID: `nova`
- API key: `dummy` (proxy ignores it)

---

## Deploying to Server

**First time:**
```bash
ssh -i ~/.ssh/id_ed25519 root@178.156.220.170
git clone https://github.com/YOUR_USERNAME/osce-infra.git
cd osce-infra
cp .env.example .env   # fill in secrets
docker compose up -d --build
```

**Updating the proxy:**
```bash
# local
git add . && git commit -m "update" && git push

# server
ssh -i ~/.ssh/id_ed25519 root@178.156.220.170 "cd osce-infra && git pull && docker compose up -d --build tts-proxy"
```

---

## Environment Variables (`.env`)

```
REGISTRY=ghcr.io/dograh-hq
BACKEND_API_ENDPOINT=https://YOUR-TUNNEL.trycloudflare.com   # must be wss-capable
MINIO_PUBLIC_ENDPOINT=http://178.156.220.170:9000
ENVIRONMENT=local
ENABLE_TELEMETRY=true
OSS_JWT_SECRET=changeme
OPENROUTER_API_KEY=sk-or-v1-...
TTS_MODEL=openai/gpt-4o-mini-tts-2025-12-15
```

> `BACKEND_API_ENDPOINT` must use the Cloudflare Tunnel URL (not the raw IP) — Twilio requires `wss://` for audio streaming. See [cloudserver.md in osce-voice-poc](../osce-voice-poc/cloudserver.md) for full ops guide.
