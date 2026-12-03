"use strict";

/* PilahAI — AI Waste Sorting Assistant
 * Vanilla JS. No frameworks, no build step.
 * Live analysis calls Google Gemini (gemini-2.5-flash) with the user's own
 * API key stored in localStorage. The key is never hardcoded and is sent
 * only to Google's Generative Language API.
 */

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const KEY_STORAGE = "pilahai_gemini_key";
const LOG_STORAGE = "pilahai_waste_log_v1";
const CATEGORIES = [
  "Plastic", "Paper", "Cardboard", "Metal", "Glass",
  "Organic", "E-waste", "Hazardous", "Textile", "Other",
];

const CATEGORY_CLASS = {
  "Hazardous": "hazard",
  "Organic": "organic",
  "E-waste": "ewaste",
};

/* ------------------------------------------------------------------ */
/* Demo samples (no AI call) — clean inline SVG illustrations          */
/* ------------------------------------------------------------------ */
function svgWrap(inner) {
  return `<svg viewBox="0 0 64 64" role="img" aria-hidden="true">${inner}</svg>`;
}

const SAMPLES = [
  {
    id: "plastic-bottle",
    name: "Plastic Bottle",
    svg: svgWrap(
      `<rect x="26" y="6" width="12" height="8" rx="2" fill="#7fb3d5"/>` +
      `<path d="M26 14 L24 20 Q24 24 26 26 L26 54 Q26 58 30 58 L34 58 Q38 58 38 54 L38 26 Q40 24 40 20 L38 14 Z" fill="#aed6f1" stroke="#2e86c1" stroke-width="2"/>` +
      `<rect x="26" y="34" width="12" height="4" fill="#2e86c1" opacity="0.55"/>` +
      `<rect x="26" y="44" width="12" height="4" fill="#2e86c1" opacity="0.55"/>`
    ),
    result: {
      item: "PET plastic bottle",
      category: "Plastic",
      recyclable: "yes",
      bin: "Yellow / plastic recycling bin",
      confidence: 0.97,
      disposal_steps: [
        "Empty the bottle completely.",
        "Rinse it briefly to remove residue.",
        "Remove the cap and flatten the bottle.",
        "Drop it in the yellow plastic recycling bin.",
      ],
      reuse_idea: "Refill it as a plant-watering bottle or cut it into a small planter.",
      co2_saved_grams: 82,
      hazard_warning: null,
    },
  },
  {
    id: "cardboard-box",
    name: "Cardboard Box",
    svg: svgWrap(
      `<path d="M10 22 L32 12 L54 22 L54 50 L10 50 Z" fill="#d9a05b" stroke="#935116" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M10 22 L32 32 L54 22" fill="none" stroke="#935116" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M32 32 L32 50" stroke="#935116" stroke-width="2"/>` +
      `<path d="M10 22 L32 12 L54 22 L32 32 Z" fill="#e8c07a"/>`
    ),
    result: {
      item: "Corrugated cardboard box",
      category: "Cardboard",
      recyclable: "yes",
      bin: "Blue / paper & cardboard bin",
      confidence: 0.98,
      disposal_steps: [
        "Remove any tape, labels and plastic inserts.",
        "Flatten the box to save space.",
        "Keep it dry — wet cardboard cannot be recycled.",
        "Place it in the blue paper & cardboard bin.",
      ],
      reuse_idea: "Use it as storage, a moving box, or cut it into drawer dividers.",
      co2_saved_grams: 160,
      hazard_warning: null,
    },
  },
  {
    id: "banana-peel",
    name: "Banana Peel",
    svg: svgWrap(
      `<path d="M30 8 Q40 20 38 38 Q37 50 28 54 Q22 56 22 50 Q24 40 20 30 Q16 20 22 10 Q26 6 30 8 Z" fill="#f7dc6f" stroke="#b7950b" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M30 8 Q34 22 32 40" fill="none" stroke="#b7950b" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M22 12 Q26 26 24 44" fill="none" stroke="#b7950b" stroke-width="1.5" stroke-linecap="round"/>`
    ),
    result: {
      item: "Banana peel",
      category: "Organic",
      recyclable: "conditional",
      bin: "Green / organic & compost bin",
      confidence: 0.99,
      disposal_steps: [
        "Put it in the green organic bin or a home compost pile.",
        "Keep it out of recycling and landfill bins.",
        "If no compost service exists, bury it in garden soil.",
      ],
      reuse_idea: "Blend peels into a natural fertilizer tea for houseplants.",
      co2_saved_grams: 35,
      hazard_warning: null,
    },
  },
  {
    id: "phone-battery",
    name: "Old Phone Battery",
    svg: svgWrap(
      `<rect x="14" y="14" width="36" height="40" rx="4" fill="#f5b7b1" stroke="#922b21" stroke-width="2"/>` +
      `<rect x="26" y="10" width="12" height="4" rx="1" fill="#922b21"/>` +
      `<text x="32" y="34" text-anchor="middle" font-size="18" font-weight="bold" fill="#922b21">+</text>` +
      `<text x="32" y="46" text-anchor="middle" font-size="8" font-weight="bold" fill="#922b21">Li-ion</text>`
    ),
    result: {
      item: "Lithium-ion phone battery",
      category: "E-waste",
      recyclable: "conditional",
      bin: "E-waste / battery collection point — never a household bin",
      confidence: 0.98,
      disposal_steps: [
        "Do NOT put it in any household bin.",
        "Tape over the terminals to prevent short circuits.",
        "Store it in a cool, dry place away from flammables.",
        "Take it to an e-waste or battery collection point.",
      ],
      reuse_idea: "If it still holds a charge, a repair shop may reuse it as a spare part.",
      co2_saved_grams: 120,
      hazard_warning: "Lithium batteries can catch fire if punctured or shorted. Handle gently and never throw in regular trash.",
    },
  },
  {
    id: "glass-jar",
    name: "Glass Jar",
    svg: svgWrap(
      `<rect x="22" y="6" width="20" height="8" rx="2" fill="#a569bd"/>` +
      `<path d="M20 16 L44 16 Q46 18 46 22 L46 52 Q46 58 40 58 L24 58 Q18 58 18 52 L18 22 Q18 18 20 16 Z" fill="#aed6f1" fill-opacity="0.55" stroke="#2e86c1" stroke-width="2"/>` +
      `<path d="M22 30 Q28 36 24 46" fill="none" stroke="#2e86c1" stroke-width="2" stroke-linecap="round"/>`
    ),
    result: {
      item: "Glass jar",
      category: "Glass",
      recyclable: "yes",
      bin: "Green / glass recycling bin",
      confidence: 0.97,
      disposal_steps: [
        "Empty the jar and rinse out food residue.",
        "Remove the metal lid and recycle it separately.",
        "Do not break the glass — shards are hazardous to sorters.",
        "Place it in the green glass recycling bin.",
      ],
      reuse_idea: "Reuse as a storage jar for spices, pantry items or a small vase.",
      co2_saved_grams: 95,
      hazard_warning: null,
    },
  },
  {
    id: "aluminum-can",
    name: "Aluminum Can",
    svg: svgWrap(
      `<path d="M22 10 L42 10 Q46 12 46 16 L46 50 Q46 56 40 56 L24 56 Q18 56 18 50 L18 16 Q18 12 22 10 Z" fill="#d6dbdf" stroke="#616a6b" stroke-width="2"/>` +
      `<ellipse cx="32" cy="12" rx="10" ry="3" fill="#aeb6bf" stroke="#616a6b" stroke-width="1.5"/>` +
      `<rect x="22" y="26" width="20" height="12" fill="#e74c3c" opacity="0.8"/>`
    ),
    result: {
      item: "Aluminum beverage can",
      category: "Metal",
      recyclable: "yes",
      bin: "Yellow / metal & plastic recycling bin",
      confidence: 0.98,
      disposal_steps: [
        "Empty the can and rinse it briefly.",
        "Crush it to save space.",
        "Drop it in the yellow metal & plastic recycling bin.",
      ],
      reuse_idea: "Aluminum is infinitely recyclable — or reuse a clean can as a small herb planter.",
      co2_saved_grams: 140,
      hazard_warning: null,
    },
  },
];

