#!/bin/sh
set -eu
b=${TOOLS:-$ANDROID_HOME/build-tools/35.0.0}
jar=${ANDROID_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/classes"
manifest=android/AndroidManifest.xml
output=Antlered-Task-Android.apk
if [ "${PERSONAL_BUILD:-0}" = 1 ]; then
  sed 's/package="ca.relay.personal.beta[0-9]*"/package="ca.antlered.task.personal"/' "$manifest" > "$tmp/AndroidManifest.xml"
  manifest="$tmp/AndroidManifest.xml"
  output=Antlered-Task-Personal.apk
fi
"$b/aapt" package -f -M "$manifest" -S android/res -A ../dist -I "$jar" -F "$tmp/app.apk"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$jar:$b/core-lambda-stubs.jar" -d "$tmp/classes" android/Main.java
"$b/d8" --lib "$jar" --min-api 28 --output "$tmp" "$tmp"/classes/ca/relay/personal/*.class
(cd "$tmp";"$b/aapt" add app.apk classes.dex)
"$b/zipalign" -f -p 4 "$tmp/app.apk" "$tmp/aligned.apk"
"$b/apksigner" sign --ks "$RELAY_KEY" --ks-pass env:RELAY_PASS --out "$output" "$tmp/aligned.apk"
"$b/apksigner" verify --verbose "$output"
