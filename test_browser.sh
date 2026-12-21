#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
export RELAY_BIND=127.0.0.1 RELAY_ORIGIN='' RELAY_PERMISSIONS=off
unset RELAY_TLS
trap 'if [ -n "${srv:-}" ]; then kill "$srv" 2>/dev/null || true; fi; rm -rf "$tmp"' EXIT
for test in test_beta10.cjs test_beta9.cjs test_moves.cjs test_beta8.cjs test_reconnect.cjs test_beta7.cjs test_recovery.cjs test_layout.cjs test_beta6.cjs test_beta5.cjs test_colors.cjs; do
  export RELAY_DATA="$tmp/$test" RELAY_NOTES="$tmp/$test/notes"
  mkdir -p "$RELAY_NOTES"
  python server.py >"$tmp/log" 2>&1 & srv=$!
  sleep 1
  kill -0 "$srv" || { cat "$tmp/log"; exit 1; }
  node "$test"
  kill "$srv"
  wait "$srv" 2>/dev/null || true
  srv=''
done
