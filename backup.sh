#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
mkdir -p backups
if [ -f tls/fullchain.pem ];then export COMPOSE_FILE=compose.yaml:compose.tls.yaml;fi
docker compose stop relay
trap 'docker compose start relay' EXIT
target="backups/relay-$(date -u +%Y%m%d-%H%M%S).tar.gz"
set -- data notes
if [ -f .env ]; then set -- "$@" .env; fi
tar -czf "$target" "$@"
tar -tzf "$target" >/dev/null
printf 'Backup checked: %s\n' "$target"
