# OAuth Relay — Mobile OAuth for OpenClaw

A lightweight, stateless relay service that solves the mobile OAuth problem for [OpenClaw](https://openclaw.dev).

## The Problem

OAuth providers redirect to `http://localhost:1/?code=...` after authorization. OpenClaw listens on `localhost:1` and expects this redirect to complete the flow. **This only works on a desktop** — mobile browsers can't reach `localhost:1` on a different machine, so OAuth from a phone or tablet fails silently.

## The Solution

Deploy this relay at a public HTTPS URL (via Tailscale Funnel). Configure your OAuth provider to redirect there instead. The relay:

1. Accepts the `?code=...&scope=...&state=...` callback
2. Displays the full `http://localhost:1/...` URL in a mobile-friendly, copyable UI
3. The user copies the URL and opens it on the desktop
4. OpenClaw's listener completes the flow

```
Mobile browser
  → OAuth provider (e.g. gog)
    → https://<your-tailnet>.ts.net/callback?code=...   ← relay
      → Shows copyable localhost:1 URL
        → User opens on desktop
          → OpenClaw completes authorization ✓
```

## Installation

```bash
git clone https://github.com/clawdia/oauth-relay-mobile
cd oauth-relay-mobile
npm install
```

**Requirements:** Node.js ≥ 18, Tailscale with Funnel enabled.

## Running

### Start the relay

```bash
./scripts/start.sh
```

### Expose via Tailscale Funnel

```bash
tailscale funnel 3000
```

Tailscale prints your public URL:
```
Available on the internet:
https://hostname.tail12345.ts.net/  |---> 127.0.0.1:3000
```

### Stop

```bash
./scripts/stop.sh
```

## Tailscale Funnel Setup

See [`references/tailscale-funnel.md`](references/tailscale-funnel.md) for full setup instructions including persistent/background mode.

Quick version:
1. Install Tailscale and authenticate
2. Enable Funnel in the [Tailscale admin console](https://login.tailscale.com/admin/dns) under **Access Controls**
3. `tailscale funnel 3000`

## gog OAuth Configuration

See [`references/gog-oauth.md`](references/gog-oauth.md) for full details.

In your gog/GOG Galaxy OAuth app settings, add the relay as an allowed redirect URI:

```
https://<your-tailnet-hostname>/callback
```

Keep the original `http://localhost:1/` for desktop flows — both can coexist.

## Mobile Usage Flow

1. Initiate OAuth from OpenClaw on your desktop (it opens the OAuth URL for you)
2. Complete authorization on your mobile browser
3. The relay page appears: tap **Copy to Clipboard**
4. Switch to your desktop browser, paste the URL, press Enter
5. OpenClaw detects the code at `localhost:1` and finishes authorization

## Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /` | Landing page |
| `GET /callback?code=…&scope=…&state=…` | OAuth callback — shows copyable URL |
| `GET /health` | `{"status":"ok"}` |

## Security

- **Stateless** — no codes, tokens, or user data are stored or logged anywhere
- **HTTPS** — enforced via Tailscale Funnel; no self-signed certificates
- **No tracking** — no analytics, no third-party scripts
- Authorization codes are only displayed in the browser; they never touch persistent storage

## Configuration

| Environment variable | Default | Description |
|----------------------|---------|-------------|
| `PORT` | `3000` | Port to listen on |

## License

MIT — see [LICENSE](LICENSE).
