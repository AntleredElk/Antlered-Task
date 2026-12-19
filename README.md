# Antlered Task • Beta 4

## Upgrade on MyApps

Sync all devices and resolve conflicts first. Close old tabs and clients. Back up your data and notes. Upload the intact ZIP to your home folder. Keep the previous installation for rollback. The commands below assume Beta 3 uses the standard data and notes folders in ~/Antlered-Task, with the standard Compose file and optional Nginx proxy. For custom mounts or the direct TLS overlay, adapt the paths and Compose options before running.

```sh
(
  set -eu
  cd ~
  test ! -e Antlered-Task-Beta-4
  unzip -q Antlered-Task-Beta-4.zip
  cd Antlered-Task-Beta-4
  sha256sum --quiet -c SHA256SUMS
  old="$HOME/Antlered-Task"
  test -s "$old/data/accounts.sqlite"
  test -d "$old/notes"
  test ! -e data && test ! -e notes || exit 1
  if [ -f "$old/.env" ]; then cp -p "$old/.env" .env; fi
  docker compose build
  (cd "$old" && docker compose stop relay)
  cp -a "$old/data" "$old/notes" .
  docker compose up -d --wait
  docker compose ps
  curl -fsS http://127.0.0.1:8787/health
  curl -fsS http://127.0.0.1:8787/ | grep -o 'content="beta4"'
)
```

Keep your existing URL and Nginx settings. With a configured HTTPS origin the local curl checks may require your public hostname through the proxy. Verify your existing account, vaults and notes before making changes. If prompted to create an owner, stop and check the data mount. If the old interface appears, close all tabs and app windows for that address and reopen after the cache updates. Avoid clearing site data while anything is unsynced.

For rollback, preserve new work, stop Beta 4 with `docker compose down` from its folder, then run `cd ~/Antlered-Task && docker compose start relay`. The original folders contain the pre-upgrade snapshot. Use a fresh browser profile to avoid replaying newer local changes.

## New in Beta 4

- Open Settings → Appearance. Classic keeps the seven palettes and custom colors. Trailhead, Sticker Club and After Hours each have their own colors. Preview or cancel changes before applying. The header elk and favicon follow the accent.
- Landscape starts off. Select Compact or Full, then tap the lake to resize. Season and time use the local clock unless selected manually. Choose Inherit to share the size across vaults. A vault can also have its own size or hide the landscape.
- Motion starts off. Optional elk activity and completion effects respect reduced motion.
- Completed to-dos fit the visible rows and disappear when empty. The archive keeps a short empty message.

## Fresh installation on a trusted LAN

Extract the ZIP on the Docker host and run from the folder containing compose.yaml. Docker Compose v2 is required. No .env is required on a conventional rootful Linux Docker host.

```sh
docker compose up -d --build
docker compose ps
docker compose logs --tail=30
curl http://127.0.0.1:8787/health
cat data/owner-setup.txt
```

Open http://HOST-IP:8787 on your LAN. Use the one-time code, a username and a password of at least 12 characters. The setup code disappears after registration. The init service exits successfully once it assigns fresh, empty root-owned directories to the application. The application runs as UID/GID 1000 by default. For existing directories use the owning non-root values in RELAY_UID and RELAY_GID. Existing files are never recursively reassigned. If permissions fail, check the mount ownership with `ls -ldn data notes` and the logs. Keep compose.yaml as shipped so the optional TLS overlay and backup script work together.

**HTTP is unencrypted.** Use only on an isolated trusted LAN. The default publishes 8787 on all IPv4 interfaces. Limit access with your Proxmox or upstream firewall and never port-forward it to the internet. The server accepts loopback and private IPv4 host headers on 8787 and checks the request origin. For camera pairing, reliable offline browser restarts and the packaged clients, use trusted HTTPS. You can always type a pairing code. On HTTP use one tab at a time and sync before closing.

## Existing features

- Strike 11B Cut branding, browser tab icon and client icons. Internal Relay identifiers remain for compatibility.
- Open the initials in the header for Profile, Devices or Sign out. Owners can edit display name, username and password. Credential changes require the current password and revoke other sessions. Sync other devices first. Paired clients can sign out and sign back in with owner credentials. Signing out clears this browser or app's offline copy after checking for unsynced work.
- In Notes select **＋ New notebook**. An empty notebook syncs as metadata. Its first Markdown file creates its folder. My notes shows all personal notes. Top-level folders are individually selectable. Click outside the Markdown editor to preview.
- Map has a dedicated page. Requester, supplier, end customer, tag and relationship suggestions scroll through every match.
- Archive lets you correct records, import older tasks or explicitly reopen them. Use Tasks to create new work. Archived tasks show Closed, completed to-dos show Completed. Unknown dates display a dash. Archive imports default blank status to Completed unless marked Waiting. Explicit active statuses still import into Tasks. Map Closed to an ISO date or timestamp to preserve history. Include Closed and Status when exporting for re-import.
- Use View to set column order, visibility and row spacing.

