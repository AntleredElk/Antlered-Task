# Antlered Task · Beta 10

See [Upgrading](../UPGRADING.md) before moving a live server. Wait until each device has synced. Keep the old Android app until you have verified the new installation.

## Dates and history

Expand **Dates** in the task editor. Automatic timestamps still include the time. A date you pick manually is stored as a calendar day.

- For an older request, choose **Created** when adding the task. Inactivity starts on that day.
- To correct a date on an existing task, choose **Created**, **Last update** or **Closed**, then **Save edit**. Corrections do not create progress entries. Archived tasks keep their reopen control.
- For a missed update, fill in the task details as they were that day. Pick **New log entry** and choose **Log update**. If the date precedes the current update, confirm to insert a snapshot into history. This protects the newer task and its current linked to-do. A regular progress update still completes the designated next step.
- The editor checks date order. You cannot enter a future date. Same-day entries follow the order in which you log them.

## Inactivity

**Settings → Inactivity in this vault** controls the count, sorting, spreadsheet output and Work API. Work defaults to weekdays. Other vaults default to calendar days. A Friday update stays at zero through Sunday and reaches one on Monday in weekday mode. Holidays count as weekdays. Task dates still use Toronto time. The landscape location affects artwork only.

Right-click menus now fit their contents and scroll if the screen is short. The three-dot menu is unchanged.

## Landscape

Open **Settings → Appearance → Landscape**. Choose Compact or Full, then a location. Montréal is the default. Choose Custom for decimal latitude, longitude and a time zone. Use negative longitude west of Greenwich. The location stays on this device. The calculation works offline without GPS. Time zone rules come from your device.

Seasonal and Ocean banners offer Dawn, Day, Evening, Night and Aurora. Automatic checks the time each minute. Dawn runs from about 30 minutes before sunrise to 90 minutes after. Evening begins 90 minutes before sunset and ends 30 minutes after. Clear and aurora nights alternate by calendar date. Scenes switch instantly. At polar latitudes the app uses continuous day or night when appropriate. Automatic seasons use months and reverse across hemispheres.

Cyberpunk keeps Violet, Dusk and Rain. Select Automatic for violet daylight hours, dusk around sunset and rain at night. Compact uses the three illustrated panoramas. Full uses the original skyline with color adjustments. Enable Motion for animated rain.

## Verification

Run the tests in the [build guide](guide.md#build-and-verification). The browser suite includes test_beta10.cjs for dates, history insertion, menu size, location validation and banner rendering. Run `node test_lighting.cjs` for daylight saving, polar and date line checks. Run `python test_weekdays.py` to verify the agent API calculation. Native installation, camera pairing and upgrades on physical devices require separate testing.
