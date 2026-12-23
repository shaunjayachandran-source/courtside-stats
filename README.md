# Courtside stats

A courtside stat tracker for youth basketball. Tap a player and a stat during the game, then copy a box score for the team group chat or a CSV for a spreadsheet.

Everything is in `index.html`. There is no build step.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The whole app: scoreboard, stat pad, box score, setup, saved teams, photo roster scan, XbotGo score bar |
| `manifest.webmanifest` | Lets phones add it to the home screen as an app |
| `sw.js` | Keeps a copy on the phone so it opens with no signal |
| `icon-*.png`, `apple-touch-icon.png` | Home-screen icons |
| `vercel.json` | Tells browsers to check for a new version of the page and offline helper each time |
| `google-sheets/Code.gs` | Apps Script for the season Google Sheet: receives each game from the Send to Google Sheet button |

## Sign in with Google (recommended)

Anyone using the app taps Setup > Sign in with Google. Courtside then keeps a "Courtside stats season" Sheet and saves recap Docs in that person's own Google Drive. It asks only for the drive.file permission, so it can open only files it creates.

One-time setup by the app owner in Google Cloud Console: create a project, enable the Google Drive API and Google Sheets API, set up the OAuth consent screen (External, scopes drive.file, openid, email, then publish to production), and create a Web application client with this site as an authorized JavaScript origin and as an authorized redirect URI (with and without the trailing slash). Put the client ID in `GCID_BUILTIN` near the Google section of `index.html`, or paste it into Setup > Advanced Google settings to try it first.

## Google Sheet with a script (advanced)

The season Sheet has Games, Players and Season tabs. Paste `google-sheets/Code.gs` into the Sheet (Extensions > Apps Script), deploy it as a Web app (Execute as: Me, Who has access: Anyone), then put the Web app link and the key from the top of `Code.gs` into Courtside Setup > Google Sheet. Sending the same game again replaces its rows.

## Deploy on Vercel

1. Import this repository at vercel.com/new.
2. Framework preset: **Other**. Leave the build command and output directory empty.
3. Deploy. Every change pushed to `main` redeploys automatically.

## Install on a phone

Open the Vercel link in Safari (iPhone) or Chrome (Android), then **Share → Add to Home Screen** (iPhone) or **⋮ → Add to Home screen** (Android). Open it once with a signal before game day so the offline copy is saved.

## Good to know

- Stats and saved games live in each phone's browser. They do not sync between devices, and they are separate from any copy opened elsewhere.
- Photo roster scan: see "Reading handwritten scorebooks" below. Check the names before saving.
- Check the bonus and foul-out numbers in Setup for your league.

## Reading handwritten scorebooks (photo roster scan)

In Setup, **Scan roster from a photo** reads screenshots, printed rosters and handwritten scorebook pages. You can pick up to 3 photos at once (for example, a two-page scorebook). Hard-to-read players are highlighted so you can fix them before saving, and if the page has both Home and Visitor you choose which team is yours.

How it reads the photo:

1. Opened inside Claude: Claude reads it. No setup.
2. On the website (Vercel), signed in with Google: the `api/scan.mjs` function sends the photo to Claude. It needs an Anthropic API key (setup below).
3. Otherwise: the phone's own text reader (fine for screenshots, weak on handwriting), then the copy-text tip.

### Turn on photo reading for the website (one time, about 5 minutes)

1. Go to console.anthropic.com, sign in, open **API keys**, tap **Create key** and copy it. Under **Billing > Limits**, set a monthly spend limit (for example $5). A roster scan costs roughly a cent or two.
2. In Vercel, open the **courtside-stats** project > **Settings** > **Environment Variables**.
3. Add `ANTHROPIC_API_KEY` with the key you copied. Save.
4. Optional: add `SCAN_ALLOWED_EMAILS` with the Google emails allowed to scan, separated by commas (for example your own and your assistant coach's). Leave it out to let anyone who signs in use it, which spends from your key.
5. Open **Deployments**, tap the three dots on the newest one and choose **Redeploy**.

The key stays on Vercel. It is never in `index.html` or on anyone's phone. Never paste it into GitHub.

Tips for better scorebook photos: shoot straight down in good light, fill the frame with the names and numbers column, and avoid shadows from your phone.
