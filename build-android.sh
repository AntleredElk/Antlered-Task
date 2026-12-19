#!/bin/sh
set -eu
b=${TOOLS:-$ANDROID_HOME/build-tools/35.0.0}
jar=${ANDROID_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/classes"
"$b/aapt" package -f ${SIDE_BY_SIDE:+--rename-manifest-package ca.relay.personal.beta3} -M android/AndroidManifest.xml -S android/res -A ../dist -I "$jar" -F "$tmp/app.apk"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$jar:$b/core-lambda-stubs.jar" -d "$tmp/classes" android/Main.java
"$b/d8" --lib "$jar" --min-api 28 --output "$tmp" "$tmp"/classes/ca/relay/personal/*.class
(cd "$tmp";"$b/aapt" add app.apk classes.dex)
"$b/zipalign" -f -p 4 "$tmp/app.apk" "$tmp/aligned.apk"
"$b/apksigner" sign --ks "$RELAY_KEY" --ks-pass env:RELAY_PASS --out Antlered-Task-Android.apk "$tmp/aligned.apk"
"$b/apksigner" verify --verbose Antlered-Task-Android.apk
