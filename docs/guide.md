# Antlered Task guide

## Import tasks

In **Tasks → Import**, choose or drop an Excel (.xlsx or .xls), CSV, or ODS file. Antlered Task reads it locally using the bundled SheetJS CE 0.20.3 reader. The source workbook stays on the device. Selected records sync to your own server. Use files you trust. Select one sheet per import. The maximum file size is 10 MiB, with up to 10,000 data rows plus one header row and 256 columns. Split very large sheets. Export a decrypted copy of a password-protected file first.

1. Check the header row. For CSV you can override the separator. Select day/month/year if your text dates use that order. Spreadsheet date cells are recognized separately.
2. Open **Match columns** if needed. Requester and Request are required. Skip unrelated fields. For common spreadsheet headers, Customer means Requester, Current Status/Next Steps means Next steps, and Waiting means Waiting for Yes and To do for No. PO is a valid RF type. A separate Status field takes precedence. A missing open date uses the last update or today. A missing last update stays blank.
3. Expand any row to see mapped values. Invalid rows stay unchecked. Correct them in your file and repeat. Matching requester, supplier, request and part-number set flags a possible duplicate. Different parts are selected independently. Select a duplicate manually if it really is a separate task.
4. Click **Import** to append selected tasks in this vault. Completed and cancelled items appear in Archive. No existing task is updated, no to-do is generated and no history is invented. **Undo** reverses this batch as the most recent action. Do this before another action or reload.

The spreadsheet importer reads values, not macros, formulas or workbook history. For a single vault, use Settings → Export JSON. For the entire server, see the backup guide.

## Optional HTTPS and Nginx

For direct LAN access leave RELAY_ORIGIN blank and use a private IPv4 address with port 8787. HTTP exposes credentials and content to network interception. Offline browser caching and camera access may be unavailable over LAN HTTP. The installed apps bundle their interface locally. For HTTPS choose a hostname that resolves on the home network. A fixed RELAY_ORIGIN restricts clients to that address. Keep Antlered Task private behind your LAN or VPN. Do not forward ports to the public internet. Pick one option.

**Existing proxy on the VM.** Set RELAY_ORIGIN in .env to your exact HTTPS origin without a trailing slash. Forward to 127.0.0.1:8787, preserving the Host header including any port. For example, a Caddy site block can contain `reverse_proxy 127.0.0.1:8787`. Set RELAY_LISTEN=127.0.0.1 when using a same-host proxy, then run `docker compose up -d`.

**Nginx.** Keep the existing HTTPS certificate. If Nginx runs on the same VM outside Docker, put these directives inside its Antlered Task HTTPS server block. For Nginx Proxy Manager, use the equivalent settings on the proxy host. If Nginx is on a different machine or isolated in its own container, set RELAY_LISTEN to the VM's private address, use that address instead of 127.0.0.1 upstream, and restrict access to port 8787 to the proxy through your network firewall. Set RELAY_ORIGIN to your external HTTPS origin, including a nonstandard port when applicable. The request limit applies to a whole vault sync.

