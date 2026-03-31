#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
PID_FILE="$PROJECT_DIR/.pid"

if [[ ! -f "$PID_FILE" ]]; then
  echo "No PID file found — oauth-relay may not be running."
  exit 0
fi

PID=$(cat "$PID_FILE")
if kill -0 "$PID" 2>/dev/null; then
  kill "$PID"
  rm -f "$PID_FILE"
  echo "oauth-relay stopped (PID $PID)"
else
  echo "Process $PID not found — cleaning up stale PID file."
  rm -f "$PID_FILE"
fi
