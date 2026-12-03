"use strict";

/* PilahAI — AI Waste Sorting Assistant
 * Vanilla JS. No frameworks, no build step.
 *
 * Jakarta's four mandatory categories (Ingub DKI Jakarta No. 5/2026,
 * effective 10 May 2026): ORGANIK | ANORGANIK | B3 | RESIDU.
 * Since 1 Aug 2026 TPST Bantargebang accepts residual waste only.
 *
 * Live analysis calls Google Gemini with the user's own API key stored in
 * localStorage. Default model: gemini-3.5-flash-lite (free tier ~500
 * requests/day); fallback gemini-3.8-flash (~20/day).
 * The key is never hardcoded and is sent only to Google's Generative
 * Language API.
 *
 * CO2 numbers are NOT returned by the model. The model returns a material
 * type; the app computes the saving from US EPA WARM v16 net lifecycle
 * factors (EPA-530-R-23-018, Dec 2023, Exhibit 1-1) times a typical item
 * weight. If no WARM factor exists for a material, the app shows "—".
 */

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
const KEY_STORAGE = "pilahai_gemini_key";
const LOG_STORAGE = "pilahai_waste_log_v2";
const LANG_STORAGE = "pilahai_lang";
const INGUB_SOURCE_URL =
  "https://m.beritajakarta.id/paras-kota/view/28/memilah-sampah-demi-masa-depan-ibu-kota";

const CATS = ["ORGANIK", "ANORGANIK", "B3", "RESIDU"];
const CAT_CLASS = {
  ORGANIK: "organic",
  ANORGANIK: "anorganik",
  B3: "hazard",
  RESIDU: "residu",
};
const CAT_BIN = {
  ORGANIK: { en: "Organik — green container / compost", id: "Organik — wadah hijau / kompos" },
  ANORGANIK: { en: "Anorganik — bank sampah / recycling", id: "Anorganik — bank sampah / daur ulang" },
  B3: { en: "B3 — special facility, never in a household bin", id: "B3 — fasilitas khusus, jangan ke wadah rumah tangga" },
  RESIDU: { en: "Residu — residual bin", id: "Residu — wadah residu" },
};
const MATERIAL_TYPES = [
  "PET", "HDPE", "PP", "PS", "LDPE", "Mixed Plastics",
  "Aluminum", "Steel", "Glass",
  "Corrugated Cardboard", "Mixed Paper", "Newspaper", "Office Paper",
  "Food Waste", "Yard Trimmings",
  "Mixed Electronics", "Battery", "Textile", "Other",
];

/* US EPA WARM v16 net lifecycle emission factors, MTCO2e per short ton
 * (EPA-530-R-23-018, Dec 2023, Exhibit 1-1). Negative = net reduction.
 * Saving per kg diverted from landfill = (landfill - diversion) * 1.1023.
 * "Battery" and "Textile" have no WARM factor: the app shows "—". */
const WARM = {
  "PET": { recycle: -1.04, landfill: 0.02 },
  "HDPE": { recycle: -0.76, landfill: 0.02 },
  "PP": { recycle: -0.79, landfill: 0.02 },
  "LDPE": { recycle: null, landfill: 0.02 },
  "PS": { recycle: null, landfill: 0.02 },
  "Mixed Plastics": { recycle: -0.93, landfill: 0.02 },
  "Aluminum": { recycle: -9.13, landfill: 0.02 },
  "Steel": { recycle: -1.83, landfill: 0.02 },
  "Glass": { recycle: -0.28, landfill: 0.02 },
  "Corrugated Cardboard": { recycle: -3.14, landfill: 0.18 },
  "Mixed Paper": { recycle: -3.55, landfill: 0.07 },
  "Newspaper": { recycle: -2.71, landfill: -0.85 },
  "Office Paper": { recycle: -2.86, landfill: 1.13 },
  "Food Waste": { compost: -0.15, landfill: 0.50 },
  "Yard Trimmings": { compost: -0.11, landfill: -0.20 },
  "Mixed Electronics": { recycle: -0.90, landfill: 0.02 },
  "Battery": { recycle: null, landfill: null },
  "Textile": { recycle: null, landfill: null },
  "Other": { recycle: null, landfill: null },
};
/* Typical weight of one common item of that material, grams. Rough
 * estimates (±50%) used ONLY for the CO2 estimate — see README. */
const TYPICAL_G = {
  "PET": 30, "HDPE": 40, "PP": 10, "PS": 15, "LDPE": 10,
  "Mixed Plastics": 30, "Aluminum": 15, "Steel": 25, "Glass": 250,
  "Corrugated Cardboard": 200, "Mixed Paper": 15, "Newspaper": 100,
  "Office Paper": 5, "Food Waste": 120, "Yard Trimmings": 200,
  "Mixed Electronics": 150, "Battery": 40, "Textile": 200, "Other": null,
};
const KG_PER_SHORT_TON = 1000 / 907.185; // MTCO2e/short ton -> kg CO2e/kg

