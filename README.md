# PilahAI — AI Waste Sorting Assistant

Jakarta now requires every household to sort four ways. PilahAI tells you which bin in ten seconds, including when an item belongs in two.

Snap a photo of a waste item and PilahAI tells you which of Jakarta's four mandatory bins it goes in — organik, anorganik, B3, or residu — how to prepare it, and what you save by keeping it out of the landfill.

Built for the **Arbiter Hacks V1** theme track **"Rethinking Waste"**.

## Why four bins

Under **Ingub DKI Jakarta No. 5/2026** (effective 10 May 2026) every Jakarta household must sort waste into four categories: **organik, anorganik, B3, residu**. Since **1 August 2026, TPST Bantargebang accepts residual waste only** — everything else has to go somewhere better. PilahAI is built on that legal four-way system, not on a generic recyclable / not-recyclable label.

## Features

- **AI Scan** — Upload a photo (or use your phone camera) and Google Gemini vision (`gemini-3.5-flash-lite`, fallback `gemini-3.8-flash`) classifies the item: Jakarta category, material type, bin, certainty (high/medium/low), disposal steps, a reuse idea, estimated CO₂ saved, and a hazard warning when relevant.
- **Split answers & follow-up questions** — When one item belongs in two bins (e.g. a coffee cup: plastic lid vs. plastic-lined cup), the result splits it into parts with a prep step for each. When the right bin depends on something the photo cannot show (e.g. is the pizza box greasy?), the app asks one tappable question and resolves the answer.
- **Demo mode** — No API key? Try the built-in samples with pre-written classifications. SVG illustrations are honestly labelled *"Illustration · pre-written answer"*; recorded Gemini answers are labelled *"Recorded Gemini answer"* with the model and date.
- **Capture mode** — Add `?capture=1` to the URL. After any live scan, a **Download sample** button saves a recorded sample (downscaled photo + the model's exact JSON answer + model + date) that you can add to `samples/` — so any item you photograph at home (a PET Aqua bottle, a used cardboard box, a coffee sachet, a remote battery, a used cooking-oil bottle…) can become a demo or eval item. See "Adding your own samples" below.
- **Waste log & stats** — Every scan is saved locally. Stats count only items you tapped **"Sorted it ✓"** on: items scanned, items kept out of Bantargebang, estimated CO₂ saved, and a breakdown by the four categories (bar chart). Delete single entries or clear the whole log.
- **Where to Recycle (Jakarta)** — Drop-off points verified 2026-12-03 against Google Maps place listings (name, area, coordinates, hours, phone where listed). Filter by material accepted; sort nearest-first with your location. A **Drop-off bag** collects the B3, e-waste and textile items you sort, and links each to the directory filtered for that material. No textile drop-off point in this list is verified yet — the app says so instead of inventing one.
- **EN/ID toggle** — Full interface in English or Bahasa Indonesia, including the prompt sent to the model. Saved in localStorage.
- **Eval harness** — `eval.html` measures the live classifier against photos whose ground truth is in the filename (`anorganik__pet-aqua-bottle-01.jpg`), with accuracy, a 4×4 confusion matrix, a miss list, and a Markdown report export. Results live in `eval/RESULTS.md`. No results are claimed before a run happens.
- **Privacy first** — Your API key and your scan log live only in your browser's localStorage. Nothing is uploaded to any server except the photo you choose to send to Google's Gemini API.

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

Live analysis uses **gemini-3.5-flash-lite** (free tier: about 500 requests/day) with
automatic fallback to **gemini-3.8-flash** (about 20 requests/day). If a model is
unavailable (404) the next one is tried; a 429 means the daily quota is reached, and
a 400/403 means the key is wrong — the app says which one. The key is stored only in
your browser (localStorage) and is sent only to Google's Generative Language API
(`generativelanguage.googleapis.com`). It is never hardcoded in this project and never
sent anywhere else. You can remove it any time from Settings.

## How numbers are calculated

The model never returns a CO₂ number. It returns a **material type** (PET, HDPE,
cardboard, food waste, …); the app computes the saving:

- **Factors:** US EPA WARM version 16 net lifecycle emission factors
  (EPA-530-R-23-018, December 2023, Exhibit 1-1), in MTCO₂e per short ton.
  Saving per kg diverted from landfill = (landfill factor − diversion factor)
  × 1.1023. Diversion is recycling for anorganik items, composting for organik
  items. Example: a 30 g PET bottle — (0.02 − (−1.04)) × 1.1023 × 0.030 kg ≈
  **35 g CO₂e**.
- **Weights:** the model estimates the item's weight in grams from the photo;
  when it cannot, the app uses a typical weight for one common item of that
  material (e.g. PET bottle 30 g, aluminium can 15 g, glass jar 250 g). These
  are rough estimates (±50%) — the number is labelled "estimate" in the UI.
- **Missing factors:** batteries and textiles have **no WARM factor**, so the app
  shows "—" instead of inventing a number. B3 and residu items also show "—":
  collecting them is not a diversion from landfill in the WARM sense.
- **Indonesia caveat:** WARM factors are US averages. Indonesian landfills
  emit more methane per tonne of organic waste than the US average, so the
  composting saving shown for food waste is a conservative lower bound for
  Jakarta — the real saving is likely larger.

## Adding your own samples

No recorded samples ship with the app — the built-in ones are SVG illustrations
with pre-written answers, clearly labelled. To add a real one:

1. Open the app with `?capture=1` (e.g. `http://localhost:8000/?capture=1`).
2. Save a Gemini key in Settings, photograph any item at home, and analyse it.
3. Click **Download sample** — you get a `.sample.json` with the downscaled
   photo, the model's exact answer, the model name, and the date.
4. Add it to `samples/` (see `samples/samples.js` for the format) and it
   appears in the demo panel as a *Recorded Gemini answer*.

The same photos can feed the eval harness: name them
`<category>__<item>-<nn>.jpg` and run `eval.html`.

## Eval harness

Open `eval.html`, pick photos named `<category>__<item>-<nn>.jpg`
(`organik` / `anorganik` / `b3` / `residu`), and press **Run eval**. Calls are
spaced 4 seconds apart. The harness reports accuracy, a 4×4 confusion matrix,
misses, and exports a Markdown report for `eval/RESULTS.md`. A split answer
counts as correct if the expected category is one of its parts; a follow-up
the harness cannot answer counts as unresolved.

## Tech

- Vanilla HTML / CSS / JavaScript — no frameworks, no CDN dependencies, system fonts
  only, so the app works offline (except the optional Gemini API call).
- Mobile-first responsive layout, accessible labels, keyboard-usable.
- `localStorage` for the API key, the waste log, and the language choice.

## Project structure

```
index.html          UI markup (Scan, My Log, Where to Recycle, Settings)
styles.css          All styling
app.js              Upload + Gemini call, demo samples, log/stats, drop-off directory, i18n
samples/
  samples.js        Demo samples (SVG illustrations with pre-written answers)
eval.html           Eval harness UI
eval/
  eval.js           Eval runner (filename ground truth, 4 s delay, Markdown export)
  RESULTS.md        Measured eval results (empty until the first run)
README.md           This file
DEVPOST.md          Devpost submission draft
LICENSE             MIT
```

## License

MIT — see `LICENSE`.
