#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

python3 scripts/build_site.py
PORT="${PORT:-8000}"
BIND="${BIND:-127.0.0.1}"
echo ""
echo "AI4S Radar: http://localhost:${PORT} (bind ${BIND})"
echo "如需局域网访问：BIND=0.0.0.0 bash scripts/serve.sh"
echo "按 Ctrl+C 停止。"
echo ""
exec python3 -m http.server "${PORT}" --bind "${BIND}" --directory site
