# OAuth Device Flow for AI Agents - Product Requirements Document

**Version:** 1.0  
**Date:** March 31, 2026  
**Author:** Parth Shah + Clawdia  
**Status:** Draft

---

## Executive Summary

AI agents need to access user APIs (Google Calendar, Gmail, GitHub, etc.) but existing OAuth flows are designed for humans with browsers, not headless agents or CLI tools. This creates a critical UX problem: users must be at their computer with a browser to authorize their agent, making remote/mobile authorization impossible.

We're building a **device-flow OAuth client** that solves this by letting users authorize their agents from any device (phone, tablet, laptop) without localhost redirects or browser automation.

---

## Problem Statement

### Current State (Broken)

**Scenario:** User wants to grant their AI agent (Clawdia) access to Google Calendar while away from their computer.

**What happens:**
1. Agent needs OAuth authorization
2. Traditional OAuth flow requires:
   - User must be at the agent's machine
   - Browser opens locally
   - Redirect to `http://localhost:callback`
3. **This fails when:**
   - User is on mobile (localhost doesn't work)
   - Agent runs on remote server (no browser available)
   - User is traveling/commuting
   - SSH/headless environment

**Real-world pain:**
- "I'm on my phone and need to grant calendar access, but I have to wait until I'm home at my computer"
- "My agent is on a VPS with no GUI - how do I authorize it?"
- "OAuth redirect to localhost:1 doesn't work on my iPhone"

### Impact

This isn't just inconvenient - it's a **fundamental architectural mismatch**:
- **OAuth was designed for**: Humans with browsers on personal devices
- **AI agents need**: Headless authorization from any device, anytime
- **Gap**: No standard tool bridges this divide

---

## Solution: OAuth Device Flow (RFC 8628)

### What is Device Flow?

An OAuth 2.0 extension designed for **devices with limited input** (TVs, IoT devices, CLI tools):

**How it works:**
1. Agent requests auth → gets a **user code** (e.g., `WDJB-MJHT`)
2. Agent displays: "Visit google.com/device and enter: WDJB-MJHT"
3. User opens URL on **any device with browser** (phone, laptop, etc.)
4. User enters code → signs in → approves
5. Agent polls and receives tokens automatically

**Key insight:** Authorization happens on a **separate device** from the agent. No localhost, no browser automation, works from anywhere.

---

## Use Cases

### Use Case 1: Mobile Authorization (Primary)

**Actor:** Parth (user)  
**Context:** Commuting on train, agent (Clawdia) needs Google Calendar access

**Flow:**
1. Parth asks Clawdia (via Telegram): "What's on my calendar today?"
2. Clawdia: "I don't have calendar access yet. To authorize:"
   ```
   Visit: https://google.com/device
   Enter code: WDJB-MJHT
   (Code expires in 15 minutes)
   ```
3. Parth opens link on phone → enters code → signs in → clicks "Allow"
4. Clawdia: "✅ Authorized! Here's your schedule for today..."

**Benefit:** Authorization from anywhere, no computer needed.

---

### Use Case 2: Remote Server Agent

**Actor:** Developer  
**Context:** AI agent running on VPS (no GUI, SSH-only access)

**Flow:**
1. Developer SSH into VPS: `agent auth google-calendar`
2. Agent displays device code + URL
3. Developer opens URL on laptop → authorizes
4. Agent receives tokens → starts working

**Benefit:** No VNC, no X11 forwarding, no browser on server needed.

---

### Use Case 3: Onboarding New Agent

**Actor:** First-time user  
**Context:** Just installed agent, wants to connect services

**Flow:**
1. User: "Connect my Google Calendar"
2. Agent: Shows QR code + manual code
3. User scans QR on phone (or visits URL + enters code)
4. Approves permissions
5. Done - agent is connected

**Benefit:** Seamless onboarding, works on any device.

---

### Use Case 4: Re-authorization After Token Expiry

**Actor:** Existing user  
**Context:** Refresh token expired, agent needs re-auth

**Flow:**
1. Agent (proactive): "My Google Calendar access expired. To renew:"
   - Sends Telegram message with code
   - User clicks inline link → enters code → reauthorizes
2. Agent: "✅ Reconnected!"

**Benefit:** Non-disruptive re-auth, doesn't require user to be at computer.

---

## User Experience

### Agent Perspective (What Clawdia Shows)

```
🔐 Authorization Required

To access your Google Calendar, visit:
https://google.com/device

Enter this code:
WDJB-MJHT

⏱️ Code expires in 15 minutes
🔄 Waiting for authorization...
```

**Variations:**
- **QR Code** (if terminal supports it): Scan to open URL automatically
- **Telegram/Discord**: Inline button "Authorize Now" → opens URL
- **Voice**: "Visit google dot com slash device and enter code W D J B M J H T"

---

### User Perspective (What User Sees)

**Step 1: Notification**
- Telegram message: "Clawdia needs Calendar access - tap to authorize"
- Or: Agent displays code in terminal/chat

**Step 2: Authorization Page**
- Opens `https://google.com/device` (works on any device!)
- Sees: "Enter the code shown on your other device"
- Input field: `WDJB-MJHT`

**Step 3: Consent Screen**
- "Clawdia wants to access your Google Calendar"
- Permissions listed clearly
- "Allow" / "Deny" buttons

**Step 4: Confirmation**
- "✅ Access granted! You can close this page."
- Agent immediately receives tokens and confirms

**Total time:** ~30 seconds, works from anywhere

---

## Technical Requirements

### Core Features

1. **Device Flow Implementation**
   - Request device code from Google OAuth endpoint
   - Display user code + verification URL
   - Poll for token (respecting interval)
   - Handle success/denial/timeout
   - Store tokens securely

2. **Multi-Provider Support**
   - Google (Calendar, Gmail, Drive, etc.)
   - GitHub
   - Microsoft (future)
   - Spotify (future)
   - Generic OAuth 2.0 device flow (any provider)

3. **Token Management**
   - Store access + refresh tokens encrypted
   - Auto-refresh expired tokens
   - Revoke tokens on user request
   - Per-service token isolation

4. **User Experience**
   - Clear instructions (URL + code)
   - QR code generation (optional)
   - Progress indicator (polling status)
   - Success/error feedback
   - Telegram/Discord integration for notifications

5. **Security**
   - Tokens encrypted at rest (OS keychain or KMS)
   - Short-lived codes (15-min expiry default)
   - Rate limiting compliance
   - Audit log of authorizations

### Non-Functional Requirements

- **Latency:** Code generation < 1 second
- **Polling:** Respect provider intervals (5-10 seconds typical)
- **Timeout:** Handle 15-minute code expiry gracefully
- **Reliability:** Automatic retry on network failures
- **Portability:** Works on Linux, macOS, headless servers

---

## Technical Architecture

### Components

```
┌─────────────────┐
│   Agent CLI     │ ← User runs: `agent auth google-calendar`
└────────┬────────┘
         │
         ▼
┌─────────────────────────┐
│  Device Flow Manager    │ ← Orchestrates flow
│  - Request device code  │
│  - Display to user      │
│  - Poll for tokens      │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│  Google OAuth Server    │ ← RFC 8628 endpoints
│  /device/code           │
│  /token (polling)       │
└─────────────────────────┘

User (separate device):
  Browser → https://google.com/device
  Enter code → Sign in → Approve
```

### Data Flow

1. **Request Phase:**
   ```
   POST https://oauth2.googleapis.com/device/code
   {
     "client_id": "...",
     "scope": "https://www.googleapis.com/auth/calendar"
   }
   
   Response:
   {
     "device_code": "4/abc...",
     "user_code": "WDJB-MJHT",
     "verification_uri": "https://google.com/device",
     "expires_in": 900,
     "interval": 5
   }
   ```

2. **Display Phase:**
   - Show `user_code` + `verification_uri` to user
   - Generate QR code (optional)
   - Start polling

3. **Polling Phase:**
   ```
   POST https://oauth2.googleapis.com/token
   {
     "client_id": "...",
     "device_code": "4/abc...",
     "grant_type": "urn:ietf:params:oauth:grant-type:device_code"
   }
   
   While pending: {"error": "authorization_pending"}
   When approved: {"access_token": "...", "refresh_token": "..."}
   ```

4. **Storage Phase:**
   - Encrypt tokens
   - Store in OS keychain (macOS/Linux) or secure vault
   - Associate with user account + service

---

## API Design

### Command-Line Interface

```bash
# Authorize a service
agent auth google-calendar

# Authorize with custom scopes
agent auth google --scopes "calendar.readonly gmail.readonly"

# List authorized services
agent auth list

# Revoke authorization
agent auth revoke google-calendar

# Check token status
agent auth status google-calendar
```

### Programmatic API (for agents)

```python
from agent_auth import DeviceFlowClient

# Initialize
client = DeviceFlowClient(
    provider="google",
    client_id="...",
    client_secret="...",
    scopes=["https://www.googleapis.com/auth/calendar"]
)

# Start device flow
result = await client.authorize(
    on_code_ready=lambda code, url: print(f"Visit {url} and enter {code}"),
    on_status_update=lambda status: print(status)
)

# Use tokens
access_token = result.access_token
# ... make API calls ...
```

---

## Success Metrics

### User Experience
- **Time to authorize:** < 60 seconds from code display to token receipt
- **Success rate:** > 95% of authorization attempts succeed
- **User satisfaction:** "Easy to authorize from phone" feedback

### Technical
- **Polling efficiency:** Respect interval (no rate limit errors)
- **Token refresh:** Automatic, transparent to user
- **Uptime:** 99.9% availability

### Adoption
- **Primary use case:** 100% of mobile authorizations use device flow
- **Reduction in "can't authorize" support tickets:** 80%+
- **Developer adoption:** Used by 3+ OpenClaw skills/tools

---

## Out of Scope (v1)

- **Custom OAuth server:** Only client-side (consumes existing Google/GitHub/etc. OAuth)
- **Web dashboard:** CLI-only for MVP
- **Multi-user/team management:** Single-user focus
- **Service account support:** Personal OAuth only
- **Non-standard OAuth providers:** Only RFC 8628-compliant providers

---

## Rollout Plan

### Phase 1: MVP (2 weeks)
- Device flow for Google Calendar only
- CLI tool (`agent auth google-calendar`)
- Token storage (OS keychain)
- Basic error handling

### Phase 2: Multi-Service (1 week)
- Add Gmail, Drive support
- Add GitHub support
- Generic device-flow client (any provider)

### Phase 3: Integration (1 week)
- OpenClaw skill integration
- Telegram/Discord notification support
- QR code generation
- Documentation + examples

### Phase 4: Polish (ongoing)
- Error recovery improvements
- Token auto-refresh
- Audit logging
- Performance optimization

---

## Open Questions

1. **Client ID/Secret:** Should users bring their own OAuth client, or provide a default?
   - **Recommendation:** Provide default for ease, allow BYOC for advanced users

2. **Token storage:** OS keychain vs. encrypted file vs. external vault?
   - **Recommendation:** OS keychain (macOS/Linux), encrypted file fallback

3. **QR codes:** Terminal rendering or web-based?
   - **Recommendation:** Terminal (qrencode), fall back to URL if not supported

4. **Notifications:** Push to Telegram/Discord on code ready?
   - **Recommendation:** Yes, huge UX improvement for mobile users

5. **Scope presets:** Predefined scope bundles (e.g., "calendar-full", "gmail-readonly")?
   - **Recommendation:** Yes, but also allow custom scopes

---

## Risks & Mitigations

### Risk 1: Provider Doesn't Support Device Flow
**Mitigation:** Document supported providers clearly, fall back to manual OAuth with relay

### Risk 2: User Doesn't Complete Authorization (Code Expires)
**Mitigation:** Clear expiry countdown, allow restart with new code

### Risk 3: Token Storage Compromised
**Mitigation:** OS keychain encryption, audit logging, easy revocation

### Risk 4: Polling Rate Limits
**Mitigation:** Respect `interval` from provider, exponential backoff on errors

---

## Related Work

- **RFC 8628:** OAuth 2.0 Device Authorization Grant (standard)
- **Google Device Flow Docs:** https://developers.google.com/identity/protocols/oauth2/limited-input-device
- **GitHub Device Flow:** https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- **Azure Device Code Flow:** https://learn.microsoft.com/en-us/azure/active-directory/develop/v2-oauth2-device-code

---

## Appendix: Comparison with Existing Approaches

| Approach | Works on Mobile? | Requires Browser on Agent Machine? | User Complexity |
|----------|------------------|-----------------------------------|-----------------|
| **Traditional OAuth** (localhost redirect) | ❌ No | ✅ Yes | Low (if on same device) |
| **Manual OAuth** (copy-paste redirect URL) | ❌ Broken on mobile | ❌ No | High (copy long URL) |
| **OAuth Relay** (custom redirect server) | ⚠️ Requires setup | ❌ No | Medium (deploy relay) |
| **Device Flow (RFC 8628)** | ✅ Yes | ❌ No | **Low** (enter short code) |

**Winner:** Device Flow - only solution that's mobile-friendly AND requires no browser on agent machine.

---

**Next Steps:**
1. Build MVP device-flow client (Python)
2. Test with Google Calendar API
3. Package as OpenClaw skill
4. Integrate into gog/gcalcli alternatives
5. Document + publish

---

**Questions? Feedback?**
Contact: Parth Shah (parth@abilitare.com)