/* ------------------------------------------------------------------ */
/* i18n                                                                */
/* ------------------------------------------------------------------ */
const I18N = {
  en: {
    "nav.scan": "Scan", "nav.log": "My Log", "nav.dropoff": "Where to Recycle", "nav.settings": "Settings",
    "tagline": "AI Waste Sorting Assistant",
    "banner": "Since 1 Aug 2026, Bantargebang accepts residual waste only. Ingub DKI Jakarta No. 5/2026 requires every Jakarta household to sort four ways — organik, anorganik, B3, residu.",
    "banner.source": "Source: Berita Jakarta",
    "hero.title": "What is this waste?",
    "hero.sub": "Snap a photo and PilahAI tells you which of Jakarta's four bins it goes in — including when the answer is two.",
    "tricky.title": "Try a tricky item",
    "tricky.sub": "One photo, two bins? These samples need a follow-up question or a split answer.",
    "upload.title": "Upload a photo of a waste item",
    "upload.hint": "JPG, PNG or WebP. On mobile you can use the camera.",
    "upload.choose": "Choose photo",
    "upload.or": "or drag & drop an image here",
    "analyze": "Analyze this item",
    "remove.photo": "Remove photo",
    "demo.title": "No API key? Try a demo item",
    "demo.sub": "Tap a sample to see exactly what a real scan returns. No AI call is made.",
    "demo.illustration": "Illustration · pre-written answer",
    "demo.recorded": "Recorded Gemini answer",
    "how.title": "How it works",
    "how.1t": "Photograph it",
    "how.1p": "Take a clear photo of one waste item against a plain background.",
    "how.2t": "AI identifies it",
    "how.2p": "Gemini classifies the material and the Jakarta bin — and asks one question when the answer depends on something the photo cannot show.",
    "how.3t": "Sort & track it",
    "how.3p": "Tap “Sorted it ✓” when it is in the right bin. Only confirmed sorts count toward your stats.",
    "result.eyebrow.ai": "AI result",
    "result.eyebrow.demo": "Demo result",
    "result.category": "Jakarta category",
    "result.bin": "Goes in the",
    "result.certainty": "Certainty",
    "result.co2": "CO₂ saved",
    "result.co2.note": "estimate, US EPA WARM v16 factors",
    "result.steps": "How to dispose of it",
    "result.parts": "Split answer — one item, two bins",
    "result.followup": "One question first",
    "result.reuse": "Reuse idea",
    "result.sorted": "Sorted it ✓",
    "result.sorted.done": "Sorted ✓",
    "result.another": "Scan another item",
    "result.download": "Download sample",
    "result.download.hint": "Saved as a recorded sample: photo + exact model answer + model + date.",
    "result.modelby": "Analysed by {model}",
    "result.retake": "The photo is unclear. Please retake it closer and brighter.",
    "log.title": "My Waste Log",
    "log.sub": "Every scan is stored only in your browser (localStorage). Nothing leaves your device.",
    "log.clear": "Clear log",
    "log.stat.scanned": "Items scanned",
    "log.stat.kept": "Kept out of Bantargebang",
    "log.stat.co2": "Estimated CO₂ saved",
    "log.stat.demo": "Demo scans",
    "log.stat.note": "Only items you marked “Sorted it ✓” count toward the middle stats.",
    "log.breakdown": "Breakdown by category",
    "log.history": "History",
    "log.empty": "Your log is empty.",
    "log.chart.empty": "No scans yet — scan an item or try a demo to see your breakdown here.",
    "log.status.scanned": "Scanned",
    "log.status.sorted": "Sorted ✓",
    "log.delete": "Delete",
    "log.sorted.first": "Tap “Sorted it ✓” on a result to count it here.",
    "drop.title": "Where to Recycle — Jakarta",
    "drop.sub": "Verified drop-off points. Verify opening hours and accepted materials before visiting.",
    "drop.filter": "Filter by material accepted",
    "drop.all": "All materials",
    "drop.empty": "No drop-off point in this list accepts that material yet.",
    "drop.textile.note": "Textile: no drop-off point in this list is verified yet. Clean clothes can go to charity donation bins — verify before visiting.",
    "drop.bag.title": "Drop-off bag",
    "drop.bag.empty": "Nothing to drop off yet. B3, e-waste and textile items you sort collect here.",
    "drop.bag.mark": "Mark dropped off",
    "drop.bag.markall": "Mark all dropped off",
    "drop.bag.show": "Show drop-off",
    "drop.nearest": "Nearest first",
    "drop.loc.unavailable": "Location unavailable — showing all points.",
    "drop.verified": "Verified {date} · Source: Google Maps listing",
    "drop.call.confirm": "Call to confirm e-waste acceptance before visiting.",
    "drop.distance": "{km} km away",
    "settings.title": "Settings",
    "settings.key.title": "Google Gemini API key",
    "settings.key.body": "Live AI analysis uses Google Gemini ({models}) with your own free API key. The key is stored only in this browser's localStorage and is sent only to Google's Generative Language API. It is never sent anywhere else and never leaves your device except for that call.",
    "settings.key.label": "Gemini API key",
    "settings.key.save": "Save key",
    "settings.key.remove": "Remove key",
    "settings.key.show": "Show key",
    "settings.key.hide": "Hide key",
    "settings.key.saved": "API key saved (starts with {prefix}…). Live AI analysis is enabled.",
    "settings.key.none": "No API key saved. Demo mode is active.",
    "settings.key.how": "How to get a free key",
    "settings.key.warn": "Heads-up: this site shares browser storage with every other page under hunterciki-droid.github.io, so a key saved here is visible to those pages too. In Google Cloud Console, restrict your key to this site (API restrictions + HTTP referrer) and never share it.",
    "settings.data.title": "Your data",
    "settings.data.body": "Scans are saved in localStorage on this device only. Clearing the log in the My Log view removes them. Removing the API key above deletes it from this browser.",
    "footer.built": "PilahAI — built for the Arbiter Hacks V1 theme track “Rethinking Waste”.",
    "footer.note": "Sorting guidance is an AI estimate. Hazardous and electronic waste should always be handled through official collection channels. Drop-off listings are verified against Google Maps listings — verify before visiting.",
    "sheet.title": "No API key yet",
    "sheet.body": "Live analysis needs a free Gemini key (about 2 minutes to create). Or try a recorded sample — no key needed.",
    "sheet.getkey": "Get a free key",
    "sheet.samples": "Try recorded samples",
    "sheet.close": "Close",
    "status.analyzing": "Analyzing your photo with Gemini…",
    "status.noimage": "Photo is still being prepared. Please wait a second and try again.",
    "status.notimage": "Please choose an image file (JPG, PNG or WebP).",
    "status.readfail": "Could not read that file. Please try another image.",
    "status.nokey": "No API key set. Add your free Gemini key in Settings, or try a demo item below.",
    "err.quota": "Daily quota reached for this key (HTTP 429). Try again tomorrow, or use another key. Free tier: about 500 requests/day on gemini-3.5-flash-lite, about 20/day on gemini-3.8-flash.",
    "err.key": "The API key was rejected (HTTP {status}). Check the key in Settings — it must be a Gemini API key from Google AI Studio.",
    "err.nomodel": "Gemini could not answer with any of the configured models. Try again later.",
    "err.network": "Analysis failed: network error — check your connection and that the key is valid.",
    "err.empty": "Gemini returned an empty response.",
    "err.generic": "Analysis failed: {msg}",
    "certainty.high": "High", "certainty.medium": "Medium", "certainty.low": "Low",
    "cat.ORGANIK": "Organik", "cat.ANORGANIK": "Anorganik", "cat.B3": "B3", "cat.RESIDU": "Residu",
    "split.badge": "Split · {n} parts",
    "confirm.clearlog": "Clear your entire waste log? This cannot be undone.",
  },
  id: {
    "nav.scan": "Pindai", "nav.log": "Log Saya", "nav.dropoff": "Tempat Daur Ulang", "nav.settings": "Pengaturan",
    "tagline": "Asisten Pilah Sampah AI",
    "banner": "Sejak 1 Agu 2026, Bantargebang hanya menerima sampah residu. Ingub DKI Jakarta No. 5/2026 mewajibkan setiap rumah tangga di Jakarta memilah empat cara — organik, anorganik, B3, residu.",
    "banner.source": "Sumber: Berita Jakarta",
    "hero.title": "Sampah apa ini?",
    "hero.sub": "Foto sampahmu dan PilahAI akan memberi tahu masuk wadah Jakarta yang mana — termasuk kalau jawabannya dua.",
    "tricky.title": "Coba item yang tricky",
    "tricky.sub": "Satu foto, dua wadah? Sample ini butuh pertanyaan lanjutan atau jawaban split.",
    "upload.title": "Unggah foto sampah",
    "upload.hint": "JPG, PNG, atau WebP. Di HP kamu bisa memakai kamera.",
    "upload.choose": "Pilih foto",
    "upload.or": "atau seret & letakkan gambar di sini",
    "analyze": "Analisis item ini",
    "remove.photo": "Hapus foto",
    "demo.title": "Belum ada API key? Coba item demo",
    "demo.sub": "Ketuk sample untuk melihat persis hasil pindaian asli. Tidak ada panggilan AI.",
    "demo.illustration": "Ilustrasi · jawaban pra-tulis",
    "demo.recorded": "Jawaban Gemini terekam",
    "how.title": "Cara kerja",
    "how.1t": "Foto dulu",
    "how.1p": "Ambil foto yang jelas dari satu item sampah dengan latar polos.",
    "how.2t": "AI mengenalinya",
    "how.2p": "Gemini mengklasifikasi bahan dan wadah Jakarta — dan bertanya satu hal kalau jawabannya tergantung sesuatu yang tak terlihat di foto.",
    "how.3t": "Pilah & lacak",
    "how.3p": "Ketuk “Sudah dipilah ✓” saat sudah masuk wadah yang benar. Hanya sortiran terkonfirmasi yang dihitung di statistik.",
    "result.eyebrow.ai": "Hasil AI",
    "result.eyebrow.demo": "Hasil demo",
    "result.category": "Kategori Jakarta",
    "result.bin": "Masuk ke",
    "result.certainty": "Kepastian",
    "result.co2": "CO₂ dihemat",
    "result.co2.note": "estimasi, faktor US EPA WARM v16",
    "result.steps": "Cara membuangnya",
    "result.parts": "Jawaban split — satu item, dua wadah",
    "result.followup": "Satu pertanyaan dulu",
    "result.reuse": "Ide pakai ulang",
    "result.sorted": "Sudah dipilah ✓",
    "result.sorted.done": "Sudah dipilah ✓",
    "result.another": "Pindai item lain",
    "result.download": "Unduh sample",
    "result.download.hint": "Tersimpan sebagai sample terekam: foto + jawaban model persis + model + tanggal.",
    "result.modelby": "Dianalisis oleh {model}",
    "result.retake": "Fotonya kurang jelas. Foto ulang lebih dekat dan lebih terang.",
    "log.title": "Log Sampah Saya",
    "log.sub": "Setiap pindaian tersimpan hanya di browser kamu (localStorage). Tidak ada yang keluar dari perangkat.",
    "log.clear": "Hapus log",
    "log.stat.scanned": "Item dipindai",
    "log.stat.kept": "Tidak ke Bantargebang",
    "log.stat.co2": "Estimasi CO₂ dihemat",
    "log.stat.demo": "Pindaian demo",
    "log.stat.note": "Hanya item yang kamu tandai “Sudah dipilah ✓” yang dihitung di statistik tengah.",
    "log.breakdown": "Rincian per kategori",
    "log.history": "Riwayat",
    "log.empty": "Log kamu masih kosong.",
    "log.chart.empty": "Belum ada pindaian — pindai item atau coba demo untuk melihat rincian di sini.",
    "log.status.scanned": "Dipindai",
    "log.status.sorted": "Sudah dipilah ✓",
    "log.delete": "Hapus",
    "log.sorted.first": "Ketuk “Sudah dipilah ✓” pada hasil untuk menghitungnya di sini.",
    "drop.title": "Tempat Daur Ulang — Jakarta",
    "drop.sub": "Titik drop-off terverifikasi. Periksa jam buka dan bahan yang diterima sebelum berkunjung.",
    "drop.filter": "Filter berdasarkan bahan yang diterima",
    "drop.all": "Semua bahan",
    "drop.empty": "Belum ada titik drop-off di daftar ini yang menerima bahan itu.",
    "drop.textile.note": "Tekstil: belum ada titik drop-off di daftar ini yang terverifikasi. Pakaian bersih yang layak pakai bisa ke kotak donasi amal — periksa dulu sebelum berkunjung.",
    "drop.bag.title": "Tas drop-off",
    "drop.bag.empty": "Belum ada yang perlu diantar. Item B3, e-waste, dan tekstil yang kamu pilah terkumpul di sini.",
    "drop.bag.mark": "Tandai sudah diantar",
    "drop.bag.markall": "Tandai semua sudah diantar",
    "drop.bag.show": "Lihat drop-off",
    "drop.nearest": "Terdekat dulu",
    "drop.loc.unavailable": "Lokasi tidak tersedia — menampilkan semua titik.",
    "drop.verified": "Terverifikasi {date} · Sumber: listing Google Maps",
    "drop.call.confirm": "Telepon dulu untuk memastikan penerimaan e-waste sebelum berkunjung.",
    "drop.distance": "{km} km dari sini",
    "settings.title": "Pengaturan",
    "settings.key.title": "API key Google Gemini",
    "settings.key.body": "Analisis AI langsung memakai Google Gemini ({models}) dengan API key gratis kamu sendiri. Key hanya tersimpan di localStorage browser ini dan hanya dikirim ke Generative Language API Google. Key tidak pernah dikirim ke tempat lain dan tidak pernah keluar dari perangkat kecuali untuk panggilan itu.",
    "settings.key.label": "API key Gemini",
    "settings.key.save": "Simpan key",
    "settings.key.remove": "Hapus key",
    "settings.key.show": "Lihat key",
    "settings.key.hide": "Sembunyikan key",
    "settings.key.saved": "API key tersimpan (diawali {prefix}…). Analisis AI langsung aktif.",
    "settings.key.none": "Belum ada API key tersimpan. Mode demo aktif.",
    "settings.key.how": "Cara mendapatkan key gratis",
    "settings.key.warn": "Perhatian: situs ini berbagi penyimpanan browser dengan semua halaman lain di bawah hunterciki-droid.github.io, jadi key yang disimpan di sini juga terlihat oleh halaman-halaman itu. Di Google Cloud Console, batasi key kamu hanya untuk situs ini (API restrictions + HTTP referrer) dan jangan pernah membagikannya.",
    "settings.data.title": "Data kamu",
    "settings.data.body": "Pindaian tersimpan di localStorage perangkat ini saja. Menghapus log di tampilan Log Saya akan menghapusnya. Menghapus API key di atas akan menghapusnya dari browser ini.",
    "footer.built": "PilahAI — dibuat untuk theme track Arbiter Hacks V1 “Rethinking Waste”.",
    "footer.note": "Panduan pemilahan adalah estimasi AI. Sampah B3 dan elektronik harus selalu ditangani lewat kanal pengumpulan resmi. Daftar drop-off diverifikasi dari listing Google Maps — periksa dulu sebelum berkunjung.",
    "sheet.title": "Belum ada API key",
    "sheet.body": "Analisis langsung butuh key Gemini gratis (sekitar 2 menit untuk membuatnya). Atau coba sample terekam — tidak butuh key.",
    "sheet.getkey": "Dapatkan key gratis",
    "sheet.samples": "Coba sample terekam",
    "sheet.close": "Tutup",
    "status.analyzing": "Menganalisis fotomu dengan Gemini…",
    "status.noimage": "Foto masih disiapkan. Tunggu sebentar lalu coba lagi.",
    "status.notimage": "Pilih file gambar (JPG, PNG, atau WebP).",
    "status.readfail": "File itu tidak bisa dibaca. Coba gambar lain.",
    "status.nokey": "Belum ada API key. Tambahkan key Gemini gratis di Pengaturan, atau coba item demo di bawah.",
    "err.quota": "Kuota harian key ini habis (HTTP 429). Coba lagi besok, atau pakai key lain. Free tier: sekitar 500 request/hari untuk gemini-3.5-flash-lite, sekitar 20/hari untuk gemini-3.8-flash.",
    "err.key": "API key ditolak (HTTP {status}). Periksa key di Pengaturan — key harus berupa API key Gemini dari Google AI Studio.",
    "err.nomodel": "Gemini tidak bisa menjawab dengan model apa pun yang dikonfigurasi. Coba lagi nanti.",
    "err.network": "Analisis gagal: kesalahan jaringan — periksa koneksi dan key kamu.",
    "err.empty": "Gemini mengembalikan respons kosong.",
    "err.generic": "Analisis gagal: {msg}",
    "certainty.high": "Tinggi", "certainty.medium": "Sedang", "certainty.low": "Rendah",
    "cat.ORGANIK": "Organik", "cat.ANORGANIK": "Anorganik", "cat.B3": "B3", "cat.RESIDU": "Residu",
    "split.badge": "Split · {n} bagian",
    "confirm.clearlog": "Hapus seluruh log sampah? Ini tidak bisa dibatalkan.",
  },
};

