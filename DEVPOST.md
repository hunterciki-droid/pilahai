# PilahAI — Devpost submission draft (Arbiter Hacks V1, Theme Track: Rethinking Waste)

> Deadline: Monday 21 December 2026, 12:00 WIB (00:00 EST).
> Repo: https://github.com/hunterciki-droid/pilahai
> Live demo: https://hunterciki-droid.github.io/pilahai/ (after GitHub Pages is enabled)

## What it does

Jakarta now requires every household to sort four ways. PilahAI tells you which bin in ten seconds, including when an item belongs in two. Unlike generic waste-ID apps that stop at "recyclable / not recyclable", PilahAI is built on Jakarta's mandatory four-way system (Ingub DKI Jakarta No. 5/2026: organik, anorganik, B3, residu) and answers the decision moment itself: snap a photo, get the bin, the prep steps, and a reuse idea — plus a running log of what you actually kept out of Bantargebang, which since 1 August 2026 accepts residual waste only.

When one item belongs in two bins — a coffee cup is a plastic lid plus a plastic-lined cup; a greasy pizza box is cardboard that no longer belongs with clean paper — PilahAI splits the answer into parts, one bin each, with a prep step per part. When the right bin depends on something the photo cannot show (is the box greasy? is there liquid left?), it asks one tappable question and resolves the answer instead of guessing.

Every scan is saved to a personal waste log. Stats count only items the user confirmed with "Sorted it ✓": items scanned, items kept out of Bantargebang, estimated CO₂ saved, and a breakdown by the four categories. A "Drop-off bag" collects the B3, e-waste and textile items you sort and links each to a verified Jakarta drop-off directory (name, area, hours, phone — verified 2026-12-03 against Google Maps listings), filterable by material and sortable nearest-first. The whole interface works in English or Bahasa Indonesia.

## The waste problem it targets (Theme Track requirement)

In Indonesian cities most household waste still ends up mixed in one bin, and a large share of recyclables is lost to landfill because people are not sure what goes where — a greasy pizza box, a phone battery, a coffee cup all look the same at a glance. Since August 2026 the stakes are legal as well as environmental: Jakarta households must sort four ways, and Bantargebang takes residual waste only. PilahAI attacks the decision moment itself: the 10 seconds when someone is holding an item over a bin. If sorting is one photo away, more material gets diverted, and the log turns that into a visible habit.

How we would measure whether it works: (1) share of scanned items the user actually confirms sorted, (2) repeat usage over 30 days — a one-time novelty vs. a habit, (3) drop-off link clicks per material, which shows whether people follow through to a real recycling point.

## How we built it

- Vanilla HTML/CSS/JS, no build step, no frameworks — the whole app runs from `file://` or GitHub Pages.
- Live analysis calls Google Gemini `gemini-3.5-flash-lite` (fallback `gemini-3.8-flash`) with the user's own free API key, stored only in their browser's localStorage. The model returns strict JSON (material type, Jakarta category, certainty, disposal steps, reuse idea, hazard warning, optional split parts or a follow-up question), parsed defensively. Photos are downscaled to max 1024px JPEG client-side before the call.
- The model never returns a CO₂ number. The app computes it from US EPA WARM v16 net lifecycle factors (EPA-530-R-23-018, Exhibit 1-1) times the item's estimated weight; materials with no WARM factor (batteries, textiles) show "—" instead of an invented number. See "How numbers are calculated" in the README.
- Demo mode works with no key at all: sample items with hand-drawn SVG illustrations and full pre-written classifications, honestly labelled "Illustration · pre-written answer". A capture mode (`?capture=1`) lets anyone record a real Gemini answer as a sample for the demo panel.
- An eval harness (`eval.html`) measures the live classifier against photos whose ground truth is in the filename, reporting accuracy, a 4×4 confusion matrix, and a miss list — results go in `eval/RESULTS.md`, never claimed before a run.
- The log and stats are localStorage-only — no account, no server, no data leaves the device except the image sent to Gemini when the user scans.

## Challenges we ran into

- Getting a vision model to answer in strict JSON reliably: the prompt pins the schema, and the parser strips markdown fences and falls back to the first `{...}` block.
- The default model changed during development when Google retired the
  previous generation on 1 December 2026 — the app now defaults to
  `gemini-3.5-flash-lite` with a `gemini-3.8-flash` fallback, and tells the
  user clearly whether a failure is a bad key (400/403), a spent quota (429),
  or a missing model (404).
- Photos from phones are huge, so uploads are downscaled to max 1024px JPEG client-side before the API call — faster and cheaper.
- Making the drop-off list honest: we verified each entry against its Google Maps listing and removed every entry we could not verify; textile has no verified drop-off point in the list yet, and the app says so instead of inventing one.

## What's next

- Multi-city drop-off data beyond Jakarta, contributed by the community.
- A "scan history → monthly report" export and streaks to keep the sorting habit going.
- On-device classification for the most common items so the app works fully offline.

## Built with

JavaScript, HTML, CSS, Google Gemini (gemini-3.5-flash-lite / gemini-3.8-flash vision).

## Try it

1. Open the live demo link above.
2. No key? Click a sample item (e.g. Greasy Pizza Box) to see a full result instantly — try answering its follow-up question.
3. Have a free Gemini key? Paste it in Settings, upload a photo of any waste item, and get a live AI classification.
