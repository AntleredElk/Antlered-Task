# Keep your own Android signing key

The supplied Android APK is a standalone beta with application ID ca.relay.personal.beta10. It installs separately from Beta 9. Sync or export all previous data first. Keep the old app until you have verified your notes on the new installation.

For future updates signed by you, use the included personal build script on Linux with a JDK, Android SDK platform 35 and build-tools 35.0.0 installed. Set ANDROID_HOME to the SDK directory. From the project root run the following command.

```sh
bash clients/build-personal-android.sh
```

On first use the script asks you to choose a keystore password. It saves your private key under `~/.config/antlered/signing.p12`. Back up the key and password separately. Never commit them, share them or place them in a release. The script asks for the password again to sign the APK.

Install the resulting `clients/Antlered-Task-Personal.apk` and sign in or restore an export. This first installation uses a separate application ID, ca.antlered.task.personal. Keep using that ID and signing key with an increasing Android version code for subsequent updates. The personal build does not replace or inherit the data of a beta installation.
