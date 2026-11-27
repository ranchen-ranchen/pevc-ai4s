#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

python3 scripts/build_site.py
PORT="${PORT:-8000}"
echo ""
echo "AI4S Radar: http://localhost:${PORT}"
echo "按 Ctrl+C 停止。"
echo ""
exec python3 -m http.server "${PORT}" --directory site
