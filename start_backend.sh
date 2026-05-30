#!/usr/bin/env bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV="$SCRIPT_DIR/../venv"

if [ ! -d "$VENV" ]; then
  echo "Creating virtual environment…"
  python3 -m venv "$VENV"
  "$VENV/bin/pip" install -q -r "$SCRIPT_DIR/backend/requirements.txt"
fi

cd "$SCRIPT_DIR/backend"
"$VENV/bin/uvicorn" app.main:app --host 0.0.0.0 --port 8000 --reload
