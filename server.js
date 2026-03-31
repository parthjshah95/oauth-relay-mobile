'use strict';

const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

// No request logging — auth codes must not be stored or logged

app.get('/', (req, res) => {
  res.send(landingPage());
});

app.get('/callback', (req, res) => {
  const { code, scope, state, error, error_description } = req.query;

  if (error) {
    return res.status(400).send(errorPage(error, error_description));
  }

  if (!code) {
    return res.status(400).send(errorPage('missing_code', 'No authorization code was provided.'));
  }

  // Build the localhost:1 redirect URL that OpenClaw expects
  const params = new URLSearchParams();
  params.set('code', code);
  if (scope) params.set('scope', scope);
  if (state) params.set('state', state);

  const localUrl = `http://localhost:1/?${params.toString()}`;

  res.send(callbackPage(localUrl));
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`OAuth relay listening on port ${PORT}`);
});

// ── HTML helpers ─────────────────────────────────────────────────────────────

function shell(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0f1117;
      --surface: #1a1d27;
      --border: #2a2d3a;
      --accent: #6c63ff;
      --accent-hover: #574fd6;
      --success: #22c55e;
      --error: #ef4444;
      --text: #e2e8f0;
      --muted: #94a3b8;
      --radius: 12px;
    }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 2rem;
      width: 100%;
      max-width: 560px;
    }
    h1 { font-size: 1.4rem; margin-bottom: 0.5rem; }
    h2 { font-size: 1.1rem; margin-bottom: 1rem; color: var(--muted); font-weight: 400; }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.85rem;
      font-weight: 600;
      padding: 0.3rem 0.75rem;
      border-radius: 999px;
      margin-bottom: 1.25rem;
    }
    .badge.success { background: #16a34a22; color: var(--success); border: 1px solid #16a34a44; }
    .badge.error   { background: #dc262622; color: var(--error);   border: 1px solid #dc262644; }
    .url-box {
      background: #0d1117;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 1rem;
      font-family: 'SF Mono', 'Fira Code', monospace;
      font-size: 0.78rem;
      word-break: break-all;
      line-height: 1.6;
      color: #7dd3fc;
      margin-bottom: 1.25rem;
      user-select: all;
    }
    .btn {
      display: block;
      width: 100%;
      padding: 0.9rem 1.25rem;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, transform 0.1s;
      text-align: center;
    }
    .btn:active { transform: scale(0.97); }
    .btn-primary { background: var(--accent); color: #fff; }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-success { background: var(--success); color: #fff; }
    .instructions {
      margin-top: 1.25rem;
      padding: 1rem;
      background: #1e2235;
      border-radius: 8px;
      font-size: 0.85rem;
      color: var(--muted);
      line-height: 1.7;
    }
    .instructions ol { padding-left: 1.2rem; margin-top: 0.5rem; }
    .instructions code {
      background: #0d1117;
      padding: 0.1em 0.35em;
      border-radius: 4px;
      font-family: 'SF Mono', 'Fira Code', monospace;
      font-size: 0.9em;
      color: #7dd3fc;
    }
    footer { margin-top: 1.5rem; font-size: 0.75rem; color: var(--muted); text-align: center; }
    footer a { color: var(--muted); }
  </style>
</head>
<body>
  ${body}
  <footer>OAuth Relay · Stateless · No codes stored</footer>
</body>
</html>`;
}

function callbackPage(localUrl) {
  return shell('OAuth Relay — Authorization Complete', `
  <div class="card">
    <span class="badge success">✓ &nbsp;Authorization successful</span>
    <h1>Copy this URL into OpenClaw</h1>
    <h2>Paste it into the browser address bar on your desktop, or use the button below.</h2>
    <div class="url-box" id="url">${escapeHtml(localUrl)}</div>
    <button class="btn btn-primary" id="copyBtn" onclick="copyUrl()">Copy to Clipboard</button>
    <div class="instructions">
      <strong>How to use:</strong>
      <ol>
        <li>Tap <em>Copy to Clipboard</em> above.</li>
        <li>Switch to your desktop and open a browser.</li>
        <li>Paste the URL into the address bar and press Enter.</li>
        <li>OpenClaw will complete the OAuth flow automatically.</li>
      </ol>
    </div>
  </div>
  <script>
    function copyUrl() {
      const url = document.getElementById('url').textContent.trim();
      const btn = document.getElementById('copyBtn');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(showSuccess, fallbackCopy);
      } else {
        fallbackCopy();
      }
      function fallbackCopy() {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try { document.execCommand('copy'); showSuccess(); } catch(e) {}
        document.body.removeChild(ta);
      }
      function showSuccess() {
        btn.textContent = '✓ Copied!';
        btn.classList.replace('btn-primary', 'btn-success');
        setTimeout(() => {
          btn.textContent = 'Copy to Clipboard';
          btn.classList.replace('btn-success', 'btn-primary');
        }, 2500);
      }
    }
  </script>`);
}

function errorPage(error, description) {
  return shell('OAuth Relay — Error', `
  <div class="card">
    <span class="badge error">✗ &nbsp;Authorization failed</span>
    <h1>Something went wrong</h1>
    <h2>${escapeHtml(description || 'The OAuth provider returned an error.')}</h2>
    <div class="url-box">${escapeHtml(error)}</div>
    <div class="instructions">
      Go back to OpenClaw and try connecting your account again.
    </div>
  </div>`);
}

function landingPage() {
  return shell('OAuth Relay for OpenClaw', `
  <div class="card">
    <h1>OAuth Relay</h1>
    <h2>Mobile-friendly OAuth callback relay for OpenClaw</h2>
    <div class="instructions" style="margin-top:1rem">
      <strong>Endpoints</strong>
      <ol style="list-style:none;padding:0;margin-top:0.75rem">
        <li style="margin-bottom:0.5rem"><code>GET /callback?code=…&amp;scope=…&amp;state=…</code><br>Accepts OAuth callbacks and displays a copyable <code>localhost:1</code> URL.</li>
        <li><code>GET /health</code><br>Returns <code>{"status":"ok"}</code>.</li>
      </ol>
      <p style="margin-top:1rem">
        This service is <strong>stateless</strong> — no codes, tokens, or user data are stored or logged.
        Deployed via <strong>Tailscale Funnel</strong> for HTTPS access from mobile devices.
      </p>
    </div>
  </div>`);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}
