# Antlered Task

A self-hosted workspace for tracking open requests, meeting notes and everyday to-dos. See who asked for something, what you did last and how long it’s been since anything changed. No reminder schedule to maintain.

**Beta 7** · Single owner · Docker Compose · Web, Windows, Arch Linux and Android

![Active requests with their next steps and time since the last update, shown with the optional winter landscape](docs/tasks.png)

[Quick start](#quick-start) · [HTTPS and devices](docs/guide.md#optional-https-and-nginx) · [Upgrading](UPGRADING.md) · [Agent API](AGENTS.md)

## How it works

Imagine a customer asks for a sample. Capture the request and supplier in **Tasks**, link a meeting note and send the next step to **To-do**. When the sample ships, **Log update** records the progress and checks off the linked action. **Save edit** corrects a detail without logging progress.

- **Comments** keep extra context inside the task. Open Comments and press Ctrl or Cmd + Enter to post. Comments leave the inactivity clock and linked actions alone.
- **Notes** organize Markdown files in notebooks. Highlight text to connect people, companies, needs and offers on the **Map**.
- **Archive** shows when work closed. Reopening a task restores its urgent and sample indicators.
- **Vaults** separate collections such as work and personal projects. Choose which tools appear in each.
- **Import and export** let you work with Excel, CSV and ODS files. [See column matching and limits](docs/guide.md#import-tasks).

[Beta 7 changes and verification](docs/beta-7.md)

## Everyday controls

- **Tasks and Archive** → **⋯ → Move to trash** removes a task from the list. Go to **Settings → Trash** to restore it. Linked notes and to-dos stay available.
- **Notes** → **•••** beside the filename lets you rename a note, move it by typing a folder path or put it in trash. Press Enter to finish a new filename. Note text autosaves.
- **Vaults** → **Edit** changes a custom vault’s name and visible tools. The default Work vault stays fixed. Hiding a tool leaves its data intact.
- **Map** → **Edit profile** lets you correct how a name appears on the map. Existing names remain aliases so past references stay connected. This leaves your original notes and task wording alone.
- **Smaller screens** show compact rows below 1280 CSS pixels. Tap a row for the full action and history. Use Sort to change the order.

## Make it your own

- Drag a tab to move it. On touchscreens, hold it briefly before dragging. With a tab focused, use Alt + Left or Right. The order is saved per vault. **Settings → Reset tab order** restores the original layout.
- Open **View → Row density** to show one, two or four lines. Standard uses two lines. Drag a header’s right edge to resize a column or hover over clipped text to read it. **Reset columns** also restores the default order, visibility and widths.
- Tap the landscape to switch between Compact and Full. Compact shows a dedicated panorama for each season. Full adds time-of-day choices for seasonal scenes. Cyberpunk has Violet, Dusk and Rain options in Compact.

<details>
<summary>See comments and optional themes</summary>

![A task with its comments expanded and activity history collapsed](docs/comments.png)

Light and dark mode are local to each device. Customize the palette or add a seasonal landscape in Appearance. The elk stays still, with visible breath in winter when motion is enabled.

![Ocean theme with the Admiralty interface](docs/admiralty.png)

![Cyberpunk theme with neon city landscape](docs/cyberpunk.png)

</details>

## Quick start

Use Docker with the Compose v2 plugin. Clone the repository or extract the release ZIP, then open a terminal in the folder containing `compose.yaml`. Keep the directory structure intact, including `dist/`.

**Network access** — The default configuration publishes HTTP on port 8787 on all interfaces. Only use this on a trusted private network. For local access only, put `RELAY_LISTEN=127.0.0.1` in `.env` before starting. For remote access, use a VPN and [trusted HTTPS](docs/guide.md#optional-https-and-nginx). Keep the raw port off the public internet.

```sh
docker compose up -d --build --wait
docker compose exec relay cat /data/owner-setup.txt
```

Open [localhost:8787](http://localhost:8787) on the server or use its private address, such as `http://192.168.1.20:8787`. Enter the one-time setup code, choose a username and set a password of at least 12 characters. The code file disappears after setup. HTTP sends credentials in clear text. Set up HTTPS first if you plan to pair devices.

The short-lived `init` service prepares empty storage folders. Existing folders must be writable by the container user (UID and GID 1000 by default). Set `RELAY_UID` and `RELAY_GID` in `.env` to match their non-root owner if needed. The main service is called `relay` for compatibility with earlier versions. To check startup, run `docker compose ps -a` and `docker compose logs --tail=50 relay`.

## Devices and offline work

Use the same trusted HTTPS address on every device. Open **Settings → Devices** to pair a device. Each paired device can read and edit all vaults.

| Platform | How to start |
| --- | --- |
| Web | Open the server address in a modern browser. |
| Windows x64 | Run the Edge launcher in `clients/Antlered-Task-Windows.exe`. |
| Arch Linux | Install the Chromium launcher with `sudo pacman -U ./clients/relay-desktop-1.0.0beta7-1-any.pkg.tar.zst`. |
| Android 9+ | Install `clients/Antlered-Task-Android.apk` and enter the server address. |

The desktop launchers use browser storage. Android bundles the interface. Open each vault online first, then test reopening it offline before travelling. Active clients check for changes every four seconds and on reconnection. Keep the app open until it says **Synced**. Conflicting edits to the same field require review.

[Device setup, signing and offline checks](docs/guide.md#add-devices)

## Storage and backups

The server keeps accounts in SQLite and workspace records in JSON under `data/`. Markdown lives in `notes/`. Both folders persist across container rebuilds. Keep these folders, credentials, keys and backups out of Git.

**Settings → Export JSON** produces a portable copy of the current vault including Markdown, highlights, relationships and trash. Restore into a fresh vault with the desired tools enabled. Treat exports as private. For server accounts and every vault together, use the server backup.

Run `sh backup.sh` to briefly stop the service, archive both folders and any `.env` file, and restart. Protect the archive like a password and keep a copy off the server. Back up TLS keys separately. [Upgrade and recovery guide](UPGRADING.md).

## Development

The Python server serves the HTML, CSS and JavaScript directly from `dist/`. No frontend compilation is required. [Build clients and run tests](docs/guide.md#build-and-verification).

Optional MCP and HTTP tools support agents such as Hermes. Access is disabled by default. [Review the permission scopes](AGENTS.md) before granting access to the Work vault.
