#!/usr/bin/env bash
# Stable local application ID. Keep this key outside your source and release folders.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK directory}"
export RELAY_KEY="${RELAY_KEY:-$HOME/.config/antlered/signing.p12}"
mkdir -p "$(dirname "$RELAY_KEY")"
if [[ ! -e "$RELAY_KEY" ]]; then
  echo 'Creating a private signing key. Save the password and a separate backup of this key.'
  keytool -genkeypair -alias antlered -storetype PKCS12 -keystore "$RELAY_KEY" -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Antlered Task Personal'
fi
read -rsp 'Keystore password: ' RELAY_PASS
echo
export RELAY_PASS
export PERSONAL_BUILD=1
bash build-android.sh