/* ------------------------------------------------------------------ */
/* Drop-off directory — Jakarta (community-sourced)                    */
/* ------------------------------------------------------------------ */
const DROPOFFS = [
  {
    name: "Bank Sampah Induk (BSI) — Jakarta",
    area: "Jakarta (city-wide network)",
    materials: ["Plastic", "Paper", "Metal", "Glass"],
    note: "City-run waste bank network. Bring sorted, clean recyclables; they are weighed and credited.",
  },
  {
    name: "Waste4Change — Drop Point",
    area: "Jakarta & Tangerang",
    materials: ["Plastic", "Paper", "Metal", "Glass", "E-waste", "Organic"],
    note: "Social enterprise with drop points and pickup service for sorted waste.",
  },
  {
    name: "Rekosistem — Waste Station",
    area: "Jakarta (multiple stations)",
    materials: ["Plastic", "Paper", "Metal", "Glass"],
    note: "Smart waste stations that reward sorted recyclables with points.",
  },
  {
    name: "Sampah Muda / Waste4Change Send Your Waste",
    area: "Jakarta (online pickup)",
    materials: ["Plastic", "Paper", "Metal", "Glass", "E-waste"],
    note: "Schedule a pickup of sorted recyclables from your home or office.",
  },
  {
    name: "Dinas Lingkungan Hidup DKI Jakarta — TPS 3R",
    area: "Jakarta (neighborhood level)",
    materials: ["Plastic", "Paper", "Metal", "Glass", "Organic"],
    note: "Community reduce-reuse-recycle stations run with local RW/RT units.",
  },
  {
    name: "E-waste collection — ERTH / licensed recyclers",
    area: "Jakarta (drop points & pickup)",
    materials: ["E-waste"],
    note: "Licensed e-waste recyclers accept phones, batteries, laptops and cables.",
  },
  {
    name: "Bank Sampah Unit (community waste banks)",
    area: "Jakarta (neighborhood level)",
    materials: ["Plastic", "Paper", "Metal", "Glass"],
    note: "Hundreds of neighborhood waste banks across Jakarta — ask your RT/RW for the nearest one.",
  },
  {
    name: "Textile donation — clothing bins & charities",
    area: "Jakarta (malls & charity shops)",
    materials: ["Textile"],
    note: "Clean, wearable clothes can go to charity donation bins; worn-out textiles to textile recycling drives.",
  },
];

