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

## Deploy on Vercel

1. Import this repository at vercel.com/new.
2. Framework preset: **Other**. Leave the build command and output directory empty.
3. Deploy. Every change pushed to `main` redeploys automatically.

## Install on a phone

Open the Vercel link in Safari (iPhone) or Chrome (Android), then **Share → Add to Home Screen** (iPhone) or **⋮ → Add to Home screen** (Android). Open it once with a signal before game day so the offline copy is saved.

## Good to know

- Stats and saved games live in each phone's browser. They do not sync between devices, and they are separate from any copy opened elsewhere.
- Photo roster scan uses the on-phone text reader on this site. It downloads about 6 MB the first time and is best with clean screenshots. Check the names before saving.
- Check the bonus and foul-out numbers in Setup for your league.
