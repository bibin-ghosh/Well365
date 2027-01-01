# Well365 1.1.0

Well365 is a mobile-first, offline activity diary. The Sunset Orange release is ready for a static HTTPS host. No build step, API key, database server or account is needed. The first launch starts with a blank profile and no sample records.

## Updating an existing installation

1. Before deploying, go to **Settings → Back up records** and keep the private JSON file outside GitHub.
2. Extract the release. Replace the files in the same published folder, including the assets directory and sw.js. Keep your current Pages URL and repository name. Do not upload your private backup.
3. After deployment, open the existing site online. Allow the offline files to download and close all old Well365 tabs and app windows, then reopen. Confirm **Well365 · 1.1.0** and **Ready offline** in Settings. Your saved records should appear automatically in the original browser profile. If they do not, check the address and profile before restoring the JSON backup.
4. Test airplane mode. The demo is separate and never belongs in the production folder.

## Publish on GitHub Pages

1. Extract the ZIP on your computer. Make a new GitHub repository, for example **well365**. Keep it separate from Save 50. Use a public repository if required by your GitHub plan.
2. In the repository, choose **Add file → Upload files**. Drag the extracted contents, including the entire **assets** folder. Commit to **main**. Check that **index.html**, **sw.js**, **manifest.webmanifest** and **assets/** are directly at the top level. Uploading the unopened ZIP or a containing folder will not put the app at the site root.
3. Open **Settings → Pages**. Under **Build and deployment**, select **Deploy from a branch**, then **main** and **/ (root)**. Save.
4. Open the published HTTPS link shown on the Pages screen. It typically looks like `https://YOUR-USERNAME.github.io/well365/`. Wait for **Ready offline** on the setup screen or at the bottom of Home or Settings. The first visit downloads about 7 MB including the offline photo reader.
5. Tap **Install** in the header. If the native prompt is unavailable, follow the instructions shown. On Android, open the site in Chrome and use **Install app** or **Add to Home screen** in the browser menu. On iPhone, open in Safari and use **Share → Add to Home Screen**. Launch from the icon before entering records. Some browser and installed-app storage areas are separate.
6. Complete setup in the app you intend to use. To check offline operation, switch to airplane mode, reopen the icon and view the calendar. Do not launch the site by double-clicking index.html from the ZIP.

For GitHub documentation see [Configure a Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Keep your records safe

- Share the published app link with someone else so they can start their own diary. Each browser profile and device has its own records. There is no cloud sync or multi-user switch. Sharing one unlocked browser profile shares the same diary.
- Never upload health records, Excel exports or JSON backups to the repository. Keep other sites hosted on the same GitHub Pages origin trustworthy. They share browser origin access even if their paths are different.
- Records use browser local storage. Private browsing, clearing site data, uninstalling or running out of device space may affect storage. Back up regularly, especially before updates, changing phones or changing your site's address. A failed write shows an error.
- Choose an optional password at setup or in **Settings → App password**. Password protection encrypts local records with Web Crypto AES-GCM and a password-derived key. Use a long, unique password. Closing and relaunching the app or reloading requires the password again. Use **Lock now** when handing over the phone. Leaving an unlocked session in the background does not lock it.
- Use **Settings → Back up records** for a complete JSON copy, including entries, profile, goals, day completion and reminders. A protected backup needs the password in use when you created it. Changing a password does not change earlier files. Without a password the backup is readable.
- To transfer, install on the new device and use **Restore from backup** at setup or in Settings. Select the JSON file and confirm. Restoring replaces the entire local diary and its password setting. It does not merge records. Back up the destination first. There is no remote recovery for a lost password. Recovery requires an accessible backup.
- **Export Excel report** produces an unencrypted .xlsx workbook with Activities, Water, Weight, Goals, Days and Profile. Use it for review. Restore accepts Well365 JSON files only.

## Log a day

- In Add Entry, pick the date, expand any recorded total to review individual sessions, or tap + Add for a separate entry. Save returns to the selected date and refreshes totals. From a daily log, Add another entry returns to that log.
- Walk or Run includes outdoor or treadmill, distance in kilometres and duration in whole minutes. Yoga, Meditation, Exercise and Sports take minutes. Each save creates a separate record unless you opened an existing row for editing. Edit or delete by selecting the row in the daily log.
- Optional photo entry works in Walk or Run. Choose or paste a clear English Strava activity screenshot with the Distance and Time row. Check the exact duration and tap Use to apply rounded whole minutes. Other layouts and treadmill displays may need manual entry. Recognition runs locally. It looks for distance in kilometres and duration such as 00:41:00 or 41 min. Two-part clock values are interpreted as minutes and seconds. Check and correct both values before saving. Photos are discarded. No Strava account connection is required or included.
- Water shortcuts fill the amount for one drink. Save each drink to increase the daily total. The plus and minus controls change litres, kilometres and kilograms by 0.1. You can type other decimal amounts, including 0.25 L.
- A starting weight is optional on any setup day. Further readings are limited to one per Sunday. Selecting an already recorded Sunday opens that record for editing. A Sunday setup baseline can be superseded by that Sunday's reading.
- **View day** opens today. A calendar date opens its own log. **Mark day as complete** clears the daily reminder even for a rest day. Reopen to resume reminders. Saving an entry alone leaves an open day open. Completed days are read-only until you explicitly choose Reopen day.
- Calendar colours use exercise time including meditation, yoga and sports. Completed past dates without activity are grey. Today stays white until activity is logged, with an orange outline. Light is 1–29 minutes, Active is 30–60, and Super is over 60. Future days are white. Water and weight never change the colour.

## History and goals

- Weeks run Monday to Sunday. A weekly bar opens that date's log. In the monthly chart, weeks stop at month boundaries so the bars add up to the month. Tap a bar for that week's breakdown and daily logs. A yearly bar opens its month. **Today’s log** always opens today. The two series use different scales. Orange uses total minutes on the left and teal uses Walk / Run kilometres on the right.
- Water history offers weekly and monthly daily values plus yearly monthly averages based on recorded days. Weight history uses Sunday readings by month, with monthly averages by year. Missing measurements are not counted as zero.
- Create multiple independent goals per activity. The same walk may advance a daily 3 km goal and a monthly 100 km goal without duplicating the daily distance. Choose Daily, Weekly, Monthly, Yearly or Ad hoc. Recurring goals count matching entries for the whole current calendar period. Custom dates are inclusive. For walks, choose distance or duration and filter by Outdoor, Treadmill or Both.
- Water uses one daily target. Weight uses one target weight and a future Sunday. The latest available reading at creation is the baseline. The goal timeline shows the most recent measurement and its actual date. The line ends at that measurement. Goal history uses saved records and the goal settings, so edits may change calculated past results.
- The bell collects due reminders from setup onward. Daily tracking defaults to 9:30 pm and Sunday weigh-in to 6:30 am, using device local time. Change the time and snooze behaviour separately. Snooze by minutes, to a later time today or to a time tomorrow. Missed items keep their original dates.
- Reminders are in-app. Review them on Home or when reopening the app. They cannot wake a closed app or sound a background alarm.

## Maintenance

Keep the same HTTPS origin and repository path across releases. Change the version suffix in sw.js whenever you update the cached files, publish the complete release, then reopen online and reload to pick up the new cache. Back up first.

DM Sans is supplied under the SIL Open Font License. The local photo reader bundles Tesseract.js, its WebAssembly core and English language data. Their licence and notice files are in assets/.