let lang = "en";
try {
  const saved = localStorage.getItem(LANG_STORAGE);
  if (saved === "id" || saved === "en") lang = saved;
} catch (e) { /* ignore */ }

function t(key, vars) {
  let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  if (vars) {
    Object.keys(vars).forEach((k) => { s = s.split("{" + k + "}").join(String(vars[k])); });
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Drop-off directory — Jakarta. Verified 2026-12-03 against Google    */
/* Maps place listings (status Active). Hours are as listed there;      */
/* always verify before visiting. Unverified entries were removed.      */
/* ------------------------------------------------------------------ */
const DROPOFFS = [
  {
    name: "Rekosistem Waste Station — Balai Kota",
    area: "Jl. Medan Merdeka Selatan, RT.11/RW.2, Jakarta Pusat",
    lat: -6.181454, lng: 106.828674,
    accepts: ["ANORGANIK"],
    hours: "Mon–Sat 09:00–17:00",
    note: "Smart waste station for sorted recyclables.",
    source: "Google Maps listing",
    verified: "2026-12-03",
  },
  {
    name: "Bank Sampah PCK Proklim Sunter Jaya",
    area: "Jl. Sunter Jaya I Blok C 88, Jakarta Utara",
    lat: -6.150053, lng: 106.861566,
    accepts: ["ANORGANIK"],
    hours: "Mon–Fri 08:00–16:00, Sat 09:00–12:00",
    phone: "+62 818-0825-3935",
    note: "Neighborhood waste bank — bring sorted, clean recyclables.",
    source: "Google Maps listing",
    verified: "2026-12-03",
  },
  {
    name: "Bank Sampah Komplek Logam",
    area: "Jl. Perunggu No. 8, Jakarta Pusat",
    lat: -6.173613, lng: 106.852342,
    accepts: ["ANORGANIK"],
    phone: "+62 817-184-886",
    note: "Neighborhood waste bank — bring sorted, clean recyclables.",
    source: "Google Maps listing",
    verified: "2026-12-03",
  },
  {
    name: "Bank Sampah IREKA Rayon 4",
    area: "Jl. Kesatrian X, Jakarta Timur",
    lat: -6.207048, lng: 106.851939,
    accepts: ["ANORGANIK"],
    hours: "Tue–Fri 09:00–15:00",
    phone: "+62 812-1994-5718",
    note: "Neighborhood waste bank — bring sorted, clean recyclables.",
    source: "Google Maps listing",
    verified: "2026-12-03",
  },
  {
    name: "Bank Sampah Mekar Wangi RW 04",
    area: "RT.4/RW.4, Jakarta Selatan",
    lat: -6.242302, lng: 106.833368,
    accepts: ["ANORGANIK"],
    hours: "Thu 08:00–12:00",
    phone: "+62 812-9378-9544",
    note: "Neighborhood waste bank — bring sorted, clean recyclables.",
    source: "Google Maps listing",
    verified: "2026-12-03",
  },
  {
    name: "PT Putra Tunggal Daur Sejati",
    area: "Jl. Kemayoran Utara No. 15, Jakarta Pusat",
    lat: -6.162335, lng: 106.846625,
    accepts: ["ANORGANIK", "E-waste"],
    phone: "+62 878-8572-1141",
    note: "Recycling center — call to confirm e-waste acceptance before visiting.",
    source: "Google Maps listing",
    verified: "2026-12-03",
  },
];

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

/* Migrate v1 log entries (old material categories) to the v2 shape. */
function normalizeLogEntry(e) {
  if (!e || typeof e !== "object") return null;
  return {
    id: e.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)),
    timestamp: e.timestamp || Date.now(),
    item: e.item || "Unknown item",
    category: CATS.includes(e.category) ? e.category : "RESIDU",
    categories: Array.isArray(e.categories) && e.categories.length ? e.categories : [CATS.includes(e.category) ? e.category : "RESIDU"],
    materialType: e.materialType || "Other",
    co2: typeof e.co2 === "number" ? e.co2 : null,
    status: e.status === "sorted" ? "sorted" : "scanned",
    droppedOff: !!e.droppedOff,
    demo: !!e.demo,
    source: e.source || (e.demo ? "demo" : "ai"),
  };
}

