# gog OAuth Configuration

This reference covers how to configure a gog / GOG Galaxy OAuth application to redirect through the mobile relay.

## Background

OpenClaw uses `http://localhost:1/` as its OAuth redirect URI. This works on the desktop (OpenClaw listens on port 1), but mobile browsers can't reach `localhost:1` on a different machine. The relay provides a public HTTPS URL that accepts the callback and presents the `localhost:1` URL for manual copying.

## Setting the Redirect URI

In your gog developer / OAuth application settings, add the relay URL as an allowed redirect URI:

```
https://<your-tailnet-hostname>/callback
```

Example:
```
https://clawdia-macbook.tail12345.ts.net/callback
```

You can add multiple redirect URIs — keep the original `http://localhost:1/` for desktop flows alongside the relay URL for mobile.

## OpenClaw Configuration

Point OpenClaw's OAuth callback to the relay by setting the redirect URI in your gog integration config to the relay URL.

When the OAuth flow completes:
1. gog redirects the mobile browser to `https://<relay>/callback?code=...`
2. The relay displays the full `http://localhost:1/?code=...&scope=...&state=...` URL
3. The user copies it and opens it on the desktop
4. OpenClaw's local listener at `localhost:1` receives the code and completes authorization

## Relay Callback Parameters

The relay passes through all standard OAuth parameters:

| Parameter | Description |
|-----------|-------------|
| `code` | Authorization code (required) |
| `scope` | Granted scopes (optional) |
| `state` | CSRF state token (optional) |
| `error` | Error code if authorization failed |
| `error_description` | Human-readable error message |
