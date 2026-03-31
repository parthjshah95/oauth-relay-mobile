---
name: oauth-relay-mobile
description: "Mobile-friendly OAuth callback relay for OpenClaw. Accepts OAuth redirects (code, scope, state) and displays a copyable localhost:1 URL so mobile users can complete the OpenClaw OAuth flow. Deploy with Tailscale Funnel for HTTPS."
homepage: https://github.com/clawdia/oauth-relay-mobile
metadata:
  clawdbot:
    emoji: "🔑"
    requires:
      bins: ["node", "tailscale"]
---

# OAuth Relay — Mobile OAuth for OpenClaw

OAuth providers redirect to `http://localhost:1/?code=...` after authorization. That URL only works on a desktop where OpenClaw is running — mobile browsers can't reach it. This relay accepts the callback publicly, then shows the full `localhost:1` URL in a copyable, mobile-friendly interface.

## How It Works

```
Mobile browser
  → OAuth provider (e.g. gog)
    → https://<your-tailnet>.ts.net/callback?code=...
      → Relay shows copyable URL
        → User copies and opens on desktop
          → OpenClaw completes the flow
```

## Prerequisites

1. Node.js ≥ 18
2. Tailscale with Funnel enabled (`tailscale funnel --help`)

## Setup

```bash
git clone https://github.com/clawdia/oauth-relay-mobile
cd oauth-relay-mobile
npm install
```

## Running

**Start the relay:**
```bash
./scripts/start.sh
```

**Expose via Tailscale Funnel (new terminal):**
```bash
tailscale funnel 3000
```
Tailscale will print your public HTTPS URL, e.g. `https://hostname.tail12345.ts.net`.

**Stop the relay:**
```bash
./scripts/stop.sh
```

## Configuring gog OAuth

In gog / GOG Galaxy developer settings, set the redirect URI to:
```
https://<your-tailnet-hostname>/callback
```

Then in OpenClaw's OAuth config, point the relay at this URL.

## Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /` | Landing page with docs |
| `GET /callback?code=…&scope=…&state=…` | Accepts OAuth callback, shows copyable URL |
| `GET /health` | Health check (`{"status":"ok"}`) |

## Security

- Stateless — no codes, tokens, or user data are stored or logged
- HTTPS enforced via Tailscale Funnel (no self-signed certs)
- No third-party analytics or tracking

## References

- `references/tailscale-funnel.md` — Tailscale Funnel setup guide
- `references/gog-oauth.md` — gog OAuth configuration
