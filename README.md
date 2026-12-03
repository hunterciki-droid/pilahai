# PilahAI — AI Waste Sorting Assistant

Snap a photo of a waste item and PilahAI tells you which bin it goes in, how to dispose of it safely, and what you save by recycling it.

Built for the **Arbiter Hacks V1** theme track **"Rethinking Waste"**.

## Features

- **AI Scan** — Upload a photo (or use your phone camera) and Google Gemini vision
  (`gemini-2.5-flash`) classifies the item: category, recyclable or not, bin color/label,
  confidence, disposal steps, a reuse idea, estimated CO₂ saved, and a hazard warning
  when relevant.
- **Demo mode** — No API key? Try 6 built-in sample items (Plastic Bottle, Cardboard Box,
  Banana Peel, Old Phone Battery, Glass Jar, Aluminum Can) with pre-written
  classifications and hand-drawn SVG illustrations. Clearly labeled "Demo — sample
  result, no AI call".
- **Waste log & stats** — Every scan is saved locally: total items, % diverted from
  landfill, estimated CO₂ saved, and a breakdown by category (bar chart). Delete single
  entries or clear the whole log.
- **Where to Recycle (Jakarta)** — A community-sourced directory of drop-off points and
  waste banks (Bank Sampah Induk, Waste4Change, Rekosistem, and more), filterable by
  material accepted, with links to Google Maps searches.
- **Privacy first** — Your API key and your scan log live only in your browser's
  localStorage. Nothing is uploaded to any server except the photo you choose to send
  to Google's Gemini API.

## How to run

No build step, no dependencies. Just open the page:

**Option A — open directly:**

```bash
open index.html        # macOS
xdg-open index.html    # Linux
```

The app works from `file://` as well as from any static host.

**Option B — local server (recommended):**

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

**Option C — GitHub Pages:** push this folder to a public repo, enable Pages
(Settings → Pages → Deploy from branch), and share the URL.

## How to get a free Gemini API key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey) and sign in with a
   Google account.
2. Click **Create API key**.
3. Open PilahAI → **Settings**, paste the key, and click **Save key**.

The free tier covers casual personal use. The key is stored only in your browser
(localStorage) and is sent only to Google's Generative Language API
(`generativelanguage.googleapis.com`). It is never hardcoded in this project and never
sent anywhere else. You can remove it any time from Settings.

## Tech

- Vanilla HTML / CSS / JavaScript — no frameworks, no CDN dependencies, system fonts
  only, so the app works offline (except the optional Gemini API call).
- Mobile-first responsive layout, accessible labels, keyboard-usable.
- `localStorage` for the API key and the waste log.

## Project structure

```
index.html    UI markup (Scan, My Log, Where to Recycle, Settings)
styles.css    All styling
app.js        Upload + Gemini call, demo samples, log/stats, drop-off directory
README.md     This file
LICENSE       MIT
```

## License

MIT — see `LICENSE`.