const MATERIAL_FILTER_MAP = {
  "Paper": ["Paper", "Cardboard"],
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getApiKey() {
  try { return localStorage.getItem(KEY_STORAGE) || ""; } catch (e) { return ""; }
}

function loadLog() {
  try {
    const raw = localStorage.getItem(LOG_STORAGE);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveLog(entries) {
  try { localStorage.setItem(LOG_STORAGE, JSON.stringify(entries)); } catch (e) { /* storage full/unavailable */ }
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    $("view-" + btn.dataset.view).classList.add("active");
    if (btn.dataset.view === "log") renderLog();
    if (btn.dataset.view === "dropoff") renderDropoffs();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

/* ------------------------------------------------------------------ */
/* Photo upload + preview                                              */
/* ------------------------------------------------------------------ */
let currentImageDataUrl = null; // full data URL of the selected photo
let currentImageBase64 = null;  // downscaled JPEG base64 (no data: prefix)
let currentImageMime = "image/jpeg";

const fileInput = $("fileInput");
const uploadZone = $("uploadZone");

$("choosePhotoBtn").addEventListener("click", () => fileInput.click());
$("uploadInner").addEventListener("click", (e) => {
  if (e.target.closest("button")) return; // button handles itself
  fileInput.click();
});

fileInput.addEventListener("change", () => {
  if (fileInput.files && fileInput.files[0]) handleFile(fileInput.files[0]);
});

["dragover", "dragenter"].forEach((evt) =>
  uploadZone.addEventListener(evt, (e) => { e.preventDefault(); uploadZone.classList.add("drag-over"); })
);
["dragleave", "drop"].forEach((evt) =>
  uploadZone.addEventListener(evt, (e) => { e.preventDefault(); uploadZone.classList.remove("drag-over"); })
);
uploadZone.addEventListener("drop", (e) => {
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) handleFile(file);
});

function handleFile(file) {
  if (!file.type.startsWith("image/")) {
    showStatus("Please choose an image file (JPG, PNG or WebP).", true);
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    currentImageDataUrl = reader.result;
    $("previewImg").src = currentImageDataUrl;
    $("uploadInner").classList.add("hidden");
    $("previewWrap").classList.remove("hidden");
    $("resultCard").classList.add("hidden");
    hideStatus();
    downscaleForApi(currentImageDataUrl);
  };
  reader.onerror = () => showStatus("Could not read that file. Please try another image.", true);
  reader.readAsDataURL(file);
}

/* Downscale to max 1024px and re-encode as JPEG to keep the API payload small. */
function downscaleForApi(dataUrl) {
  const img = new Image();
  img.onload = () => {
    const maxSide = 1024;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = canvas.toDataURL("image/jpeg", 0.85);
    currentImageBase64 = jpeg.split(",")[1];
    currentImageMime = "image/jpeg";
  };
  img.onerror = () => {
    // Fallback: send the original file as-is.
    const parts = String(dataUrl).split(",");
    currentImageBase64 = parts[1] || "";
    currentImageMime = "image/jpeg";
  };
  img.src = dataUrl;
}

$("removePhotoBtn").addEventListener("click", resetScan);
$("scanAnotherBtn").addEventListener("click", resetScan);

function resetScan() {
  currentImageDataUrl = null;
  currentImageBase64 = null;
  fileInput.value = "";
  $("previewImg").removeAttribute("src");
  $("previewWrap").classList.add("hidden");
  $("uploadInner").classList.remove("hidden");
  $("resultCard").classList.add("hidden");
  hideStatus();
}

/* ------------------------------------------------------------------ */
/* Status line                                                         */
/* ------------------------------------------------------------------ */
function showStatus(message, isError) {
  const el = $("scanStatus");
  el.innerHTML = isError ? escapeHtml(message) : '<span class="spinner" aria-hidden="true"></span>' + escapeHtml(message);
  el.classList.toggle("error", !!isError);
  el.classList.remove("hidden");
}
function hideStatus() { $("scanStatus").classList.add("hidden"); }

/* ------------------------------------------------------------------ */
/* Result card                                                         */
/* ------------------------------------------------------------------ */
function renderResult(result, isDemo) {
  $("resultEyebrow").textContent = isDemo ? "Demo result" : "AI result — Gemini 2.5 Flash";
  $("resultItem").textContent = result.item || "Unknown item";

  const cat = CATEGORIES.includes(result.category) ? result.category : "Other";
  const badge = $("resultCategory");
  badge.textContent = cat;
  badge.className = "category-badge" + (CATEGORY_CLASS[cat] ? " " + CATEGORY_CLASS[cat] : "");

  $("demoNote").classList.toggle("hidden", !isDemo);

  const rec = String(result.recyclable || "").toLowerCase();
  $("resultRecyclable").textContent =
    rec === "yes" ? "Yes" : rec === "no" ? "No" : rec === "conditional" ? "Conditionally" : "Unknown";
  $("resultBin").textContent = result.bin || "Check local guidance";
  const conf = typeof result.confidence === "number" ? result.confidence : null;
  $("resultConfidence").textContent = conf === null ? "—" : Math.round(conf * 100) + "%";
  const co2 = typeof result.co2_saved_grams === "number" ? result.co2_saved_grams : 0;
  $("resultCo2").textContent = co2 > 0 ? "~" + co2 + " g" : "—";

  const stepsEl = $("resultSteps");
  stepsEl.innerHTML = "";
  const steps = Array.isArray(result.disposal_steps) && result.disposal_steps.length
    ? result.disposal_steps
    : ["Sort it into the correct bin according to local guidance."];
  steps.forEach((step) => {
    const li = document.createElement("li");
    li.textContent = step;
    stepsEl.appendChild(li);
  });

  $("resultReuse").textContent = result.reuse_idea || "No reuse idea available for this item.";

  const hazardEl = $("resultHazard");
  if (result.hazard_warning) {
    hazardEl.textContent = "Warning: " + result.hazard_warning;
    hazardEl.classList.remove("hidden");
  } else {
    hazardEl.classList.add("hidden");
  }

  $("resultCard").classList.remove("hidden");
  $("resultCard").scrollIntoView({ behavior: "smooth", block: "start" });
}

function logScan(result, isDemo, source) {
  const entries = loadLog();
  entries.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    timestamp: Date.now(),
    item: result.item || "Unknown item",
    category: CATEGORIES.includes(result.category) ? result.category : "Other",
    recyclable: String(result.recyclable || "").toLowerCase(),
    co2: typeof result.co2_saved_grams === "number" ? result.co2_saved_grams : 0,
    demo: !!isDemo,
    source: source || (isDemo ? "demo" : "ai"),
  });
  saveLog(entries);
}

/* ------------------------------------------------------------------ */
/* Gemini live analysis                                                */
/* ------------------------------------------------------------------ */
const GEMINI_PROMPT = [
  "You are a waste-sorting expert. Identify the single main waste item in this photo.",
  "Return ONLY strict JSON (no markdown, no extra text) with exactly these fields:",
  '{ "item": string, "category": one of Plastic/Paper/Cardboard/Metal/Glass/Organic/E-waste/Hazardous/Textile/Other,',
  '"recyclable": one of yes/no/conditional, "bin": string (bin color or label, e.g. "Yellow / plastic recycling bin"),',
  '"confidence": number 0-1, "disposal_steps": array of 3-5 short strings,',
  '"reuse_idea": string (one creative reuse idea), "co2_saved_grams": number (estimated grams of CO2 saved by recycling vs landfill),',
  '"hazard_warning": string or null (only if the item is hazardous, e.g. battery, chemical, sharp) }',
  "If the photo does not clearly show a waste item, still give your best guess and set confidence below 0.5.",
].join(" ");

function parseGeminiJson(text) {
  let cleaned = String(text || "").trim();
  // Strip markdown code fences if the model added them anyway.
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    // Fallback: grab the first {...} block.
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw e;
  }
}

