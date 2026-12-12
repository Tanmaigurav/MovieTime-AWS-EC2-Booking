#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p data
[ -f data/bookings.json ] || printf '[]\n' > data/bookings.json
[ -f data/movies.json ] || cp data/seed-movies.json data/movies.json
npm install
echo "Starting MovieTime from: $(pwd)"
echo "Open http://YOUR-EC2-PUBLIC-IP:${PORT:-3000}"
npm start
