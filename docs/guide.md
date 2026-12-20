# Antlered Task guide

## Import tasks

In **Tasks → Import**, choose or drop an Excel (.xlsx or .xls), CSV, or ODS file. Antlered Task reads it locally using the bundled SheetJS CE 0.20.3 reader. The source workbook stays on the device. Selected records sync to your own server. Use files you trust. Select one sheet per import. The maximum file size is 10 MiB, with up to 10,000 data rows plus one header row and 256 columns. Split very large sheets. Export a decrypted copy of a password-protected file first.

1. Check the header row. For CSV you can override the separator. Select day/month/year if your text dates use that order. Spreadsheet date cells are recognized separately.
2. Open **Match columns** if needed. Requester and Request are required. Skip unrelated fields. For common spreadsheet headers, Customer means Requester, Current Status/Next Steps means Next steps, and Waiting means Waiting for Yes and To do for No. PO is a valid RF type. A separate Status field takes precedence. A missing open date uses the last update or today. A missing last update stays blank.
3. Expand any row to see mapped values. Invalid rows stay unchecked. Correct them in your file and repeat. Matching requester, supplier, request and part-number set flags a possible duplicate. Different parts are selected independently. Select a duplicate manually if it really is a separate task.
4. Click **Import** to append selected tasks in this vault. Completed and cancelled items appear in Archive. No existing task is updated, no to-do is generated and no history is invented. **Undo** reverses this batch as the most recent action. Do this before another action or reload.

The spreadsheet importer reads values, not macros, formulas or workbook history. For a single vault, use Settings → Export JSON. For the entire server, see the backup guide.

## Optional HTTPS and Nginx

All installed clients need the same trusted HTTPS origin. Use a hostname that resolves on the home network. Keep Antlered Task private behind your LAN or VPN. Do not forward ports to the public internet. Pick one option.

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

In Settings → Devices on the owner browser, choose Pair new device. Open the permanent address on each new device and choose Pair device. Scan the QR from that screen or type its code. Submit Pair. Codes expire in five minutes, work once, and a new one invalidates the last. Each paired device receives every vault and full workspace editing access. Only a password login can manage devices. Revocation blocks the next server request. It cannot erase an offline copy. Use a device lock and disk encryption. The Remember option keeps a 180-day session, otherwise one day. Paired devices have 180-day sessions.

- **Windows x64** — Run clients/Antlered-Task-Windows.exe. Enter the HTTPS origin once. Hold Shift when launching to change it. This unsigned portable launcher uses Edge app mode, or your default browser as fallback. Windows may flag the unsigned file. Build from the included source if preferred.
- **Arch Linux** — Run `sudo pacman -U ./clients/relay-desktop-1.0.0beta7-1-any.pkg.tar.zst`. Launch Antlered Task from the menu. The unsigned package requires Chromium and Zenity. Use `relay --setup` to change the address.
- **Android** — Install clients/Antlered-Task-Android.apk on Android 9 or later with current Android System WebView. Enter the HTTPS origin, then pair. Android Back first dismisses the active dialog or editor. At the root, it opens the server and exit menu. The app bundles the interface and saves its data in the WebView's IndexedDB. Exports use the Android file picker with a 24 MB per-file limit. Choose individual Markdown files for import on mobile. This APK uses a temporary beta signing key and a separate ca.relay.personal.beta7 package. Sync the previous version first. Keep it installed until you have paired Beta 7 and verified your data. A differently signed replacement requires uninstalling it first, which clears local data. Sync before uninstalling. For long-term updates build with your own stable keystore.

## Recovery and links

The sync indicator opens the conflict review. Before deciding, choose **Export local copy**. If both sides logged progress on one task, the selected history stays in chronological order. The other branch remains in local recovery data. The app cannot reconstruct entries lost in an earlier release.

**Settings → Export JSON** includes one vault’s records, notes, annotations, links and preferences. Use **Restore backup** in an empty vault and verify it before retiring the original. The restore replaces existing records and matching notes. It refuses to remove unrelated note paths. Older exports without Markdown leave notes separate. Device logins, other vaults and local display settings are outside this export.

**Trash** is recoverable. Hidden Markdown remains on disk and can still be seen by tools reading that directory. Moving a note updates the path, task links and linked to-do sources. Handwritten Markdown links and external references still need checking. A copy of the old file is retained under the vault state directory in `.note-recovery`. Finish syncing before moving the same note on another device.

A logged update can complete the previous linked step. Rolling it back keeps completed items checked. If there is a newer step, keep it as a regular link or detach it. Private task comments are excluded from the RepFabric activity copy.

## Check offline use before travel

1. Use one Antlered Task window per browser profile. On first launch stay online, pair, and allow the offline cache to finish. Open your vaults. On desktop, close and reopen once while online. Avoid private browsing and storage cleanup.
2. Create a disposable note and task. Check a second device sees them. Disconnect the first device, edit a note and add a to-do. Wait for Saved. Close and reopen it while offline. Check both edits.
3. Reconnect with Antlered Task open. Watch Pending change to Synced. Check the second device again. Test simultaneous edits to one note. Use the sync indicator to inspect conflicts and export a recovery copy before choosing a side.

Active clients poll every four seconds and on focus/reconnection. A server timeout can delay launch. Closed apps do not sync in the background. Vault creation, deletion and device management require connectivity. The installed desktop clients share the browser's device storage. Clearing it can destroy unsynced work. The server is the shared copy. All data is kept locally in IndexedDB, with revision-checked vault transfers. The server stores tasks and to-dos in JSON, Markdown in normal files and accounts in SQLite. Changed vaults transfer as a unit. Intended for small personal collections, with a 128 MiB request cap. Concurrent changes to independent fields and records merge automatically. Same-field changes, including two edits to the same Markdown body, require review. The conflict choice applies to the listed conflicts in that vault. Both versions are kept in local recovery data. Recovery JSON is for manual recovery, separate from the vault JSON restore. Avoid editing during vault deletion.

## Agent access

Hermes is disabled by default. Enable only required Work vault permissions using RELAY_PERMISSIONS, such as task.read or task.read,task.edit. Recreate the service after changing permissions. Use the key field in data/.relay-agent.json as the bearer token at /mcp or /api/v1/tools. Never share owner cookies. See [AGENTS.md](../AGENTS.md) for API conventions.

## Build and verification

The clients folder includes build scripts. Run them from that directory. Windows uses Zig 0.13. Arch uses GNU tar and zstd. Android requires JDK 21, Android SDK platform 35, build-tools 35.0.0, ANDROID_HOME and your own signing key. Use SIDE_BY_SIDE=1 for the distributed Beta 7 application ID. The default source configuration retains the Beta 2 package ID for owners of the old signing key. Set RELAY_KEY to the keystore path and RELAY_PASS to its password in your local environment. Keep the keystore and password private and backed up. Rebuild the APK after UI changes. Change the cache version in dist/sw.js when updating the desktop shell.

Run `python -m pip install qrcode==8.2 httpx` then `python test_server.py && python test_beta3.py` on an isolated machine with port 8787 free. For the simulated client test use Node 24 with happy-dom 21.0.4 and fake-indexeddb 6.2.9 installed, then run `node test_client.mjs`. This release was built and exercised with local tests. Docker deployment, camera pairing and installation on actual Windows, Arch and Android devices still need field testing.

Run `node test_import.cjs` and `node test_import_ui.mjs` for spreadsheet checks. For browser tests, install Playwright for Node and its Chromium browser, then run `sh test_beta7.sh` on a disposable machine with port 8787 free.