## Import tasks

In **Tasks → Import**, choose or drop an Excel (.xlsx or .xls), CSV, or ODS file. Antlered Task reads it locally using the bundled SheetJS CE 0.20.3 reader. The source workbook stays on the device. Selected records sync to your own server. Use files you trust. Select one sheet per import. The maximum file size is 10 MiB, with up to 10,000 data rows plus one header row and 256 columns. Split very large sheets. Export a decrypted copy of a password-protected file first.

1. Check the header row. For CSV you can override the separator. Select day/month/year if your text dates use that order. Spreadsheet date cells are recognized separately.
2. Open **Match columns** if needed. Requester and Request are required. Skip unrelated fields. In the original follow-up sheet Customer means Requester, Current Status/Next Steps means Next steps, and Waiting means Waiting for Yes and To do for No. PO is a valid RF type. A separate Status field takes precedence. A missing open date uses the last update or today. A missing last update stays blank.
3. Expand any row to see mapped values. Invalid rows stay unchecked. Correct them in your file and repeat. Matching requester, supplier and request text flags a possible duplicate even if the part number differs. Select a duplicate manually if it really is a separate task.
4. Click **Import** to append selected tasks in this vault. Completed and cancelled items appear in Archive. No existing task is updated, no to-do is generated and no history is invented. **Undo** reverses this batch as the most recent action. Do this before another action or reload.

The spreadsheet importer reads values, not macros, formulas or workbook history. To migrate an entire workspace, use JSON and Markdown backups. The browser preview may already contain sample tasks matching your spreadsheet. Check Skipped before adding duplicates.

## Optional HTTPS and Nginx

All installed clients need the same trusted HTTPS origin. Use a hostname that resolves on the home network. Keep Relay private behind your LAN or VPN. Do not forward ports to the public internet. Pick one option.

**Existing proxy on the VM.** Set RELAY_ORIGIN in .env to your exact HTTPS origin without a trailing slash. Forward to 127.0.0.1:8787, preserving the Host header including any port. For example, a Caddy site block can contain `reverse_proxy 127.0.0.1:8787`. Run `docker compose up -d`. Set RELAY_LISTEN=127.0.0.1 when using a same-host proxy.

**Nginx.** Keep the existing HTTPS certificate. If Nginx runs on the same VM outside Docker, put these directives inside its Antlered Task HTTPS server block. For Nginx Proxy Manager, use the equivalent settings on the proxy host. If Nginx is on a different machine or isolated in its own container, set RELAY_LISTEN to the VM's private address, use that address instead of 127.0.0.1 upstream, and restrict access to port 8787 to the proxy through your network firewall. Set RELAY_ORIGIN to your external HTTPS origin, including a nonstandard port when applicable. The request limit applies to a whole vault sync.

