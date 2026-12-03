"use strict";
/* PilahAI eval harness — measures the live Gemini classifier against
 * photos whose ground truth is encoded in the filename:
 *   <category>__<item>-<nn>.jpg
 * category ∈ organik | anorganik | b3 | residu
 * e.g. anorganik__pet-aqua-bottle-01.jpg, b3__aa-battery-01.jpg
 *
 * Calls are spaced 4 seconds apart (free-tier rate limit).
 * Results are measured live in this run — never written by hand.
 * Requires a Gemini API key saved in the app's Settings (same browser,
 * same localStorage key).
 *
 * Wrapped in an IIFE: app.js is loaded on the same page and already
 * declares top-level names like KEY_STORAGE and CATS. */

(function () {

const KEY_STORAGE = "pilahai_gemini_key";
const CATS = ["ORGANIK", "ANORGANIK", "B3", "RESIDU"];
const FILE_CAT = { organik: "ORGANIK", anorganik: "ANORGANIK", b3: "B3", residu: "RESIDU" };
const DELAY_MS = 4000;

let stopRequested = false;
let lastReport = "";

const $ = (id) => document.getElementById(id);

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function parseFilename(name) {
  const base = String(name || "").split("/").pop();
  const m = base.match(/^([a-z]+)__[^.]+\.(?:jpe?g|png|webp)$/i);
  if (!m) return null;
  const cat = FILE_CAT[m[1].toLowerCase()];
  return cat || null;
}

function predictLabel(result) {
  if (!result) return null;
  if (Array.isArray(result.parts) && result.parts.length) {
    return result.parts.map((p) => p.category).join("+");
  }
  return result.category || null;
}

function isCorrect(expected, result) {
  if (!result) return false;
  if (Array.isArray(result.parts) && result.parts.length) {
    return result.parts.some((p) => p.category === expected);
  }
  return result.category === expected;
}

function isUnresolved(result) {
  return !!(result && result.followUp && result.followUp.question);
}

function confusionTable(rows) {
  const matrix = {};
  CATS.forEach((e) => { matrix[e] = {}; CATS.forEach((p) => { matrix[e][p] = 0; }); });
  const unresolved = {};
  rows.forEach((r) => {
    if (r.unresolved) { unresolved[r.expected] = (unresolved[r.expected] || 0) + 1; return; }
    const preds = (r.predicted || "").split("+");
    preds.forEach((p) => { if (matrix[r.expected] && matrix[r.expected][p] != null) matrix[r.expected][p] += 1; });
  });
  let html = '<table class="eval-table"><thead><tr><th>Expected \\ Predicted</th>' +
    CATS.map((c) => "<th>" + c + "</th>").join("") + "<th>Unresolved</th></tr></thead><tbody>";
  CATS.forEach((e) => {
    html += "<tr><td>" + e + "</td>" +
      CATS.map((p) => "<td>" + matrix[e][p] + "</td>").join("") +
      "<td>" + (unresolved[e] || 0) + "</td></tr>";
  });
  return html + "</tbody></table>";
}

function buildMarkdownReport(rows, summary) {
  const date = new Date().toISOString().slice(0, 10);
  const lines = [];
  lines.push("# PilahAI — Eval Results");
  lines.push("");
  lines.push("## Run — " + date);
  lines.push("");
  lines.push("- Model: " + summary.models.join(", "));
  lines.push("- Photos: " + summary.total + " (" + summary.skipped + " skipped — bad filename)");
  lines.push("- Correct: " + summary.correct + " / " + summary.total + " = " + summary.accuracy + "%");
  lines.push("- Unresolved (follow-up not answerable by the harness): " + summary.unresolved);
  lines.push("- Delay between calls: 4 s");
  lines.push("");
  lines.push("### Confusion matrix (rows = expected, columns = predicted)");
  lines.push("");
  lines.push("| Expected \\ Predicted | ORGANIK | ANORGANIK | B3 | RESIDU | Unresolved |");
  lines.push("|---|---:|---:|---:|---:|---:|");
  CATS.forEach((e) => {
    const counts = summary.matrix[e];
    lines.push("| " + e + " | " + counts.ORGANIK + " | " + counts.ANORGANIK + " | " + counts.B3 + " | " + counts.RESIDU + " | " + (summary.unresolvedByCat[e] || 0) + " |");
  });
  lines.push("");
  if (summary.misses.length) {
    lines.push("### Misses");
    lines.push("");
    summary.misses.forEach((m) => {
      lines.push("- `" + m.file + "` — expected " + m.expected + ", got " + (m.predicted || "—") + (m.unresolved ? " (unresolved follow-up)" : ""));
    });
    lines.push("");
  } else {
    lines.push("### Misses");
    lines.push("");
    lines.push("- None.");
    lines.push("");
  }
  lines.push("### All rows");
  lines.push("");
  rows.forEach((r) => {
    lines.push("- `" + r.file + "` — expected " + r.expected + ", predicted " + (r.predicted || "—") +
      ", " + (r.correct ? "correct" : r.unresolved ? "unresolved" : "WRONG") +
      " (" + r.model + ", " + r.ms + " ms)");
  });
  lines.push("");
  return lines.join("\n");
}

async function runEval() {
  const files = Array.from($("evalFiles").files || []);
  const key = (() => { try { return localStorage.getItem(KEY_STORAGE) || ""; } catch (e) { return ""; } })();
  if (!key) {
    $("evalStatus").textContent = "No Gemini API key saved. Open the app, go to Settings, save a free key, then come back here.";
    return;
  }
  if (!files.length) {
    $("evalStatus").textContent = "Choose at least one photo first.";
    return;
  }
  if (!window.PilahAI) {
    $("evalStatus").textContent = "app.js failed to load — cannot run the eval.";
    return;
  }

  stopRequested = false;
  $("runEvalBtn").disabled = true;
  $("stopEvalBtn").disabled = false;
  $("copyMdBtn").disabled = true;
  $("downloadMdBtn").disabled = true;
  $("evalResults").classList.add("hidden");

  const rows = [];
  let skipped = 0;
  for (let i = 0; i < files.length; i++) {
    if (stopRequested) break;
    const file = files[i];
    $("evalProgress").textContent = "Photo " + (i + 1) + " / " + files.length + ": " + file.name;
    const expected = parseFilename(file.name);
    if (!expected) {
      skipped += 1;
      rows.push({ file: file.name, expected: "—", predicted: null, correct: false, skipped: true, model: "—", ms: 0 });
      continue;
    }
    if (i > 0) await sleep(DELAY_MS);
    if (stopRequested) break;
    const started = performance.now();
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("read failed"));
        reader.readAsDataURL(file);
      });
      const down = await window.PilahAI.downscaleDataUrl(dataUrl, 1024, 0.8);
      const { result, model } = await window.PilahAI.classifyImage(down.base64, down.mime, key, window.PilahAI.getLang());
      const ms = Math.round(performance.now() - started);
      const unresolved = isUnresolved(result);
      rows.push({
        file: file.name,
        expected,
        predicted: predictLabel(result),
        correct: isCorrect(expected, result),
        unresolved,
        model,
        ms,
      });
    } catch (err) {
      const ms = Math.round(performance.now() - started);
      rows.push({
        file: file.name,
        expected,
        predicted: null,
        correct: false,
        unresolved: false,
        error: (err && err.kind) || String(err && err.message || err),
        model: "—",
        ms,
      });
    }
  }

  const scored = rows.filter((r) => !r.skipped);
  const correct = scored.filter((r) => r.correct).length;
  const unresolved = scored.filter((r) => r.unresolved).length;
  const models = [...new Set(scored.map((r) => r.model).filter((m) => m && m !== "—"))];
  const matrix = {};
  CATS.forEach((e) => { matrix[e] = { ORGANIK: 0, ANORGANIK: 0, B3: 0, RESIDU: 0 }; });
  const unresolvedByCat = {};
  scored.forEach((r) => {
    if (r.unresolved) { unresolvedByCat[r.expected] = (unresolvedByCat[r.expected] || 0) + 1; return; }
    (r.predicted || "").split("+").forEach((p) => {
      if (matrix[r.expected] && matrix[r.expected][p] != null) matrix[r.expected][p] += 1;
    });
  });
  const summary = {
    total: scored.length,
    skipped,
    correct,
    unresolved,
    accuracy: scored.length ? (100 * correct / scored.length).toFixed(1) : "0.0",
    models: models.length ? models : ["—"],
    matrix,
    unresolvedByCat,
    misses: scored.filter((r) => !r.correct),
  };

  $("evalSummary").textContent =
    "Accuracy " + summary.accuracy + "% — " + correct + " correct out of " + scored.length +
    " photos (" + unresolved + " unresolved follow-ups, " + skipped + " skipped). Model: " + summary.models.join(", ") + ".";
  $("confusionWrap").innerHTML = confusionTable(scored);
  const missList = $("missList");
  missList.innerHTML = "";
  if (summary.misses.length === 0) {
    const li = document.createElement("li");
    li.className = "log-item";
    li.textContent = "No misses.";
    missList.appendChild(li);
  } else {
    summary.misses.forEach((m) => {
      const li = document.createElement("li");
      li.className = "log-item";
      li.innerHTML = '<div class="log-main"><div class="log-name">' + escapeHtml(m.file) + "</div>" +
        '<div class="log-meta">expected ' + escapeHtml(m.expected) + " · got " + escapeHtml(m.predicted || m.error || "—") +
        (m.unresolved ? " · unresolved follow-up" : "") + "</div></div>";
      missList.appendChild(li);
    });
  }
  const rowsWrap = $("rowsWrap");
  let table = '<table class="eval-table"><thead><tr><th>File</th><th>Expected</th><th>Predicted</th><th>Result</th><th>Model</th><th>ms</th></tr></thead><tbody>';
  rows.forEach((r) => {
    table += "<tr><td>" + escapeHtml(r.file) + "</td><td>" + escapeHtml(r.expected) + "</td><td>" +
      escapeHtml(r.predicted || r.error || "—") + "</td><td>" +
      (r.skipped ? "skipped" : r.correct ? "✓" : r.unresolved ? "unresolved" : "✗") + "</td><td>" +
      escapeHtml(r.model) + "</td><td>" + r.ms + "</td></tr>";
  });
  rowsWrap.innerHTML = table + "</tbody></table>";

  lastReport = buildMarkdownReport(rows, summary);
  $("evalResults").classList.remove("hidden");
  $("evalProgress").textContent = stopRequested ? "Stopped early." : "Done.";
  $("evalStatus").textContent = stopRequested
    ? "Stopped early — the report below covers only the photos evaluated so far."
    : "Eval complete. Copy the Markdown report into eval/RESULTS.md.";
  $("runEvalBtn").disabled = false;
  $("stopEvalBtn").disabled = true;
  $("copyMdBtn").disabled = false;
  $("downloadMdBtn").disabled = false;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

$("runEvalBtn").addEventListener("click", runEval);
$("stopEvalBtn").addEventListener("click", () => { stopRequested = true; });
$("copyMdBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(lastReport);
    $("evalStatus").textContent = "Markdown report copied — paste it into eval/RESULTS.md.";
  } catch (e) {
    $("evalStatus").textContent = "Copy failed — use Download Markdown instead.";
  }
});
$("downloadMdBtn").addEventListener("click", () => {
  const blob = new Blob([lastReport], { type: "text/markdown" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "pilahai-eval-" + new Date().toISOString().slice(0, 10) + ".md";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});

})();
