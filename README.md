# Antlered Task

A personal workspace for tracking open requests, meeting notes and everyday to-dos. See who asked for something, what you did last and how long it’s been since anything changed. Use it offline on one device or sync through a self-hosted server.

**Beta 10** · Single owner · Docker Compose · Web, Windows, Arch Linux and Android

![Active requests with their next steps and time since the last update, shown with the optional winter landscape](docs/tasks.png)

[Quick start](#quick-start) · [HTTPS and devices](docs/guide.md#optional-https-and-nginx) · [Upgrading](UPGRADING.md) · [Agent API](AGENTS.md)

## How it works

Imagine a customer asks for a sample. Capture the request and supplier in **Tasks**, link a meeting note and send the next step to **To-do**. When the sample ships, **Log update** records the progress and checks off the linked action. **Save edit** corrects a detail without logging progress.

- **Comments** keep extra context inside the task. Open Comments and press Ctrl or Cmd + Enter to post. Comments leave the inactivity clock and linked actions alone.
- **Notes** organize Markdown files in notebooks. Highlight text to connect people, companies, needs and offers on the **Map**.
- **Archive** shows when work closed. Reopening a task restores its urgent and sample indicators.
- **Vaults** separate collections such as work and personal projects. Choose which tools appear in each.
- **Import and export** let you work with Excel, CSV and ODS files. [See column matching and limits](docs/guide.md#import-tasks).

[Beta 10 changes and verification](docs/beta-10.md)

## Everyday controls

- Expand **Dates** in a task to correct its creation, last update or closing date. To record progress from an earlier day, choose **New log entry** and click **Log update**.
- Choose **Settings → Inactivity in this vault** to count weekdays or all calendar days. Work starts with weekdays.

- Right-click a task, archived task, note, folder, to-do or Map profile. On touchscreens press and hold. The existing task menu button stays visible until you turn off **View → Show action buttons (•••)**.
- In **Notes**, drag files and folders between branches. Hold Ctrl or Shift to select several items. Right-click a folder for **New note** or **New folder**. Drag the sidebar divider to resize it. Double-click to reset.
- Use **Ctrl+K** or **Settings → Search vault** to find tasks, archived tasks, notes, to-dos and Map profiles. Turn on **Settings → Resume last view** to reopen your workspace where you left off.


- **Tasks and Archive** → **⋯ → Move to trash** removes a task from the list. Open **Settings → Trash** to restore it, permanently delete selected items or empty the current vault’s Trash. Linked notes and to-dos stay available.
- **Notes** → **•••** beside the filename lets you rename a note, move it by typing a folder path or put it in trash. Press Enter to finish a new filename. Note text autosaves. **Properties** reveals YAML metadata. The Map reads the note body.
- **Vaults** → **Edit** changes a custom vault’s name and visible tools. The default Work vault stays fixed. Hiding a tool leaves its data intact.
- **Map** → **Edit profile** lets you correct how a name appears on the map. Existing names remain aliases so past references stay connected. This leaves your original notes and task wording alone.
- **Smaller screens** show compact rows below 1280 CSS pixels. Tap a row for the full action and history. Use Sort to change the order.

## Make it your own

- Drag a tab to move it. On touchscreens, hold it briefly before dragging. With a tab focused, use Alt + Left or Right. The order is saved per vault. **Settings → Reset tab order** restores the original layout.
- Open **View → Row density** to show one, two or four lines. Standard uses two lines. Drag a header’s right edge to resize a column or hover over clipped text to read it. **Reset columns** also restores the default order, visibility and widths.
- Tap the landscape to switch between Compact and Full. Choose **Settings → Appearance → Landscape** to set a location and lighting. Both sizes follow local sunrise and sunset for seasonal and Ocean scenes. Cyberpunk offers Violet, Dusk, Rain and an automatic schedule.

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

Open [localhost:8787](http://localhost:8787) on the server or use its private address, such as `http://192.168.1.20:8787`. Enter the one-time setup code, choose a username and set a password of at least 12 characters. The code file disappears after setup. HTTP sends credentials in clear text. Use HTTPS when possible. Pairing also works on a trusted private LAN over HTTP.

The short-lived `init` service prepares empty storage folders. Existing folders must be writable by the container user (UID and GID 1000 by default). Set `RELAY_UID` and `RELAY_GID` in `.env` to match their non-root owner if needed. The main service is called `relay` for compatibility with earlier versions. To check startup, run `docker compose ps -a` and `docker compose logs --tail=50 relay`.

## Devices and offline work

The installed apps open in their own window with all interface files bundled. Choose **Use offline**, **Scan QR code** or **Connect to server**. For a private LAN you can type a server IP such as `192.168.1.20`. The app uses HTTP port 8787 and asks for confirmation because this sends credentials and content in clear text. Prefer trusted HTTPS wherever possible.

| Platform | How to start |
| --- | --- |
| Web | Open the server address in a modern browser. |
| Windows x64 | Run the Setup EXE or the Portable EXE from `clients/`. |
| Arch Linux x64 | Run `sudo pacman -U ./clients/antlered-task-1.0.0beta10-1-x86_64.pkg.tar.zst` and launch Antlered Task. |
| Android 9+ | Install `clients/Antlered-Task-Android.apk` with a current Android System WebView. |

All installers are included in the `clients/` folder of the release ZIP. The source ZIP includes build scripts for all three clients. Windows and Arch packages are unsigned. The Android build has a separate beta package ID and signing key.

Once connected, active clients check for changes every four seconds and on reconnection. Open your vaults online once, then test reopening offline before travelling. Keep the app open until it says **Synced**. Conflicting edits require review. To bring standalone data into a server, open **Server & sync → Copy offline work** after connecting. Each copy creates a new vault. The original remains local.

[Device setup, signing and offline checks](docs/guide.md#add-devices)

## Storage and backups

The server keeps accounts in SQLite and workspace records in JSON under `data/`. Markdown lives in `notes/`. Both folders persist across container rebuilds. Keep these folders, credentials, keys and backups out of Git.

**Settings → Export JSON** produces a portable copy of the current vault including Markdown, highlights, relationships and trash. Restore into a fresh vault with the desired tools enabled. Treat exports as private. For server accounts and every vault together, use the server backup.

Run `sh backup.sh` to briefly stop the service, archive both folders and any `.env` file, and restart. Protect the archive like a password and keep a copy off the server. Back up TLS keys separately. [Upgrade and recovery guide](UPGRADING.md).

## Development

The Python server serves the HTML, CSS and JavaScript directly from `dist/`. No frontend compilation is required. [Build clients and run tests](docs/guide.md#build-and-verification).

Optional MCP and HTTP tools support agents such as Hermes. Access is disabled by default. [Review the permission scopes](AGENTS.md) before granting access to the Work vault.
