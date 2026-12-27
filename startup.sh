#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -f .env ]; then
  echo "Error: .env file not found. Copy .env.example to .env and fill in the required values."
  exit 1
fi

docker compose -p opencrms up -d "$@"

echo ""
echo "OpenCrMS is starting. Access the web interface at:"
grep -E "^FRONTEND_URL=" .env | cut -d= -f2 || echo "  http://localhost:3000"
