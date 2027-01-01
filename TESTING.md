# Well365 1.1.0 verification

The production files ran on a local HTTP server under a site subpath in headless Chromium. All test data was temporary. The production package contains no diary records or screenshots.

## Results

- 85 automated browser assertions passed, including layout checks. Tested 320, 360, 390, 430 and 768 px widths. Initial setup fit 320 × 568, 360 × 640 and 390 × 844 without scrolling with password fields collapsed.
- Verified repeated sessions for each activity, water and distance steppers, one reading per Sunday, date changes from the form, closed-day protection, reopen, edit, delete and completion. Verified a 15th entry appeared in the originating daily log.
- Exercised activity charts, week popups and back navigation, yearly drill-down, water and weight history, seven concurrent goals, measurement switching, and the weight goal timeline.
- Tested profile and reminder settings, a three-item reminders queue, snooze all, password set, unlock, change and removal. Downloaded JSON and restored it. Opened the exported workbook and checked all six worksheet names.
- Reloaded offline and tested local OCR with the supplied Strava feed layout. Read 2.80 km and 32m 36s, rounded to 33 minutes. Manual review remains necessary.
- Tested a v1.0.1 to v1.1.0 cache upgrade using an encrypted sample profile on the same path. Verified the stored snapshot remained unchanged after activation and offline reload. Unlocked, reopened the completed day and saved water while retaining the original walk.
- Additional model checks passed for calendar thresholds, 12 months of leap-year week boundaries, 30 combinations of goal period, unit and location, Sunday uniqueness, snooze options and clock rejection.

## Device checks after publishing

Open the actual Pages URL, check Install or the browser installation menu, close and reopen the installed app, then check Ready offline and try airplane mode. Browser installation prompts, physical Android and iOS devices, and the live GitHub deployment were outside the local test environment. In-app reminders appear while the app is open or when it is reopened.