/* ------------------------------------------------------------------ */
/* CO2 — computed by the app from WARM v16, never by the model         */
/* ------------------------------------------------------------------ */
function co2ForPart(part) {
  const f = WARM[part.materialType];
  if (!f) return null;
  const w = (typeof part.weight_grams === "number" && part.weight_grams > 0)
    ? part.weight_grams
    : TYPICAL_G[part.materialType];
  if (w == null) return null;
  let diversion = null;
  if (part.category === "ORGANIK") diversion = f.compost;
  else if (part.category === "ANORGANIK") diversion = f.recycle;
  else return null; // B3 / RESIDU: no diversion saving is modelled
  if (diversion == null || f.landfill == null) return null;
  // grams CO2e saved = (landfill - diversion) MT/short-ton * 1.1023 * kg
  return (f.landfill - diversion) * KG_PER_SHORT_TON * (w / 1000) * 1000;
}

function computeCo2Grams(result) {
  if (!result) return null;
  if (Array.isArray(result.parts) && result.parts.length) {
    let total = 0, any = false;
    result.parts.forEach((p) => {
      const g = co2ForPart(p);
      if (g != null) { total += g; any = true; }
    });
    return any ? Math.round(total) : null;
  }
  const g = co2ForPart({
    materialType: result.materialType,
    category: result.category,
    weight_grams: result.weight_grams,
  });
  return g == null ? null : Math.round(g);
}

/* ------------------------------------------------------------------ */
/* Gemini live analysis                                                */
/* ------------------------------------------------------------------ */
function geminiEndpoint(model) {
  return "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent";
}

function buildPrompt(language) {
  const langName = language === "id" ? "Bahasa Indonesia" : "English";
  const materialList = MATERIAL_TYPES.join(", ");
  return [
    "You are a waste-sorting expert for Jakarta, Indonesia. Jakarta law (Ingub DKI Jakarta No. 5/2026) requires households to sort waste into exactly four categories: ORGANIK (organic, compostable), ANORGANIK (recyclable inorganic), B3 (hazardous/toxic), RESIDU (residual, cannot be recycled or composted). Since 1 Aug 2026 the Bantargebang landfill accepts residual waste only.",
    "Identify the single main waste item in this photo. Answer in " + langName + ".",
    "Return ONLY strict JSON (no markdown, no extra text) with exactly these fields:",
    '{ "item": string (short name of the item),',
    '"materialType": one of ' + materialList + ',',
    '"weight_grams": number (your visual estimate of the item weight in grams),',
    '"category": one of ORGANIK/ANORGANIK/B3/RESIDU,',
    '"certainty": one of high/medium/low,',
    '"parts": optional array of at most 3 objects { "materialType": one of the list, "category": one of the four, "label": short part name, "weight_grams": number, "prep": array of 1-2 short strings } — use ONLY when the item splits into parts that go in different bins (e.g. a plastic lid vs a plastic-lined cup),',
    '"followUp": optional object { "question": string, "options": array of 2-3 objects { "label": string, "result": a full result object in this same schema } } — use ONLY when the correct bin depends on something the photo cannot show (greasy, has liquid left, has a battery inside). NEVER return both parts and followUp. If certainty is low, return a followUp or set certainty to low with a clear note in the steps to retake the photo,',
    '"disposal_steps": array of 3-5 short strings,',
    '"reuse_idea": string (one creative reuse idea),',
    '"hazard_warning": string or null (only if hazardous, e.g. battery, chemical, sharp) }',
    "Rules: batteries are always B3 with a hazard warning and materialType Battery. Textiles are materialType Textile. Do NOT invent CO2 numbers — the app computes them. Do NOT return percentages. If the photo does not clearly show a waste item, set certainty to low and return a followUp asking what it is.",
  ].join(" ");
}

function parseGeminiJson(text) {
  let cleaned = String(text || "").trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw e;
  }
}

