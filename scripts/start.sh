#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
PID_FILE="$PROJECT_DIR/.pid"

if [[ -f "$PID_FILE" ]]; then
  PID=$(cat "$PID_FILE")
  if kill -0 "$PID" 2>/dev/null; then
    echo "oauth-relay already running (PID $PID)"
    exit 0
  fi
fi

PORT="${PORT:-3000}"
nohup node "$PROJECT_DIR/server.js" > "$PROJECT_DIR/relay.log" 2>&1 &
echo $! > "$PID_FILE"
echo "oauth-relay started on port $PORT (PID $(cat "$PID_FILE"))"
echo "Log: $PROJECT_DIR/relay.log"
echo ""
echo "Next step — expose via Tailscale Funnel:"
echo "  tailscale funnel $PORT"
