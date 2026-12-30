# Well365 1.0.1 mobile update

Setup and Install were reviewed in Chrome using 320 × 568, 360 × 640 and 390 × 844 frames. The fallback instructions appeared when the native prompt was unavailable. The 219 automated checks passed again. Native phone installation still needs a device check.

# Well365 1.0.0 verification

The release was tested with disposable records on a local subpath. No test records, browser profile, backups or sample spreadsheets are included in this distribution.

## Browser checks

- First run, setup without a password, local persistence, reload, calendar colours and the View day action.
- Distance controls from 3.7 through 3.8, 3.9 and 4 km. Water controls from 1 through 1.1 and 1.2 L. Quarter-litre and half-litre quick selections.
- Three entries totalling 55 activity minutes, followed by a 10-minute Sports entry. The daily log immediately showed four entries and 65 minutes. Water remained separate.
- Complete, reload, reopen, edit duration, delete a water entry and snooze a pending reminder.
- Home and trend water saves, a Sunday weight save, monthly and yearly weight views, historical entry saves and review of daily details from weekly and monthly charts.
- Back from a selected day restores the week breakdown. The year view shows all twelve months. December drills into December.
- A single 4 km walk advanced the 3 km daily and 100 km monthly goals independently. Daily yoga, daily water, a target Sunday, an ad hoc time target and retaining a value when switching between distance and duration were checked.
- Inspected layouts in 360 × 800 and 412 × 892 browser frames. Corrected and retested wrapping of a three-digit chart label.
- A generated English image with 3.70 km and 00:41:00 returned 3.7 km and 41 minutes using the bundled reader.
- After caching, removed the page, scripts, styles and assets from the test server, leaving the service worker endpoint. Reloaded, recorded a meditation entry, reloaded again and verified its contribution to the goal. Restored the files after the check.

## Automated checks

146 date, calculation, validation and file assertions were run under both Asia/Kolkata and America/New_York. Coverage included four years of month boundaries, a leap day, the week crossing New Year, activity thresholds, unit totals, filters, recurrence, simultaneous reminders, snooze options, duplicate Sunday protection, encryption and malformed data rejection.

73 additional assertions ran against the application functions using simulated storage and forms. They exercised password enablement and change, lock and unlock, password removal, plain and encrypted restore, return destinations, monthly and yearly weight returns, water returns, 25 activity and period combinations and goal history.

The generated .xlsx file was opened independently with openpyxl. The six worksheet names, individual values, daily total and special characters were checked.

## Scope

The browser checks used Chrome. Physical Android and iOS installations, the user's GitHub deployment, actual treadmill screens, device-specific file pickers and a physical phone-to-phone transfer were not tested. The real-time alarm capability is limited to in-app reminders.