function normalizeResult(raw) {
  if (!raw || typeof raw !== "object") throw new Error("empty result");
  const out = {
    item: String(raw.item || "Unknown item"),
    materialType: MATERIAL_TYPES.includes(raw.materialType) ? raw.materialType : "Other",
    weight_grams: typeof raw.weight_grams === "number" ? raw.weight_grams : null,
    category: CATS.includes(raw.category) ? raw.category : "RESIDU",
    certainty: ["high", "medium", "low"].includes(raw.certainty) ? raw.certainty : "low",
    disposal_steps: Array.isArray(raw.disposal_steps) && raw.disposal_steps.length
      ? raw.disposal_steps.map(String) : [],
    reuse_idea: raw.reuse_idea ? String(raw.reuse_idea) : "",
    hazard_warning: raw.hazard_warning ? String(raw.hazard_warning) : null,
  };
  if (Array.isArray(raw.parts) && raw.parts.length) {
    out.parts = raw.parts.slice(0, 3).map((p) => ({
      materialType: MATERIAL_TYPES.includes(p.materialType) ? p.materialType : "Other",
      category: CATS.includes(p.category) ? p.category : "RESIDU",
      label: String(p.label || p.materialType || "Part"),
      weight_grams: typeof p.weight_grams === "number" ? p.weight_grams : null,
      prep: Array.isArray(p.prep) ? p.prep.map(String) : [],
    }));
    delete out.followUp;
  } else if (raw.followUp && typeof raw.followUp === "object" && Array.isArray(raw.followUp.options)) {
    out.followUp = {
      question: String(raw.followUp.question || ""),
      options: raw.followUp.options.slice(0, 3).map((o) => ({
        label: String(o.label || ""),
        result: o.result ? normalizeResult(o.result) : null,
      })).filter((o) => o.result),
    };
    if (!out.followUp.options.length) delete out.followUp;
  }
  return out;
}

async function classifyImage(base64, mime, key, language) {
  let lastNoModel = null;
  for (const model of MODELS) {
    let res;
    try {
      res = await fetch(geminiEndpoint(model) + "?key=" + encodeURIComponent(key), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: buildPrompt(language || lang) },
              { inline_data: { mime_type: mime, data: base64 } },
            ],
          }],
          generationConfig: { temperature: 0.2, response_mime_type: "application/json" },
        }),
      });
    } catch (e) {
      throw { kind: "network", model };
    }
    if (res.status === 404) { lastNoModel = { kind: "no-model", model }; continue; }
    if (res.status === 429) throw { kind: "quota", model };
    if (res.status === 400 || res.status === 403) throw { kind: "key", status: res.status, model };
    if (!res.ok) {
      let detail = "HTTP " + res.status;
      try {
        const errBody = await res.json();
        if (errBody && errBody.error && errBody.error.message) detail = errBody.error.message;
      } catch (e) { /* keep generic detail */ }
      throw { kind: "http", status: res.status, detail, model };
    }
    const data = await res.json();
    const text = data && data.candidates && data.candidates[0] &&
      data.candidates[0].content && data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
    if (!text) throw { kind: "empty", model };
    return { result: normalizeResult(parseGeminiJson(text)), model, rawText: text };
  }
  throw lastNoModel || { kind: "no-model" };
}

function errorMessage(err) {
  if (!err || typeof err !== "object") return t("err.generic", { msg: String(err || "") });
  if (err.kind === "quota") return t("err.quota");
  if (err.kind === "key") return t("err.key", { status: err.status || "" });
  if (err.kind === "no-model") return t("err.nomodel");
  if (err.kind === "network") return t("err.network");
  if (err.kind === "empty") return t("err.empty");
  if (err.kind === "http") return t("err.generic", { msg: err.detail || ("HTTP " + (err.status || "")) });
  return t("err.generic", { msg: err.message || "" });
}

/* ------------------------------------------------------------------ */
/* Photo handling                                                      */
/* ------------------------------------------------------------------ */
let currentImageDataUrl = null;
let currentImageBase64 = null;
let currentImageMime = "image/jpeg";
let currentResult = null;      // normalized result currently shown
let currentResultMeta = null;  // { isDemo, source, model, recordedAt, sampleId, rawText }
let currentLogId = null;       // log entry id for the shown result (once logged)

function downscaleDataUrl(dataUrl, maxSide, quality) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, (maxSide || 1024) / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const jpeg = canvas.toDataURL("image/jpeg", quality || 0.8);
      resolve({ dataUrl: jpeg, base64: jpeg.split(",")[1], mime: "image/jpeg" });
    };
    img.onerror = () => {
      const parts = String(dataUrl).split(",");
      resolve({ dataUrl, base64: parts[1] || "", mime: "image/jpeg" });
    };
    img.src = dataUrl;
  });
}

function handleFile(file) {
  if (!file.type.startsWith("image/")) {
    showStatus(t("status.notimage"), true);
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
    downscaleDataUrl(currentImageDataUrl, 1024, 0.8).then((d) => {
      currentImageBase64 = d.base64;
      currentImageMime = d.mime;
    });
  };
  reader.onerror = () => showStatus(t("status.readfail"), true);
  reader.readAsDataURL(file);
}