$("analyzeBtn").addEventListener("click", async () => {
  const key = getApiKey();
  if (!key) {
    showStatus("No API key set. Add your free Gemini key in Settings, or try a demo item below.", true);
    return;
  }
  if (!currentImageBase64) {
    showStatus("Photo is still being prepared. Please wait a second and try again.", true);
    return;
  }
  const btn = $("analyzeBtn");
  btn.disabled = true;
  showStatus("Analyzing your photo with Gemini…");
  try {
    const res = await fetch(GEMINI_ENDPOINT + "?key=" + encodeURIComponent(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: GEMINI_PROMPT },
            { inline_data: { mime_type: currentImageMime, data: currentImageBase64 } },
          ],
        }],
        generationConfig: { temperature: 0.2, response_mime_type: "application/json" },
      }),
    });
    if (!res.ok) {
      let detail = "HTTP " + res.status;
      try {
        const errBody = await res.json();
        if (errBody && errBody.error && errBody.error.message) detail = errBody.error.message;
      } catch (e) { /* keep generic detail */ }
      throw new Error(detail);
    }
    const data = await res.json();
    const text = data && data.candidates && data.candidates[0] &&
      data.candidates[0].content && data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
    if (!text) throw new Error("Gemini returned an empty response.");
    const result = parseGeminiJson(text);
    hideStatus();
    renderResult(result, false);
    logScan(result, false, "ai");
  } catch (err) {
    let msg = "Analysis failed: " + (err && err.message ? err.message : "unknown error");
    if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
      msg += " — check your connection and that the key is valid.";
    }
    showStatus(msg, true);
  } finally {
    btn.disabled = false;
  }
});

