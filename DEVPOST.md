# PilahAI — Devpost submission draft (Arbiter Hacks V1, Theme Track: Rethinking Waste)

> Deadline: Monday 21 December 2026, 12:00 WIB (00:00 EST).
> Repo: https://github.com/hunterciki-droid/pilahai
> Live demo: https://hunterciki-droid.github.io/pilahai/ (after GitHub Pages is enabled)

## What it does

PilahAI is a web app that tells you, in seconds, what to do with a piece of waste. Snap a photo (or pick one of the built-in samples) and it identifies the item, says whether it is recyclable, which bin it belongs in, and how to prepare it — plus a reuse idea and the CO₂ you save by recycling it instead of landfilling it.

Every scan is saved to a personal waste log with running stats (items scanned, diversion rate, CO₂ saved) and a breakdown by material. A "Where to Recycle" directory lists real Jakarta drop-off points — bank sampah, e-waste recyclers, textile donation — filterable by material, each linking out to Google Maps.

## The waste problem it targets (Theme Track requirement)

In Indonesian cities most household waste still ends up mixed in one bin, and a large share of recyclables is lost to landfill because people are not sure what goes where — a greasy pizza box, a phone battery, a coffee cup all look the same at a glance. PilahAI attacks the decision moment itself: the 10 seconds when someone is holding an item over a bin. If sorting is one photo away, more material gets diverted, and the log turns that into a visible habit.

How we would measure whether it works: (1) share of scanned items the user actually diverts (recyclable items logged vs. items marked "not recyclable"), (2) repeat usage over 30 days — a one-time novelty vs. a habit, (3) drop-off link clicks per material, which shows whether people follow through to a real recycling point.

## How we built it

- Vanilla HTML/CSS/JS, no build step, no frameworks — the whole app is three files and runs from `file://` or GitHub Pages.
- Live analysis calls Google Gemini 2.5 Flash (vision) with the user's own free API key, stored only in their browser's localStorage. The model returns strict JSON (category, recyclable, bin, confidence, disposal steps, reuse idea, CO₂ estimate, hazard warning), parsed defensively.
- Demo mode works with no key at all: six sample items with hand-drawn SVG illustrations and full pre-written classifications, so judges can try the whole flow in seconds.
- The log and stats are localStorage-only — no account, no server, no data leaves the device except the image sent to Gemini when the user scans.

## Challenges we ran into

- Getting a vision model to answer in strict JSON reliably: the prompt pins the schema, and the parser strips markdown fences and falls back to the first `{...}` block.
- Photos from phones are huge, so uploads are downscaled to max 1024px JPEG client-side before the API call — faster and cheaper.
- Making the drop-off list honest: we only list points we can name confidently and link each to a Google Maps search instead of inventing street addresses, with a "verify before visiting" note.

## What's next

- Multi-city drop-off data beyond Jakarta, contributed by the community.
- A "scan history → monthly report" export and streaks to keep the sorting habit going.
- On-device classification for the most common items so the app works fully offline.

## Built with

JavaScript, HTML, CSS, Google Gemini 2.5 Flash (vision).

## Try it

1. Open the live demo link above.
2. No key? Click a sample item (e.g. Plastic Bottle) to see a full result instantly.
3. Have a free Gemini key? Paste it in Settings, upload a photo of any waste item, and get a live AI classification.
