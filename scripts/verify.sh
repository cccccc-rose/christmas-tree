#!/usr/bin/env bash
# Acceptance check: required local assets exist and the production build succeeds.
set -euo pipefail
cd "$(dirname "$0")/.."
test -s public/mediapipe/hand_landmarker.task || { echo "FAIL: hand model missing"; exit 1; }
npm run build --silent >/tmp/xmas-build.log 2>&1 || { cat /tmp/xmas-build.log; echo "FAIL: build"; exit 1; }
test -f dist/index.html && test -f dist/mediapipe/wasm/vision_wasm_internal.wasm || { echo "FAIL: dist incomplete"; exit 1; }
grep -q '\./assets/' dist/index.html || { echo "FAIL: asset paths not relative"; exit 1; }
echo "verify OK"
