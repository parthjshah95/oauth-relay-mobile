# Tailscale Funnel Setup

Tailscale Funnel lets you expose a local port to the public internet over HTTPS, using your Tailscale hostname. No port forwarding or self-signed certs required.

## Prerequisites

- Tailscale installed and authenticated (`tailscale status`)
- Funnel feature enabled for your account (free on all plans)

## Enable Funnel

1. **Ensure Funnel is allowed** in the Tailscale admin console under **Access Controls → Funnel**.

2. **Start the relay** on port 3000:
   ```bash
   ./scripts/start.sh
   ```

3. **Expose it publicly:**
   ```bash
   tailscale funnel 3000
   ```
   Output will show your public URL, e.g.:
   ```
   Available on the internet:
   https://hostname.tail12345.ts.net/  |---> 127.0.0.1:3000
   ```

4. **Your callback URL** is:
   ```
   https://hostname.tail12345.ts.net/callback
   ```
   Use this in your OAuth provider's redirect URI settings.

## Stopping Funnel

```bash
tailscale funnel --bg off 3000
./scripts/stop.sh
```

## Persistent Funnel (background / on boot)

```bash
tailscale funnel --bg 3000
```

This persists across reboots and runs in the background. Check status with:
```bash
tailscale funnel status
```

## Notes

- Funnel URLs use your machine's Tailscale MagicDNS hostname.
- HTTPS is handled automatically by Tailscale — no certificates to manage.
- Funnel is only available while the relay process is running on port 3000.
