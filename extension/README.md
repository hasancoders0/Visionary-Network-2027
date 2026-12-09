# Visionary Work Tracker — local extension demo

This folder contains the Chrome Manifest V3 tracker. Clicking the toolbar icon opens the tracker in Chrome's side panel. Sign-in, assigned-project lookup, and Today/This Week totals use the Visionary Network app API. Starting tracking creates an open session in the database; stopping tracking finalizes it. Screenshots are saved locally first, then uploaded through the app server to the private Backblaze B2 bucket and linked to the matching database work session.

## Load it locally

1. Open Chrome and visit `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select this repository's `extension` folder.
4. Pin **V-Net Time Tracker** from the extensions menu.
5. Start the app with its database configured, open a normal work page, and click the extension icon to open the side panel.
6. Sign in using an active Visionary Network account. The extension connects to `https://vnet-it.com` automatically; no app address entry is needed.
7. Choose one of your assigned projects. **Full Screen** is the default under **Permission**; select **Current Browser** if you only want the active tab captured.
8. Turn tracking on to begin a timer. Screenshots are captured at random intervals between 10 and 20 minutes (about four per hour on average) and a short sound plays after each capture. **Current Browser** captures the active tab. **Full Screen** opens Chrome's screen chooser and continues capturing if the side panel is closed. Keep the background capture tab open until tracking is stopped. Ending screen permission stops captures but leaves the timer running. Work time is saved to the database in 30-minute segments; turning tracking off saves the final partial segment. Today and This Week totals are loaded from the database and refresh after each successful save.
9. Click the ↗ button to open the local screenshot diary. **Clear local screenshots** removes the saved images from this browser profile.

## Demo behavior

- The project list comes from the signed-in user's database access.
- Capture frequency is randomized between 10 and 20 minutes, averaging about four screenshots per hour; Chrome may delay a scheduled capture if the browser is busy.
- New screenshots are resized and JPEG-compressed toward a 50 KB maximum before upload. Very detailed screens may need more resizing to reach that size, which can reduce text sharpness.
- The extension automatically removes old local copies after two calendar months and keeps the newest 200 uploaded local screenshots. Screenshots waiting to upload are retained for retry.
- Current Browser may be blocked on protected pages such as `chrome://` pages, Chrome Web Store, or browser permission pages. Keep the target page in the foreground when checking scheduled captures.
- Screenshot files remain in the extension's IndexedDB until cleared or the extension's site data is removed. Clearing local screenshots does not remove copies from Backblaze B2.
- Extension sessions expire after 12 hours. Signing out removes the saved token from this browser profile; a token copied elsewhere remains valid until it expires.
- Starting and stopping tracking update the session in the current app server. Only finalized sessions count toward Today/This Week and diary hours. Screenshots from a current session can appear in the project diary as soon as they upload. If the network is unavailable, session actions and screenshots remain queued locally and retry when the connection returns or after sign-in.
- Screenshots captured before a database work session exists remain local and cannot appear in the project diary.
- In production, set `VISIONARY_EXTENSION_ORIGINS` on the app server to the allowed extension origin, for example `chrome-extension://<extension-id>`. The development server permits unpacked Chrome extensions for local testing.
- For local development, change the `APP_BASE_URL` constant near the top of `sidepanel.js` to `http://localhost:3000` before loading the extension. Production users do not need to enter or configure an app address.

## Backblaze B2 configuration

Configure these variables in the main app server's `.env.local` for local development and in the server environment for production:

```env
B2_KEY_ID=...
B2_APPLICATION_KEY=...
B2_BUCKET_NAME=vnet-work-screenshots
B2_ENDPOINT=https://s3.us-east-005.backblazeb2.com
B2_REGION=us-east-005
```

The B2 key stays on the app server and is never included in this extension. The private bucket is accessed only by the authenticated app API; the API records each screenshot's B2 object key in `WorkScreenshot`. No schema migration is needed if the existing `WorkScreenshot` model has already been migrated.

## Permissions

The extension requests access to ordinary HTTP and HTTPS pages for Current Browser captures, plus Chrome's desktop-capture permission for Full Screen captures. Full Screen capture starts only after the user chooses a screen in Chrome's picker and turns tracking on. Chrome's protected pages remain unavailable to Current Browser captures. Passwords are sent to the app server over HTTPS in production and are not saved by the extension; the extension stores a signed session token for up to 12 hours.
