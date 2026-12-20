# Antlered Task · Beta 8

## First launch

Open the installed app and choose **Use offline** for a fresh local workspace. To access an existing server choose **Connect to server** or **Scan QR code**. Desktop builds bundle Electron 39.2.7 and the full workspace UI. The Android app bundles the same interface in a local WebView. All three use device storage and connect through an app bridge. A browser, terminal and running server are unnecessary for standalone work.

If you already have a server, upgrade it first and connect to it directly. An existing server vault can be used away from home after the first sync. Reopen that same vault to continue editing offline. Keep the app open on return until the indicator reads **Synced**. The server and standalone workspaces have independent copies. **Copy offline work** creates a separate server vault each time.

## Changes

- Open **Settings → Trash** to restore, select, delete permanently or empty the current vault's Trash. Tasks, nested to-dos, notes and notebooks are covered. A deleted custom vault has its own permanent removal action. The default Work vault is protected.
- Select several tasks or the latest import for removal. Rename a notebook from its management menu. Recover an exported copy of the previous workspace from Server & sync after a backup restore.
- At the beginning of a note, a YAML mapping enclosed by Markdown frontmatter delimiters is hidden in the editor and preview. **Properties** reveals the original metadata. The Map ignores it. Invalid or unrecognised blocks stay visible so text is never silently discarded.
- The app keeps raw Markdown in sync and backups. Metadata remains available to anyone with file or authorized note API access. Hiding properties only affects what appears on screen.
- LAN connections allow plain HTTP for private IPv4 addresses after confirmation. HTTP exposes login details and content to network interception. Use a trusted HTTPS origin for remote connections.
- When a removed vault has unsynced edits, export the local copy for recovery. The app does not silently upload those edits to another vault.

## Verification

The Python server ran in isolated test stores. The tests covered authentication, pairing and revocation, multi-vault isolation, backups, import and export, external Markdown edits, nested file deletion, conflict review and stale writes. Two browser sessions tested reconnecting after deletion with unrelated and conflicting offline changes. The browser suite included 300 layout checks and 4,320 hue checks.

The extracted Arch package ran on Linux in a virtual display with GPU acceleration and the Chromium sandbox disabled for this test environment only. Checks included offline launch, a saved task after restart, connection over HTTP and copying into a new server vault. Standalone tests also covered YAML, Map and permanent deletion in Linux Electron and in mobile Chromium using extracted APK assets.

Both Windows EXEs passed archive checks. The extracted runtime matched the downloaded Windows runtime and both included the tested application files. The Android APK passed signature verification and its assets matched dist. Compose YAML was parsed and the Python service was tested directly.

Still to test on target systems are Windows installation and launch, pacman installation in Arch, a physical Android device, camera pairing and Docker deployment on the target host. The mobile browser checks do not exercise the Android native bridge. Keep a backup and verify one client before migrating all devices.

## Files

The source and Docker Compose ZIP contains the Android APK, all source code, tests and build scripts. The Windows installer, portable EXE and Arch package are included alongside the APK in `clients/`. The Windows builds share a profile. Portable launch skips installation and still saves the profile on the PC. The Windows and Arch builds are unsigned. This Android beta uses a separate application ID and a temporary signing key.

For migration and rollback see [UPGRADING.md](../UPGRADING.md). See the [setup guide](guide.md) for device pairing, server settings and build requirements.