```nginx
client_max_body_size 128m;
location / {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

**Direct HTTPS inside Antlered Task.** Create a tls directory beside compose.yaml and supply fullchain.pem and privkey.pem for your own hostname. They must be readable by the container UID. Protect the key. Renew certificates externally and restart Antlered Task after renewal. Add RELAY_LAN_IP with the VM's private IP to .env and change RELAY_ORIGIN to your HTTPS address including port 8443, such as https://relay.example.org:8443. Keep RELAY_LISTEN at 127.0.0.1. Run the following command for this option.

```sh
docker compose -f compose.yaml -f compose.tls.yaml up -d --build
```

Use a certificate your devices already trust. The APK will reject untrusted certificates. Open the permanent URL and sign in with the owner credentials. Complete the setup there if you skipped the local test. Changing origin creates a separate local cache. Sync before changing servers.

## Add devices

In Settings → Server & sync on the owner browser, choose Pair new device. Open the permanent address on each new device and choose Pair device. Scan the QR from that screen or type its code. Submit Pair. Codes expire in five minutes, work once, and a new one invalidates the last. Each paired device receives every vault and full workspace editing access. Only a password login can manage devices. Revocation blocks the next server request. It cannot erase an offline copy. Use a device lock and disk encryption. The Remember option keeps a 180-day session, otherwise one day. Paired devices have 180-day sessions.

- **Windows x64** — Use the per-user installer or the portable executable. Both store data in the current Windows profile, independent of the browser. The portable edition extracts to a temporary directory on each launch. Your data stays on the computer. Both builds are unsigned.
- **Arch Linux x64** — Run `sudo pacman -U ./clients/antlered-task-1.0.0beta10-1-x86_64.pkg.tar.zst`. Launch from the applications menu. The package is unsigned and requires a graphical session with Chromium sandbox support.
- **Android** — Install the APK on Android 9 or later with current Android System WebView. Android Back dismisses dialogs or the editor first. The file picker supports individual Markdown imports and exports up to about 24 MB per file. The beta signing key is temporary and the app ID is `ca.relay.personal.beta10`. Keep your old app until your work is backed up and verified. A different signing key will require reinstalling or a new package ID. For long-term deployments, retain your own signing key.

**Use offline** keeps an independent local collection. To sync it, connect and sign in, open **Server & sync → Copy offline work**, choose a vault and give the server copy a new name. Continue editing that server vault, even when offline. Changes to the standalone original stay separate.

**Pause sync** keeps the current server workspace available locally. **Change server / disconnect** keeps saved copies per address. Sign out to remove a synced profile from this device. Protect device storage with a screen lock and disk encryption. Server revocation cannot remove offline copies. Export before resetting or uninstalling. A standalone reset deletes all standalone vaults on that device.

## Recovery and links

The sync indicator opens the conflict review. Before deciding, choose **Export local copy**. If both sides logged progress on one task, the selected history stays in chronological order. The other branch remains in local recovery data. The app cannot reconstruct entries lost in an earlier release.

**Settings → Export JSON** includes one vault’s records, notes, annotations, links and preferences. Use **Restore backup** in an empty vault and verify it before retiring the original. The restore replaces existing records and matching notes. It refuses to remove unrelated note paths. Older exports without Markdown leave notes separate. Device logins, other vaults and local display settings are outside this export.

**Settings → Trash** allows recovery until you permanently delete an item. Hidden Markdown stays on disk until permanent deletion syncs. Empty Trash applies to one vault. Custom vault deletion has a separate confirmation. The default Work vault stays available. Permanent deletion leaves previous backups and recovery snapshots intact. Moving a note updates the path, task links and linked to-do sources. The app rewrites supported Markdown and wiki links when moving notes. Check ambiguous names, external references and complex syntax manually. A copy of the old file is retained under the vault state directory in `.note-recovery`. Finish syncing before moving the same note on another device.

A logged update can complete the previous linked step. Rolling it back keeps completed items checked. If there is a newer step, keep it as a regular link or detach it. Private task comments are excluded from the RepFabric activity copy.

## Check offline use before travel

1. Use one Antlered Task window per browser profile. On first launch stay online, pair, and allow the offline cache to finish. Open your vaults. On desktop, close and reopen once while online. Avoid private browsing and storage cleanup.
2. Create a disposable note and task. Check a second device sees them. Disconnect the first device, edit a note and add a to-do. Wait for Saved. Close and reopen it while offline. Check both edits.
3. Reconnect with Antlered Task open. Watch Pending change to Synced. Check the second device again. Test simultaneous edits to one note. Use the sync indicator to inspect conflicts and export a recovery copy before choosing a side.

Active clients poll every four seconds and on focus/reconnection. A server timeout can delay launch. Closed apps do not sync in the background. Server vault creation, deletion and device management require connectivity. Installed apps keep their own device storage. Clearing it can destroy unsynced work. The server is the shared copy. All data is kept locally in IndexedDB, with revision-checked vault transfers. The server stores tasks and to-dos in JSON, Markdown in normal files and accounts in SQLite. Changed vaults transfer as a unit. Intended for small personal collections, with a 128 MiB request cap. Concurrent changes to independent fields and records merge automatically. Same-field changes, including two edits to the same Markdown body, require review. The conflict choice applies to the listed conflicts in that vault. Both versions are kept in local recovery data. Recovery JSON is for manual recovery, separate from the vault JSON restore. Avoid editing during vault deletion.

## Agent access

Hermes is disabled by default. Enable only required Work vault permissions using RELAY_PERMISSIONS, such as task.read or task.read,task.edit. Recreate the service after changing permissions. Use the key field in data/.relay-agent.json as the bearer token at /mcp or /api/v1/tools. Never share owner cookies. See [AGENTS.md](../AGENTS.md) for API conventions.

## Build and verification

From `clients/`, set ELECTRON_ROOT to the absolute directory of a clean official Electron 39.2.7 runtime extracted for the target platform. Verify the ZIP against the publisher’s checksums. Run `sh build-win.sh` with the Windows x64 runtime and NSIS 3 on Linux, or `sh build-arch.sh` with the Linux x64 runtime, GNU tar and zstd. Set OUT to an existing output directory if desired. Keep the runtime licenses in the distribution.

For Android use a recent JDK, Android SDK platform 35 and build-tools 35.0.0, set ANDROID_HOME, RELAY_KEY and RELAY_PASS and run `sh build-android.sh`. Keep the keystore and password private and backed up. Rebuild all packages after changing dist. Change the cache version in dist/sw.js for a new web release.

Run `python -m pip install qrcode==8.2 httpx` then `python test_server.py && python test_beta3.py && python test_purge.py` on an isolated machine with port 8787 free. For the simulated client test use Node 24 with happy-dom 21.0.4 and fake-indexeddb 6.2.9 installed, then run `node test_client.mjs`. This release was built and exercised with local tests. Docker deployment, camera pairing and installation on actual Windows, Arch and Android devices still need field testing.

Run `node test_import.cjs` and `node test_import_ui.mjs` for spreadsheet checks. For browser tests, install Playwright for Node and its Chromium browser, then run `sh test_browser.sh` on a disposable machine with port 8787 free.

Run `node test_standalone.cjs` for a mobile Chromium test. To use the actual APK files, extract its assets directory and set ASSETS to the extracted directory. To test the packaged Linux application on a graphical Linux host, set BIN to the absolute path of the extracted executable. The test uses a disposable profile. Run the test on a clean test account.

## Starting over

For a standalone reset, export each vault first, then choose **Server & sync → Reset offline workspace** and type RESET. This affects all standalone vaults on this device. Sign out from a connected account to clear its local profile after syncing. Changing server address preserves the profile.

There is no server owner deletion button. For a fresh server, sync and export your work, back up the old installation, sign out clients and stop that server. Launch a clean installation with new empty data and notes directories and a distinct address or fresh client profiles. Keep the previous installation stopped and separate until the new account and backup have been verified.