```nginx
client_max_body_size 128m;
location / {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

**Direct HTTPS inside Antlered Task.** Create a tls directory beside compose.yaml and supply fullchain.pem and privkey.pem for your own hostname. They must be readable by the container UID. Protect the key. Renew certificates externally and restart Relay after renewal. Add RELAY_LAN_IP with the VM's private IP to .env and change RELAY_ORIGIN to your HTTPS address including port 8443, such as https://relay.example.org:8443. Keep RELAY_LISTEN at 127.0.0.1. Run the following command for this option.

```sh
docker compose -f compose.yaml -f compose.tls.yaml up -d --build
```

Use a certificate your devices already trust. The APK will reject untrusted certificates. Open the permanent URL and sign in with the owner credentials. Complete the setup there if you skipped the local test. Changing origin creates a separate local cache. Sync before changing servers.

## 3. Add devices

In Settings → Devices on the owner browser, choose Pair new device. Open the permanent address on each new device and choose Pair device. Scan the QR from that screen or type its code. Submit Pair. Codes expire in five minutes, work once, and a new one invalidates the last. Each paired device receives every vault and full workspace editing access. Only a password login can manage devices. Revocation blocks the next server request. It cannot erase an offline copy. Use a device lock and disk encryption. The Remember option keeps a 180-day session, otherwise one day. Paired devices have 180-day sessions.

- **Windows x64** — Run clients/Antlered-Task-Windows.exe. Enter the HTTPS origin once. Hold Shift when launching to change it. This unsigned portable launcher uses Edge app mode, or your default browser as fallback. Windows may flag the unsigned file. Build from the included source if preferred.
- **Arch Linux** — Run `sudo pacman -U ./clients/relay-desktop-1.0.0beta4-1-any.pkg.tar.zst`. Launch Antlered Task from the menu. The unsigned package requires Chromium and Zenity. Use `relay --setup` to change the address.
- **Android** — Install clients/Antlered-Task-Android.apk on Android 9 or later with current Android System WebView. Enter the HTTPS origin, then pair. Use Android Back to change server on next launch. The app bundles the interface and saves its data in the WebView's IndexedDB. Exports use the Android file picker with a 24 MB per-file limit. Choose individual Markdown files for import on mobile. This APK uses a temporary beta signing key and a separate ca.relay.personal.beta4 package. Sync Beta 3 first. Keep it installed until you have paired Beta 4 and verified your data. A differently signed replacement requires uninstalling it first, which clears local data. Sync before uninstalling. For long-term updates build with your own stable keystore.

## 4. Check offline use before travel

1. Use one Antlered Task window per browser profile. On first launch stay online, pair, and allow the offline cache to finish. Open your vaults. On desktop, close and reopen once while online. Avoid private browsing and storage cleanup.
2. Create a disposable note and task. Check a second device sees them. Disconnect the first device, edit a note and add a to-do. Wait for Saved. Close and reopen it while offline. Check both edits.
3. Reconnect with Antlered Task open. Watch Pending change to Synced. Check the second device again. Test simultaneous edits to one note. Use the sync indicator to inspect conflicts and export a recovery copy before choosing a side.

Active clients poll every four seconds and on focus/reconnection. A server timeout can delay launch. Closed apps do not sync in the background. Vault creation, deletion and device management require connectivity. The installed desktop clients share the browser's device storage. Clearing it can destroy unsynced work. The server is the shared copy. All data is kept locally in IndexedDB, with revision-checked vault transfers. The server stores tasks and to-dos in JSON, Markdown in normal files and accounts in SQLite. Changed vaults transfer as a unit. Intended for small personal collections, with a 128 MiB request cap. Concurrent changes to independent fields and records merge automatically. Same-field changes, including two edits to the same Markdown body, require review. The conflict choice applies to the listed conflicts in that vault. Both versions are kept in local recovery data. Recovery JSON is for manual recovery, separate from the ordinary task JSON import. Avoid editing during vault deletion.

## 5. Move your work and make backups

For the hosted prototype export each vault's task JSON and Markdown separately. Recreate vaults, restore the matching JSON and import Markdown using original relative paths. Browser-only highlight annotations may need to be recreated. For the previous Docker version, stop it first and use copies of data/ and notes/ in a fresh directory. Keep the originals untouched. Never replace a live data directory. Check new and existing notes before retiring the old version.

Run `sh backup.sh` from this directory to stop briefly, archive data/, notes/ and .env if present, and restart. Copy the private archive off the VM and retain TLS material separately. To restore, stop Antlered Task, retain the existing directories, unpack into a clean copy of this release and start with the same HTTPS setup. The archive contains authentication data. Protect it like a password. 

Hermes remains disabled by default. Enable only required Work vault permissions using RELAY_PERMISSIONS, such as task.read or task.read,task.edit. Recreate the service after changing permissions. Use the key field in data/.relay-agent.json as the bearer token at /mcp or /api/v1/tools. Never share owner cookies. See AGENTS.md for API conventions.

## Build and verification

The clients folder includes build scripts. Run them from that directory. Windows uses Zig 0.13. Arch uses GNU tar and zstd. Android requires JDK 21, Android SDK platform 35, build-tools 35.0.0, ANDROID_HOME and your own signing key. Use SIDE_BY_SIDE=1 for the distributed Beta 4 application ID. The default source configuration retains the Beta 2 package ID for owners of the old signing key. Set RELAY_KEY to the keystore path and RELAY_PASS to its password in your local environment. Keep the keystore and password private and backed up. Rebuild the APK after UI changes. Change the cache version in dist/sw.js when updating the desktop shell.

Run `python -m pip install qrcode==8.2 httpx` then `python test_server.py && python test_beta3.py` on an isolated machine with port 8787 free. For the simulated client test use Node 24 with happy-dom 21.0.4 and fake-indexeddb 6.2.9 installed, then run `node test_client.mjs`. This release was built and exercised with local tests. Docker deployment, camera pairing and installation on actual Windows, Arch and Android devices still need field testing.

Run `node test_import.cjs` for synthetic spreadsheets. Pass your original ODS path as a quoted argument to that test or to `node test_import_ui.mjs` for the 15-row regression check. No personal workbook is bundled. The SheetJS license is in dist/SheetJS-LICENSE.txt.
