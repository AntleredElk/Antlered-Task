#!/bin/sh
set -eu
zig cc -target x86_64-windows-gnu -Os -s windows.c windows.rc -lshell32 -luser32 -o Antlered-Task-Windows.exe
