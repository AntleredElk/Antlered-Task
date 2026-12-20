# Beta 7 release notes

## Protecting work

- Conflict resolution preserves the ordered history of the selected branch, including old snapshots that share their parent task ID. A choice between conflicting versions still applies to the whole vault’s listed conflicts.
- Posting a comment invalidates an older creation undo when it would remove the task. Bulk import undo asks for confirmation. To-do undo locates the current parent after sync.
- Sorting keeps the inline task draft. Finish it before switching vaults.
- Portable JSON includes Markdown and its highlight metadata. Exporting a spreadsheet for a colleague remains separate.

## Daily use

- Move active and archived tasks to trash. Restore them from Settings. Ordinary archive closure and reopening remain available.
- Edit a custom vault’s name and tools. Correct a map display name while keeping links.
- Rename, move and trash individual notes. Naming a new note waits for Enter or leaving the filename. Root-level notebook deletion excludes named folders. Linked checkboxes reconcile on save.
- Review closure events separately from progress. Choose whether to detach a follow-up during rollback. Private comments stay out of the RF activity copy.
- Part numbers help distinguish imports. Active-only saved status filters stay out of Archive. Copying a part number can fall back to selecting it.

## Layout and clients

- Phone and tablet rows stack automatically below 1280 CSS pixels. Full tables keep status labels together. Touch checkboxes are larger. Short dialogs allow the header and footer to scroll.
- Full seasonal lake banners use the approved edge correction. Compact, Ocean and Cyberpunk retain their artwork.
- The Android Back handler checks dialogs and the note editor first. The beta APK has a separate package ID. Desktop launchers load the web app from the configured HTTPS address.

## Verification boundary

The regression checks use disposable data. Two Chromium sessions reproduced the earlier conflict scenario and retained four expected historical entries. Another test restored notes, highlights, links and history into a fresh vault. The layout script checks 12 views at 25 viewport configurations for page, navigation and dialog overflow, plus default table overflow and status badge size. It cannot rule out all clipping, particularly with custom columns, native font scaling, keyboard insets or unusual data.

The release build used the web interface and extracted APK assets in Chromium, a local Python server and automated packaging checks. The Windows executable, Arch package and signed APK require final on-device testing. Docker Compose and the live reverse proxy require a host smoke test. Follow the upgrade guide before switching a server with existing data.