function resetScan() {
  currentImageDataUrl = null;
  currentImageBase64 = null;
  currentResult = null;
  currentResultMeta = null;
  currentLogId = null;
  const fi = $("fileInput");
  if (fi) fi.value = "";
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
function catBadge(cat) {
  return '<span class="category-badge ' + (CAT_CLASS[cat] || "") + '">' + escapeHtml(t("cat." + cat)) + "</span>";
}

function renderResult(result, meta, skipScroll) {
  currentResult = result;
  currentResultMeta = meta;
  currentLogId = null;

  const isDemo = !!(meta && meta.isDemo);
  $("resultEyebrow").textContent = isDemo ? t("result.eyebrow.demo") : t("result.eyebrow.ai");
  $("resultItem").textContent = result.item || "Unknown item";

  // Category badge(s)
  const badgeWrap = $("resultCategoryWrap");
  badgeWrap.innerHTML = "";
  if (Array.isArray(result.parts) && result.parts.length > 1) {
    const span = document.createElement("span");
    span.className = "category-badge split";
    span.textContent = t("split.badge", { n: result.parts.length });
    badgeWrap.appendChild(span);
  } else {
    badgeWrap.innerHTML = catBadge(result.category);
  }

  // Demo / recorded label
  const demoNote = $("demoNote");
  if (isDemo) {
    if (meta.kind === "recorded") {
      demoNote.textContent = t("demo.recorded") + " · " + (meta.model || "") +
        (meta.recordedAt ? " · " + meta.recordedAt : "");
    } else {
      demoNote.textContent = t("demo.illustration");
    }
    demoNote.classList.remove("hidden");
  } else {
    demoNote.classList.add("hidden");
  }

  // Facts
  $("resultBin").textContent = CAT_BIN[result.category] ? CAT_BIN[result.category][lang] : result.category;
  $("resultCertainty").textContent = t("certainty." + (result.certainty || "low"));
  const co2 = computeCo2Grams(result);
  $("resultCo2").innerHTML = co2 == null
    ? "—"
    : "~" + co2 + " g <span class=\"fact-note\">" + escapeHtml(t("result.co2.note")) + "</span>";
  $("resultCo2Label").textContent = t("result.co2");

  // Parts
  const partsWrap = $("resultParts");
  partsWrap.innerHTML = "";
  if (Array.isArray(result.parts) && result.parts.length) {
    $("resultPartsTitle").textContent = t("result.parts");
    $("resultPartsSection").classList.remove("hidden");
    result.parts.forEach((p) => {
      const div = document.createElement("div");
      div.className = "part-row";
      const steps = (p.prep || []).map((s) => "<li>" + escapeHtml(s) + "</li>").join("");
      div.innerHTML =
        '<div class="part-head">' + catBadge(p.category) +
        '<span class="part-label">' + escapeHtml(p.label || p.materialType) + "</span></div>" +
        (steps ? '<ol class="steps">' + steps + "</ol>" : "");
      partsWrap.appendChild(div);
    });
  } else {
    $("resultPartsSection").classList.add("hidden");
  }

  // Follow-up
  const fuWrap = $("resultFollowUp");
  fuWrap.innerHTML = "";
  if (result.followUp && result.followUp.question) {
    $("resultFollowUpSection").classList.remove("hidden");
    $("resultFollowUpQ").textContent = result.followUp.question;
    result.followUp.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.textContent = opt.label;
      btn.addEventListener("click", () => {
        if (!opt.result) return;
        // Resolve: show the chosen answer as the result.
        const resolvedMeta = Object.assign({}, meta, { resolvedFrom: result.item });
        renderResult(opt.result, resolvedMeta);
        logIfFinal(opt.result, meta);
      });
      fuWrap.appendChild(btn);
    });
  } else {
    $("resultFollowUpSection").classList.add("hidden");
  }

  // Steps / reuse / hazard
  const stepsEl = $("resultSteps");
  stepsEl.innerHTML = "";
  const steps = Array.isArray(result.disposal_steps) && result.disposal_steps.length
    ? result.disposal_steps
    : [t("result.retake")];
  steps.forEach((step) => {
    const li = document.createElement("li");
    li.textContent = step;
    stepsEl.appendChild(li);
  });
  $("resultReuse").textContent = result.reuse_idea || "—";
  const hazardEl = $("resultHazard");
  if (result.hazard_warning) {
    hazardEl.textContent = "Warning: " + result.hazard_warning;
    hazardEl.classList.remove("hidden");
  } else {
    hazardEl.classList.add("hidden");
  }

  // Low certainty without follow-up/parts: ask for a retake.
  const retakeEl = $("resultRetake");
  if (result.certainty === "low" && !result.followUp && !(result.parts && result.parts.length)) {
    retakeEl.textContent = t("result.retake");
    retakeEl.classList.remove("hidden");
  } else {
    retakeEl.classList.add("hidden");
  }

  // Model footer
  const footer = $("resultModel");
  if (!isDemo && meta && meta.model) {
    footer.textContent = t("result.modelby", { model: meta.model });
    footer.classList.remove("hidden");
  } else if (isDemo && meta && meta.kind === "recorded" && meta.model) {
    footer.textContent = t("result.modelby", { model: meta.model }) +
      (meta.recordedAt ? " · " + meta.recordedAt : "");
    footer.classList.remove("hidden");
  } else {
    footer.classList.add("hidden");
  }

  // Sorted button: only after the answer is final (no pending follow-up).
  const sortedBtn = $("sortedBtn");
  if (result.followUp && result.followUp.question) {
    sortedBtn.classList.add("hidden");
  } else {
    sortedBtn.classList.remove("hidden");
    sortedBtn.disabled = false;
    sortedBtn.textContent = t("result.sorted");
  }

  // Download sample: capture mode + live result only.
  const dlBtn = $("downloadSampleBtn");
  const captureMode = new URLSearchParams(window.location.search).has("capture");
  if (captureMode && !isDemo && meta && meta.rawText) {
    dlBtn.classList.remove("hidden");
    $("downloadSampleHint").textContent = t("result.download.hint");
    $("downloadSampleHint").classList.remove("hidden");
  } else {
    dlBtn.classList.add("hidden");
    $("downloadSampleHint").classList.add("hidden");
  }

  $("resultCard").classList.remove("hidden");
  if (!skipScroll && $("resultCard").scrollIntoView) $("resultCard").scrollIntoView({ behavior: "smooth", block: "start" });
}

function logScan(result, meta) {
  const entries = loadLog().map(normalizeLogEntry).filter(Boolean);
  const cats = Array.isArray(result.parts) && result.parts.length
    ? result.parts.map((p) => p.category)
    : [result.category];
  const entry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    timestamp: Date.now(),
    item: result.item || "Unknown item",
    category: result.category,
    categories: cats,
    materialType: result.materialType || "Other",
    co2: computeCo2Grams(result),
    status: "scanned",
    droppedOff: false,
    demo: !!(meta && meta.isDemo),
    source: (meta && meta.source) || ((meta && meta.isDemo) ? "demo" : "ai"),
  };
  entries.unshift(entry);
  saveLog(entries);
  currentLogId = entry.id;
  return entry.id;
}

/* Log only final answers: a result with a pending follow-up is not logged
 * yet — the resolved answer (after the user taps an option) is logged
 * instead, so one item never appears twice in the history. */
function logIfFinal(result, meta) {
  if (result && result.followUp && result.followUp.question) return null;
  return logScan(result, meta);
}

function markSorted() {
  if (!currentLogId) return;
  const entries = loadLog().map(normalizeLogEntry).filter(Boolean);
  const entry = entries.find((e) => e.id === currentLogId);
  if (!entry || entry.status === "sorted") return;
  entry.status = "sorted";
  saveLog(entries);
  const btn = $("sortedBtn");
  btn.disabled = true;
  btn.textContent = t("result.sorted.done");
}

function downloadSample() {
  if (!currentResult || !currentResultMeta || !currentResultMeta.rawText) return;
  downscaleDataUrl(currentImageDataUrl, 1024, 0.8).then((d) => {
    const sample = {
      id: "recorded-" + new Date().toISOString().slice(0, 10) + "-" +
        (currentResult.item || "item").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30),
      kind: "recorded",
      image: d.dataUrl,
      model: currentResultMeta.model,
      recordedAt: new Date().toISOString().slice(0, 10),
      lang: lang,
      response: JSON.parse(currentResultMeta.rawText),
    };
    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = sample.id + ".sample.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
}

/* ------------------------------------------------------------------ */
/* Demo samples (loaded from samples/samples.js via <script>)           */
/* ------------------------------------------------------------------ */
function getSamples() {
  if (window.PILAH_SAMPLES && Array.isArray(window.PILAH_SAMPLES)) return window.PILAH_SAMPLES;
  return [];
}

function sampleResult(sample) {
  const r = sample.result || {};
  return r[lang] || r.en || r.id || null;
}

function buildSamples() {
  const grid = $("sampleGrid");
  grid.innerHTML = "";
  getSamples().forEach((sample) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sample-btn";
    if (sample.svg) btn.innerHTML = sample.svg + "<span>" + escapeHtml(sample.name) + "</span>";
    else if (sample.image) btn.innerHTML = '<img src="' + sample.image + '" alt="">' + "<span>" + escapeHtml(sample.name) + "</span>";
    else btn.innerHTML = "<span>" + escapeHtml(sample.name) + "</span>";
    btn.addEventListener("click", () => showSample(sample));
    grid.appendChild(btn);
  });
  // "Try a tricky item" strip: samples that need a follow-up or split.
  const strip = $("trickyStrip");
  strip.innerHTML = "";
  getSamples().forEach((sample) => {
    const res = sampleResult(sample);
    if (!res) return;
    const tricky = (res.followUp && res.followUp.question) || (res.parts && res.parts.length > 1);
    if (!tricky) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = sample.name;
    btn.addEventListener("click", () => showSample(sample));
    strip.appendChild(btn);
  });
  $("trickyStripWrap").classList.toggle("hidden", strip.children.length === 0);
}

function showSample(sample) {
  const res = sampleResult(sample);
  if (!res) return;
  const meta = {
    isDemo: true,
    kind: sample.kind || "illustration",
    source: "demo",
    model: sample.model || null,
    recordedAt: sample.recordedAt || null,
    sampleId: sample.id,
  };
  renderResult(normalizeResult(res), meta);
  logIfFinal(normalizeResult(res), meta);
  hideStatus();
}

