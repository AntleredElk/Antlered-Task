#!/bin/sh
set -eu
cd "$(dirname "$0")"
. ./stage.sh
mv "$payload/electron.exe" "$payload/Antlered Task.exe"
makensis -V2 "-DPAYLOAD=$payload" "-DDEST=$out/Antlered-Task-Beta-10-Setup.exe" desktop.nsi
makensis -V2 -DPORTABLE "-DPAYLOAD=$payload" "-DDEST=$out/Antlered-Task-Beta-10-Portable.exe" desktop.nsi
