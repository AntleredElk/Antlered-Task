# Upgrading Antlered Task to Beta 10

These steps use two separate directories so you can keep the previous installation intact. They assume a Linux server, the standard Compose mounts and either private HTTP or an existing reverse proxy. Keep your current server address.

## Before you start

1. Wait for **Synced** on every device and close all app windows. Resolve any conflicts first. Export each affected vault before choosing a version. Pause agent writes. Do not upgrade while any device has unsynced data.

2. In your current installation, run `sh backup.sh`. Copy the resulting private archive off the server. Save TLS material separately.
3. Extract `Antlered-Task-Beta-10.zip` to a new directory beside the previous installation. Preserve hidden files and the `dist/` directory. Use a different Compose project name for each installation. If you set `COMPOSE_PROJECT_NAME`, custom paths or overrides, adjust the commands first.
4. For direct TLS, also copy the protected `tls/` folder and use `docker compose -f compose.yaml -f compose.tls.yaml` for both installations. With a separate Nginx proxy, keep your current proxy configuration.

## Switch versions

Open a shell in the extracted Beta 10 folder. Change the first line to the absolute path of the existing installation. Use an account that can preserve ownership when copying private files.

```sh
old=/path/to/previous-installation
(
  set -eu
  sha256sum --quiet -c SHA256SUMS
  test -s "$old/data/accounts.sqlite"
  test -d "$old/notes"
  test ! -e data
  test ! -e notes
  if [ -f "$old/.env" ]; then cp -p "$old/.env" .env; fi
  docker compose build
  (cd "$old" && docker compose stop relay)
  cp -a "$old/data" "$old/notes" .
  docker compose up -d --wait
  docker compose ps
)
```

Check the output before continuing. If the switch fails after the original service stopped, use the rollback steps below. Do not run both copies on the same port.

## Verify

Use the browser address you normally use, including HTTPS and any custom port. For a default local installation you can run these checks on the server.

```sh
curl -fsS http://127.0.0.1:8787/health
curl -fsS http://127.0.0.1:8787/ | grep -o 'content="beta10"'
```

Expect `{"ok":true}` and `content="beta10"`. With a configured origin, use the matching URL through your proxy. Sign in with your existing account. **If asked to create a new owner, stop and check the data mount.** Verify vaults, tasks and Markdown before making edits. Open Settings and check for Trash. Try moving a disposable task to trash and restoring it. Custom column widths carry over. To try the new proportions, take a screenshot of your existing layout and use View → Reset columns. This resets the visible fields, order, widths and density.

If the server reports Beta 10 but the browser shows an older version, open the app online, let the offline cache update, close every window for that address and reopen. Never clear storage with unsynced work.

## Connect the new clients

1. Upgrade the server first. Keep old clients closed. The desktop app uses the same local profile as Beta 9. Close the old app before installing or launching Beta 10. The Android APK installs alongside Beta 9 and has separate storage. Export every standalone vault from the old Android app before switching.
2. Install one new client and open it. If your server is not already selected, choose **Connect to server** and enter the same private address as your web app. With the default setup, the server IP alone uses port 8787. Accept the HTTP warning only on a trusted private network. If you configured an HTTPS origin, use that full address. Sign in or pair using a code generated on the owner device under **Server & sync → Pair new device**.
3. Verify your existing vaults. Save a disposable note, reopen offline, edit it and reconnect. Verify the edit in the browser. Only then add the other clients. Keep the old installation and backup until you are satisfied.
4. **Use offline** opens a separate local workspace. For an intentional import use **Copy offline work** once per vault. Repeating the copy creates another vault. Avoid restoring over an existing vault. Empty Trash removes live files on sync. Backups and recovery copies stay separate.

## Check the upgrade

Use a disposable folder and note to test a move. Confirm the new path on a second device and press Ctrl+Z in the Notes navigator to move it back. Use only Beta 10 clients while testing. Earlier clients can have outdated information about paths, empty folders and links. A rollback preserves the previous server snapshot. Keep a separate export of any newer edits.

## Roll back

Close clients and save any new work separately. The original installation only contains data from before the switch. Keep the new directory for recovery. From the Beta 10 folder, with the same `old` variable as above, run the following commands.

```sh
docker compose stop relay
(cd "$old" && docker compose start relay)
```

Verify the old installation in a fresh browser profile. Keep newer clients closed until you have reconciled any post-upgrade edits. To recover from a backup instead, restore its contents to a clean, stopped copy of the corresponding release with the original file ownership and TLS settings.