/* ------------------------------------------------------------------ */
/* Waste log + stats (only "sorted" items count)                       */
/* ------------------------------------------------------------------ */
function formatDate(ts) {
  return new Date(ts).toLocaleString(undefined, {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function isKeptOut(entry) {
  return entry.status === "sorted" && entry.categories.some((c) => c !== "RESIDU");
}

function renderLog() {
  const entries = loadLog().map(normalizeLogEntry).filter(Boolean);
  const sorted = entries.filter((e) => e.status === "sorted");
  const keptOut = entries.filter(isKeptOut).length;
  const co2Known = sorted.filter((e) => typeof e.co2 === "number");
  const co2 = co2Known.reduce((sum, e) => sum + (e.co2 || 0), 0);
  const demos = entries.filter((e) => e.demo).length;

  $("statTotal").textContent = entries.length;
  $("statKept").textContent = keptOut;
  $("statCo2").textContent = co2 >= 1000 ? (co2 / 1000).toFixed(1) + " kg" : co2 + " g";
  $("statDemo").textContent = demos;
  $("statNote").textContent = t("log.stat.note");

  const counts = {};
  entries.forEach((e) => {
    e.categories.forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
  });
  const chart = $("categoryChart");
  chart.innerHTML = "";
  const sortedCats = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = sortedCats.length ? sortedCats[0][1] : 0;
  $("chartEmpty").classList.toggle("hidden", sortedCats.length > 0);
  sortedCats.forEach(([cat, count]) => {
    const row = document.createElement("div");
    row.className = "chart-row";
    const pct = max ? Math.round((count / max) * 100) : 0;
    row.innerHTML =
      '<span class="chart-label">' + escapeHtml(t("cat." + cat)) + "</span>" +
      '<span class="chart-track"><span class="chart-fill ' + (CAT_CLASS[cat] || "") + '" style="display:block;width:' + pct + '%"></span></span>' +
      '<span class="chart-count">' + count + "</span>";
    row.setAttribute("aria-label", t("cat." + cat) + ": " + count);
    chart.appendChild(row);
  });

  const list = $("logList");
  list.innerHTML = "";
  $("logEmpty").classList.toggle("hidden", entries.length > 0);
  entries.forEach((entry) => {
    const li = document.createElement("li");
    li.className = "log-item";
    const catText = entry.categories.map((c) => t("cat." + c)).join(" + ");
    li.innerHTML =
      '<div class="log-main">' +
        '<div class="log-name">' + escapeHtml(entry.item) + "</div>" +
        '<div class="log-meta">' + escapeHtml(catText) +
          " · " + escapeHtml(entry.status === "sorted" ? t("log.status.sorted") : t("log.status.scanned")) +
          (entry.demo ? " · Demo" : "") + " · " + escapeHtml(formatDate(entry.timestamp)) + "</div>" +
      "</div>" +
      '<span class="log-co2">' + (typeof entry.co2 === "number" ? "~" + entry.co2 + " g CO&#8322;" : "—") + "</span>";
    if (entry.status === "scanned") {
      const sortBtn = document.createElement("button");
      sortBtn.type = "button";
      sortBtn.className = "log-sort";
      sortBtn.textContent = t("result.sorted");
      sortBtn.addEventListener("click", () => {
        const all = loadLog().map(normalizeLogEntry).filter(Boolean);
        const found = all.find((e) => e.id === entry.id);
        if (found) { found.status = "sorted"; saveLog(all); renderLog(); renderBag(); }
      });
      li.appendChild(sortBtn);
    }
    const del = document.createElement("button");
    del.type = "button";
    del.className = "log-delete";
    del.textContent = t("log.delete");
    del.setAttribute("aria-label", t("log.delete") + ": " + entry.item);
    del.addEventListener("click", () => {
      saveLog(loadLog().map(normalizeLogEntry).filter((e) => e && e.id !== entry.id));
      renderLog();
      renderBag();
    });
    li.appendChild(del);
    list.appendChild(li);
  });
}

/* ------------------------------------------------------------------ */
/* Drop-off bag + directory                                            */
/* ------------------------------------------------------------------ */
let userLocation = null; // { lat, lng } once the user allows it

function bagGroups() {
  const entries = loadLog().map(normalizeLogEntry).filter(Boolean);
  const bag = entries.filter((e) =>
    e.status === "sorted" && !e.droppedOff &&
    (e.categories.includes("B3") || e.materialType === "Mixed Electronics" ||
     e.materialType === "Battery" || e.materialType === "Textile"));
  const groups = {};
  bag.forEach((e) => {
    const key = e.item + "|" + e.categories.join("+");
    if (!groups[key]) groups[key] = { item: e.item, categories: e.categories, materialType: e.materialType, ids: [], count: 0 };
    groups[key].ids.push(e.id);
    groups[key].count += 1;
  });
  return Object.values(groups);
}

function renderBag() {
  const wrap = $("bagList");
  if (!wrap) return;
  wrap.innerHTML = "";
  const groups = bagGroups();
  $("bagEmpty").classList.toggle("hidden", groups.length > 0);
  $("bagMarkAll").classList.toggle("hidden", groups.length === 0);
  groups.forEach((g) => {
    const div = document.createElement("div");
    div.className = "bag-row";
    const filterVal = g.categories.includes("B3") ? "B3"
      : g.materialType === "Textile" ? "Textile" : "E-waste";
    div.innerHTML =
      '<span class="bag-count">' + g.count + " ×</span>" +
      '<span class="bag-name">' + escapeHtml(g.item) + "</span>" +
      '<span class="bag-cats">' + escapeHtml(g.categories.map((c) => t("cat." + c)).join(" + ")) + "</span>";
    const showBtn = document.createElement("button");
    showBtn.type = "button";
    showBtn.className = "btn btn-secondary btn-small";
    showBtn.textContent = t("drop.bag.show");
    showBtn.addEventListener("click", () => {
      $("materialFilter").value = filterVal;
      renderDropoffs();
      $("dropoffList").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    const markBtn = document.createElement("button");
    markBtn.type = "button";
    markBtn.className = "btn btn-ghost btn-small";
    markBtn.textContent = t("drop.bag.mark");
    markBtn.addEventListener("click", () => {
      const all = loadLog().map(normalizeLogEntry).filter(Boolean);
      all.forEach((e) => { if (g.ids.includes(e.id)) e.droppedOff = true; });
      saveLog(all);
      renderBag();
    });
    div.appendChild(showBtn);
    div.appendChild(markBtn);
    wrap.appendChild(div);
  });
}

function mapsUrl(place) {
  return "https://www.google.com/maps/search/?api=1&query=" + place.lat + "," + place.lng;
}

function haversineKm(a, b) {
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const la1 = a.lat * Math.PI / 180;
  const la2 = b.lat * Math.PI / 180;
  const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

function renderDropoffs() {
  const filter = $("materialFilter").value;
  const list = $("dropoffList");
  list.innerHTML = "";
  let places = DROPOFFS.slice();
  if (filter !== "all") {
    places = places.filter((p) => p.accepts.includes(filter));
  }
  if (userLocation) {
    places.sort((a, b) => haversineKm(userLocation, a) - haversineKm(userLocation, b));
  }
  places.forEach((place) => {
    const card = document.createElement("article");
    card.className = "dropoff-card";
    const tags = place.accepts.map((m) => "<li>" + escapeHtml(m) + "</li>").join("");
    let extra = "";
    if (place.hours) extra += '<p class="hours">' + escapeHtml(place.hours) + "</p>";
    if (place.phone) extra += '<p class="phone"><a href="tel:' + escapeHtml(place.phone.replace(/[\s-]/g, "")) + '">' + escapeHtml(place.phone) + "</a></p>";
    if (place.accepts.includes("E-waste")) extra += '<p class="note warn">' + escapeHtml(t("drop.call.confirm")) + "</p>";
    if (userLocation) {
      extra += '<p class="distance">' + escapeHtml(t("drop.distance", { km: haversineKm(userLocation, place).toFixed(1) })) + "</p>";
    }
    card.innerHTML =
      "<h3>" + escapeHtml(place.name) + "</h3>" +
      '<p class="area">' + escapeHtml(place.area) + "</p>" +
      '<ul class="tag-list">' + tags + "</ul>" +
      '<p class="note">' + escapeHtml(place.note) + "</p>" +
      extra +
      '<p class="verified">' + escapeHtml(t("drop.verified", { date: place.verified })) + "</p>" +
      '<a href="' + mapsUrl(place) + '" target="_blank" rel="noopener">Google Maps</a>';
    list.appendChild(card);
  });
  const empty = $("dropoffEmpty");
  const textileNote = $("dropoffTextileNote");
  if (places.length === 0) {
    empty.textContent = filter === "Textile" ? t("drop.textile.note") : t("drop.empty");
    empty.classList.remove("hidden");
    textileNote.classList.add("hidden");
  } else {
    empty.classList.add("hidden");
    textileNote.classList.toggle("hidden", filter !== "Textile");
  }
}

/* ------------------------------------------------------------------ */
/* Language                                                            */
/* ------------------------------------------------------------------ */
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  const toggle = $("langToggle");
  if (toggle) toggle.textContent = lang === "en" ? "ID" : "EN";
  // Static text that needs variable interpolation.
  const skb = $("settingsKeyBody");
  if (skb) skb.textContent = t("settings.key.body", { models: MODELS.join(", ") });
  // Re-render dynamic content in the new language.
  buildSamples();
  renderLog();
  renderDropoffs();
  renderBag();
  refreshKeyStatus();
  if (currentResult) renderResult(currentResult, currentResultMeta, true);
}

function setLang(next) {
  if (next !== "en" && next !== "id") return;
  lang = next;
  try { localStorage.setItem(LANG_STORAGE, lang); } catch (e) { /* ignore */ }
  applyLang();
}

/* ------------------------------------------------------------------ */
/* Settings — API key                                                  */
/* ------------------------------------------------------------------ */
function refreshKeyStatus() {
  const key = getApiKey();
  const status = $("apiKeyStatus");
  if (!status) return;
  if (key) {
    status.textContent = t("settings.key.saved", { prefix: key.slice(0, 6) });
    status.classList.add("ok");
  } else {
    status.textContent = t("settings.key.none");
    status.classList.remove("ok");
  }
}

/* ------------------------------------------------------------------ */
/* App wiring (only when the scan UI exists — eval.html reuses app.js)  */
/* ------------------------------------------------------------------ */
function initApp() {
  if (!document.getElementById("fileInput")) return;

  // Navigation
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
      $("view-" + btn.dataset.view).classList.add("active");
      if (btn.dataset.view === "log") renderLog();
      if (btn.dataset.view === "dropoff") { renderBag(); renderDropoffs(); }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  $("langToggle").addEventListener("click", () => setLang(lang === "en" ? "id" : "en"));

  // Photo upload + preview
  const fileInput = $("fileInput");
  const uploadZone = $("uploadZone");
  $("choosePhotoBtn").addEventListener("click", () => fileInput.click());
  $("uploadInner").addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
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

  $("removePhotoBtn").addEventListener("click", resetScan);
  $("scanAnotherBtn").addEventListener("click", resetScan);
  $("sortedBtn").addEventListener("click", markSorted);
  $("downloadSampleBtn").addEventListener("click", downloadSample);

  // Analyze
  $("analyzeBtn").addEventListener("click", async () => {
    const key = getApiKey();
    if (!key) {
      openKeySheet();
      return;
    }
    if (!currentImageBase64) {
      showStatus(t("status.noimage"), true);
      return;
    }
    const btn = $("analyzeBtn");
    btn.disabled = true;
    showStatus(t("status.analyzing"));
    try {
      const { result, model, rawText } = await classifyImage(currentImageBase64, currentImageMime, key, lang);
      hideStatus();
      renderResult(result, { isDemo: false, source: "ai", model, rawText });
      logIfFinal(result, { isDemo: false, source: "ai", model });
    } catch (err) {
      showStatus(errorMessage(err), true);
    } finally {
      btn.disabled = false;
    }
  });

  // No-key sheet
  $("keySheetGetKey").addEventListener("click", () => {
    closeKeySheet();
    document.querySelector('.nav-btn[data-view="settings"]').click();
  });
  $("keySheetSamples").addEventListener("click", () => {
    closeKeySheet();
    $("sampleGrid").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("keySheetClose").addEventListener("click", closeKeySheet);

  // Log
  $("clearLogBtn").addEventListener("click", () => {
    if (loadLog().length === 0) return;
    if (window.confirm(t("confirm.clearlog"))) {
      saveLog([]);
      renderLog();
      renderBag();
    }
  });

  // Drop-off
  $("materialFilter").addEventListener("change", renderDropoffs);
  $("nearestBtn").addEventListener("click", () => {
    if (!navigator.geolocation) {
      $("locNote").textContent = t("drop.loc.unavailable");
      $("locNote").classList.remove("hidden");
      return;
    }
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          $("locNote").classList.add("hidden");
          renderDropoffs();
        },
        () => {
          $("locNote").textContent = t("drop.loc.unavailable");
          $("locNote").classList.remove("hidden");
        },
        { timeout: 8000 }
      );
    } catch (e) {
      $("locNote").textContent = t("drop.loc.unavailable");
      $("locNote").classList.remove("hidden");
    }
  });
  $("bagMarkAll").addEventListener("click", () => {
    const all = loadLog().map(normalizeLogEntry).filter(Boolean);
    const bagIds = new Set();
    bagGroups().forEach((g) => g.ids.forEach((id) => bagIds.add(id)));
    all.forEach((e) => { if (bagIds.has(e.id)) e.droppedOff = true; });
    saveLog(all);
    renderBag();
  });

  // Settings — API key
  $("apiKeyForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const value = $("apiKeyInput").value.trim();
    if (!value) {
      $("apiKeyStatus").textContent = t("settings.key.none");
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
    $("toggleKeyBtn").textContent = show ? t("settings.key.hide") : t("settings.key.show");
  });

  applyLang();

  // Deep links (?view=scan|log|dropoff|settings&sample=<id>).
  (function () {
    const params = new URLSearchParams(window.location.search);
    const sampleId = params.get("sample");
    if (sampleId) {
      const sample = getSamples().find((s) => s.id === sampleId);
      if (sample) showSample(sample);
    }
    const view = params.get("view");
    if (view) {
      const btn = document.querySelector('.nav-btn[data-view="' + view + '"]');
      if (btn) btn.click();
    }
  })();
}

function openKeySheet() {
  $("keySheet").classList.remove("hidden");
  if ($("keySheet").scrollIntoView) $("keySheet").scrollIntoView({ behavior: "smooth", block: "center" });
}
function closeKeySheet() {
  $("keySheet").classList.add("hidden");
}

/* Exposed for eval.html (eval.js) and debugging. */
window.PilahAI = {
  MODELS,
  WARM,
  TYPICAL_G,
  CATS,
  MATERIAL_TYPES,
  buildPrompt,
  classifyImage,
  parseGeminiJson,
  normalizeResult,
  computeCo2Grams,
  downscaleDataUrl,
  getLang: () => lang,
  getSamples,
};

initApp();
