#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

PORT="${PORT:-5996}"

if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi

echo "Starting PurePulse on port ${PORT}..."
exec npm run dev -- --port "${PORT}" --host --strictPort
