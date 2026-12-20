# Antlered Task · Beta 9

## Navigation

Right-click a row in Tasks or Archive to open its actions beside the pointer. Choose **View → Show action buttons (•••)** to keep or remove the final column. This preference stays on the current device for the selected vault. Hiding the column frees space for Request, Action taken and Next steps.

In To-do, right-click to rename, add a child, complete, reopen or trash an item. On the Map, right-click a profile card to focus it, edit its profile or add a connection. Touch users can press and hold.

## Organize Markdown

1. Choose **My notes** to see all notebooks. Right-click an empty area to create a note or folder at the current root. The plus button on the Files line creates a folder.
2. Right-click a folder and choose **New note**. The path is filled in. Append a filename, press Enter and write. Files and folders indent by one step for each level.
3. Drag a file or folder onto a folder. Pause over a closed folder to expand it. Drop onto the strip above the tree to move to the root or a notebook. Alternatively choose **Move to…** for a searchable folder picker.
4. Ctrl-click to select individual entries or Shift-click to select a range. Selecting a folder includes its contents. The app checks the destination before moving the selection.
5. Use **Undo move** or Ctrl+Z outside the editor to reverse the most recent move or rename. This works within the current session while the note collection remains unchanged. The app blocks undo after other changes to protect newer edits.
6. Drag the divider to resize the sidebar. Double-click the divider to return to its default width.

The demo notebook is temporary. Use your own notes to manage files. Empty folders are vault records. Markdown files create directories on disk when synced. The navigator moves Markdown and its app references. Other files such as attachments are outside the Markdown library. Check links to those files separately. Duplicate copies the note text, including YAML identifiers.

The app updates task and to-do references, Map associations and supported wiki and relative Markdown links. YAML and fenced code remain intact. Ambiguous short names, advanced Markdown syntax and external references may need manual edits. A note move keeps a recovery copy on the server. Wait for Synced before reorganizing the same folder on another device. If a conflict appears, export a recovery copy before deciding which edits to keep.

## Search and keyboard

Search covers enabled tools in the active vault. It excludes Trash and YAML metadata. Use the arrow keys to select a result and Enter to open it. On mobile use Settings → Search vault.

| Shortcut | Action |
| --- | --- |
| Ctrl+K | Search this vault |
| Shift+F10 | Open actions for the focused item |
| F2 | Rename a note, folder or to-do |
| Delete | Move the focused item or selection to Trash |
| Ctrl+Z | Undo the last eligible change outside a text field |
| Ctrl+S | Save the Markdown draft |
| Ctrl+N | Start an item where the browser or OS allows |
| Escape | Dismiss a menu or clear the selection |

**Resume last view** is opt-in per device and vault. It remembers the current tab, note, folder expansion, task filters and scroll positions where available. The installed apps retain their existing workspace selection. The Map returns to its overview. Browser shortcuts can take precedence.

## Release checks

The included tests exercise menu actions, touch hold, duplicate names, recursive indentation, creating and moving files, undo, actual server paths, link rewriting, search, resume, two-device edit conflicts and resizing. Run the tests with disposable storage as described in the [guide](guide.md).

The Windows and Arch packages are unsigned. Android uses a beta key and its own app ID. For ongoing builds with your own key, see [Android signing](android-signing.md). Test a copy of your data before upgrading the production server.