/* ------------------------------------------------------------------ */
/* Demo samples                                                        */
/* ------------------------------------------------------------------ */
function buildSamples() {
  const grid = $("sampleGrid");
  SAMPLES.forEach((sample) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sample-btn";
    btn.innerHTML = sample.svg + "<span>" + escapeHtml(sample.name) + "</span>";
    btn.addEventListener("click", () => {
      renderResult(sample.result, true);
      logScan(sample.result, true, "demo");
      hideStatus();
    });
    grid.appendChild(btn);
  });
}

/* ------------------------------------------------------------------ */
/* Waste log + stats                                                   */
/* ------------------------------------------------------------------ */
function formatDate(ts) {
  return new Date(ts).toLocaleString(undefined, {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function renderLog() {
  const entries = loadLog();
  const total = entries.length;
  const diverted = entries.filter((e) => e.recyclable === "yes" || e.recyclable === "conditional").length;
  const co2 = entries.reduce((sum, e) => sum + (e.co2 || 0), 0);
  const demos = entries.filter((e) => e.demo).length;

  $("statTotal").textContent = total;
  $("statDiverted").textContent = total ? Math.round((diverted / total) * 100) + "%" : "0%";
  $("statCo2").textContent = co2 >= 1000 ? (co2 / 1000).toFixed(1) + " kg" : co2 + " g";
  $("statDemo").textContent = demos;

  // Category breakdown (div bar chart).
  const counts = {};
  entries.forEach((e) => { counts[e.category] = (counts[e.category] || 0) + 1; });
  const chart = $("categoryChart");
  chart.innerHTML = "";
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = sorted.length ? sorted[0][1] : 0;
  $("chartEmpty").classList.toggle("hidden", sorted.length > 0);
  sorted.forEach(([cat, count]) => {
    const row = document.createElement("div");
    row.className = "chart-row";
    const pct = max ? Math.round((count / max) * 100) : 0;
    row.innerHTML =
      '<span class="chart-label">' + escapeHtml(cat) + "</span>" +
      '<span class="chart-track"><span class="chart-fill" style="display:block;width:' + pct + '%"></span></span>' +
      '<span class="chart-count">' + count + "</span>";
    row.setAttribute("aria-label", cat + ": " + count + " item" + (count === 1 ? "" : "s"));
    chart.appendChild(row);
  });

  // History list.
  const list = $("logList");
  list.innerHTML = "";
  $("logEmpty").classList.toggle("hidden", entries.length > 0);
  entries.forEach((entry) => {
    const li = document.createElement("li");
    li.className = "log-item";
    li.innerHTML =
      '<div class="log-main">' +
        '<div class="log-name">' + escapeHtml(entry.item) + "</div>" +
        '<div class="log-meta">' + escapeHtml(entry.category) + " · " +
          escapeHtml(entry.recyclable === "yes" ? "Recyclable" : entry.recyclable === "conditional" ? "Conditionally recyclable" : entry.recyclable === "no" ? "Not recyclable" : "Unknown") +
          (entry.demo ? " · Demo" : "") + " · " + escapeHtml(formatDate(entry.timestamp)) + "</div>" +
      "</div>" +
      '<span class="log-co2">~' + (entry.co2 || 0) + " g CO&#8322;</span>";
    const del = document.createElement("button");
    del.type = "button";
    del.className = "log-delete";
    del.textContent = "Delete";
    del.setAttribute("aria-label", "Delete log entry: " + entry.item);
    del.addEventListener("click", () => {
      saveLog(loadLog().filter((e) => e.id !== entry.id));
      renderLog();
    });
    li.appendChild(del);
    list.appendChild(li);
  });
}

$("clearLogBtn").addEventListener("click", () => {
  if (loadLog().length === 0) return;
  if (window.confirm("Clear your entire waste log? This cannot be undone.")) {
    saveLog([]);
    renderLog();
  }
});

/* ------------------------------------------------------------------ */
/* Drop-off directory                                                  */
/* ------------------------------------------------------------------ */
function mapsUrl(name) {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(name + " Jakarta");
}

function renderDropoffs() {
  const filter = $("materialFilter").value;
  const list = $("dropoffList");
  list.innerHTML = "";
  let shown = 0;
  DROPOFFS.forEach((place) => {
    const accepted = MATERIAL_FILTER_MAP[filter] || [filter];
    if (filter !== "all" && !place.materials.some((m) => accepted.includes(m))) return;
    shown += 1;
    const card = document.createElement("article");
    card.className = "dropoff-card";
    const tags = place.materials.map((m) => "<li>" + escapeHtml(m) + "</li>").join("");
    card.innerHTML =
      "<h3>" + escapeHtml(place.name) + "</h3>" +
      '<p class="area">' + escapeHtml(place.area) + "</p>" +
      '<ul class="tag-list">' + tags + "</ul>" +
      '<p class="note">' + escapeHtml(place.note) + "</p>" +
      '<a href="' + mapsUrl(place.name) + '" target="_blank" rel="noopener">Find on Google Maps</a>';
    list.appendChild(card);
  });
  $("dropoffEmpty").classList.toggle("hidden", shown > 0);
}

$("materialFilter").addEventListener("change", renderDropoffs);

/* ------------------------------------------------------------------ */
/* Settings — API key                                                  */
/* ------------------------------------------------------------------ */
function refreshKeyStatus() {
  const key = getApiKey();
  const status = $("apiKeyStatus");
  if (key) {
    status.textContent = "API key saved (starts with " + key.slice(0, 6) + "…). Live AI analysis is enabled.";
    status.classList.add("ok");
  } else {
    status.textContent = "No API key saved. Demo mode is active.";
    status.classList.remove("ok");
  }
}

$("apiKeyForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const value = $("apiKeyInput").value.trim();
  if (!value) {
    $("apiKeyStatus").textContent = "Paste your Gemini API key first.";
    $("apiKeyStatus").classList.remove("ok");
    return;
  }
  try { localStorage.setItem(KEY_STORAGE, value); } catch (err) { /* ignore */ }
  $("apiKeyInput").value = "";
  refreshKeyStatus();
});

$("removeKeyBtn").addEventListener("click", () => {
  try { localStorage.removeItem(KEY_STORAGE); } catch (err) { /* ignore */ }
  $("apiKeyInput").value = "";
  refreshKeyStatus();
});

$("toggleKeyBtn").addEventListener("click", () => {
  const input = $("apiKeyInput");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  $("toggleKeyBtn").textContent = show ? "Hide key" : "Show key";
});

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */
buildSamples();
renderDropoffs();
refreshKeyStatus();

/* Deep links for the demo video (?view=scan|log|dropoff|settings&sample=<id>).
 * Lets a plain URL open a specific view or a demo result without clicking. */
(function () {
  const params = new URLSearchParams(window.location.search);
  const sampleId = params.get("sample");
  if (sampleId) {
    const sample = SAMPLES.find((s) => s.id === sampleId);
    if (sample) {
      renderResult(sample.result, true);
      logScan(sample.result, true, "demo");
      hideStatus();
    }
  }
  const view = params.get("view");
  if (view) {
    const btn = document.querySelector('.nav-btn[data-view="' + view + '"]');
    if (btn) btn.click();
  }
})();
