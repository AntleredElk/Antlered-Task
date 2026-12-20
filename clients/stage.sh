#!/bin/sh
# Use an unmodified unpacked Electron 39.2.7 x64 runtime.
set -eu
: "${ELECTRON_ROOT:?Set ELECTRON_ROOT to the matching unpacked Electron distribution}"
test "$(cat "$ELECTRON_ROOT/version" | tr -d '\r\n')" = 39.2.7
out=$(realpath "${OUT:-.}")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
payload="$work/opt/antlered-task"
mkdir -p "$payload"
cp -a "$ELECTRON_ROOT/." "$payload/"
rm -f "$payload/resources/default_app.asar"
app="$payload/resources/app"
mkdir "$app"
cp desktop/main.cjs desktop/preload.cjs desktop/package.json "$app/"
cp -r ../dist "$app/"
cp cut.png "$app/dist/"
