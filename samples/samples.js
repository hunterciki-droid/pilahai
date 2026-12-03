"use strict";

/* PilahAI recorded samples.
 * Loaded via <script> (not fetch) so the app works from file://.
 * Each sample is either:
 *  - kind "illustration": a hand-drawn SVG + a pre-written answer, labelled
 *    honestly in the UI as "Illustration · pre-written answer". No fake photo.
 *  - kind "recorded": a real photo (downscaled JPEG data URL) + the exact
 *    Gemini response recorded for it, labelled "Recorded Gemini answer".
 * No real photos exist yet — the 8 samples below are all illustrations.
 * The user can add recorded samples with ?capture=1 ("Download sample").
 * Results are stored in both languages (en + id) as pre-written text.
 */
window.PILAH_SAMPLES = [
  {
    id: "plastic-bottle",
    name: "Plastic Bottle",
    kind: "illustration",
    svg: svgWrap(
      `<rect x="26" y="6" width="12" height="8" rx="2" fill="#7fb3d5"/>` +
      `<path d="M26 14 L24 20 Q24 24 26 26 L26 54 Q26 58 30 58 L34 58 Q38 58 38 54 L38 26 Q40 24 40 20 L38 14 Z" fill="#aed6f1" stroke="#2e86c1" stroke-width="2"/>` +
      `<rect x="26" y="34" width="12" height="4" fill="#2e86c1" opacity="0.55"/>` +
      `<rect x="26" y="44" width="12" height="4" fill="#2e86c1" opacity="0.55"/>`
    ),
    result: {
      en: {
        item: "PET plastic bottle",
        materialType: "PET",
        weight_grams: 30,
        category: "ANORGANIK",
        certainty: "high",
        disposal_steps: [
          "Empty the bottle completely.",
          "Rinse it briefly to remove residue.",
          "Remove the cap and flatten the bottle.",
          "Put it in the anorganik bin or take it to a bank sampah.",
        ],
        reuse_idea: "Refill it as a plant-watering bottle or cut it into a small planter.",
        hazard_warning: null,
      },
      id: {
        item: "Botol plastik PET",
        materialType: "PET",
        weight_grams: 30,
        category: "ANORGANIK",
        certainty: "high",
        disposal_steps: [
          "Kosongkan botol sampai habis.",
          "Bilas sebentar untuk menghilangkan sisa isi.",
          "Lepas tutupnya dan pipihkan botol.",
          "Masukkan ke wadah anorganik atau bawa ke bank sampah.",
        ],
        reuse_idea: "Isi ulang sebagai botol penyiram tanaman atau potong jadi pot kecil.",
        hazard_warning: null,
      },
    },
  },
  {
    id: "cardboard-box",
    name: "Cardboard Box",
    kind: "illustration",
    svg: svgWrap(
      `<path d="M10 22 L32 12 L54 22 L54 50 L10 50 Z" fill="#d9a05b" stroke="#935116" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M10 22 L32 32 L54 22" fill="none" stroke="#935116" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M32 32 L32 50" stroke="#935116" stroke-width="2"/>` +
      `<path d="M10 22 L32 12 L54 22 L32 32 Z" fill="#e8c07a"/>`
    ),
    result: {
      en: {
        item: "Corrugated cardboard box",
        materialType: "Corrugated Cardboard",
        weight_grams: 200,
        category: "ANORGANIK",
        certainty: "high",
        disposal_steps: [
          "Remove any tape, labels and plastic inserts.",
          "Flatten the box to save space.",
          "Keep it dry — wet cardboard cannot be recycled.",
          "Put it in the anorganik bin or take it to a bank sampah.",
        ],
        reuse_idea: "Use it as storage, a moving box, or cut it into drawer dividers.",
        hazard_warning: null,
      },
      id: {
        item: "Kotak kardus bergelombang",
        materialType: "Corrugated Cardboard",
        weight_grams: 200,
        category: "ANORGANIK",
        certainty: "high",
        disposal_steps: [
          "Lepas selotip, label, dan sisipan plastik.",
          "Pipihkan kotak untuk menghemat tempat.",
          "Jaga tetap kering — kardus basah tidak bisa didaur ulang.",
          "Masukkan ke wadah anorganik atau bawa ke bank sampah.",
        ],
        reuse_idea: "Pakai sebagai tempat penyimpanan, kotak pindahan, atau potong jadi pembatas laci.",
        hazard_warning: null,
      },
    },
  },
  {
    id: "banana-peel",
    name: "Banana Peel",
    kind: "illustration",
    svg: svgWrap(
      `<path d="M30 8 Q40 20 38 38 Q37 50 28 54 Q22 56 22 50 Q24 40 20 30 Q16 20 22 10 Q26 6 30 8 Z" fill="#f7dc6f" stroke="#b7950b" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M30 8 Q34 22 32 40" fill="none" stroke="#b7950b" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M22 12 Q26 26 24 44" fill="none" stroke="#b7950b" stroke-width="1.5" stroke-linecap="round"/>`
    ),
    result: {
      en: {
        item: "Banana peel",
        materialType: "Food Waste",
        weight_grams: 120,
        category: "ORGANIK",
        certainty: "high",
        disposal_steps: [
          "Put it in the green organik container or a home compost pile.",
          "Keep it out of the recycling and residual bins.",
          "If no compost service exists, bury it in garden soil.",
        ],
        reuse_idea: "Blend peels into a natural fertilizer tea for houseplants.",
        hazard_warning: null,
      },
      id: {
        item: "Kulit pisang",
        materialType: "Food Waste",
        weight_grams: 120,
        category: "ORGANIK",
        certainty: "high",
        disposal_steps: [
          "Masukkan ke wadah organik hijau atau tumpukan kompos di rumah.",
          "Jangan masukkan ke wadah daur ulang atau residu.",
          "Kalau tidak ada layanan kompos, kubur di tanah kebun.",
        ],
        reuse_idea: "Blender kulitnya jadi teh pupuk alami untuk tanaman hias.",
        hazard_warning: null,
      },
    },
  },
  {
    id: "phone-battery",
    name: "Old Phone Battery",
    kind: "illustration",
    svg: svgWrap(
      `<rect x="14" y="14" width="36" height="40" rx="4" fill="#f5b7b1" stroke="#922b21" stroke-width="2"/>` +
      `<rect x="26" y="10" width="12" height="4" rx="1" fill="#922b21"/>` +
      `<text x="32" y="34" text-anchor="middle" font-size="18" font-weight="bold" fill="#922b21">+</text>` +
      `<text x="32" y="46" text-anchor="middle" font-size="8" font-weight="bold" fill="#922b21">Li-ion</text>`
    ),
    result: {
      en: {
        item: "Lithium-ion phone battery",
        materialType: "Battery",
        weight_grams: 40,
        category: "B3",
        certainty: "high",
        disposal_steps: [
          "Do NOT put it in any household bin.",
          "Tape over the terminals to prevent short circuits.",
          "Store it in a cool, dry place away from flammables.",
          "Take it to an e-waste or battery collection point.",
        ],
        reuse_idea: "If it still holds a charge, a repair shop may reuse it as a spare part.",
        hazard_warning: "Lithium batteries can catch fire if punctured or shorted. Handle gently and never throw in regular trash.",
      },
      id: {
        item: "Baterai HP lithium-ion",
        materialType: "Battery",
        weight_grams: 40,
        category: "B3",
        certainty: "high",
        disposal_steps: [
          "JANGAN masukkan ke wadah sampah rumah tangga mana pun.",
          "Tutup terminalnya dengan selotip untuk mencegah korsleting.",
          "Simpan di tempat sejuk dan kering, jauh dari bahan mudah terbakar.",
          "Bawa ke titik pengumpulan e-waste atau baterai.",
        ],
        reuse_idea: "Kalau masih menyimpan daya, bengkel reparasi mungkin memakainya lagi sebagai suku cadang.",
        hazard_warning: "Baterai lithium bisa terbakar kalau tertusuk atau korsleting. Tangani dengan hati-hati dan jangan pernah buang ke sampah biasa.",
      },
    },
  },
  {
    id: "glass-jar",
    name: "Glass Jar",
    kind: "illustration",
    svg: svgWrap(
      `<rect x="22" y="6" width="20" height="8" rx="2" fill="#a569bd"/>` +
      `<path d="M20 16 L44 16 Q46 18 46 22 L46 52 Q46 58 40 58 L24 58 Q18 58 18 52 L18 22 Q18 18 20 16 Z" fill="#aed6f1" fill-opacity="0.55" stroke="#2e86c1" stroke-width="2"/>` +
      `<path d="M22 30 Q28 36 24 46" fill="none" stroke="#2e86c1" stroke-width="2" stroke-linecap="round"/>`
    ),
    result: {
      en: {
        item: "Glass jar",
        materialType: "Glass",
        weight_grams: 250,
        category: "ANORGANIK",
        certainty: "high",
        disposal_steps: [
          "Empty the jar and rinse out food residue.",
          "Remove the metal lid and recycle it separately.",
          "Do not break the glass — shards are hazardous to sorters.",
          "Put it in the anorganik bin or take it to a bank sampah.",
        ],
        reuse_idea: "Reuse as a storage jar for spices, pantry items or a small vase.",
        hazard_warning: null,
      },
      id: {
        item: "Stoples kaca",
        materialType: "Glass",
        weight_grams: 250,
        category: "ANORGANIK",
        certainty: "high",
        disposal_steps: [
          "Kosongkan stoples dan bilas sisa makanan.",
          "Lepas tutup logamnya dan daur ulang secara terpisah.",
          "Jangan pecahkan kaca — pecahannya berbahaya bagi petugas sortir.",
          "Masukkan ke wadah anorganik atau bawa ke bank sampah.",
        ],
        reuse_idea: "Pakai lagi sebagai stoples bumbu, bahan dapur, atau vas kecil.",
        hazard_warning: null,
      },
    },
  },
  {
    id: "aluminum-can",
    name: "Aluminum Can",
    kind: "illustration",
    svg: svgWrap(
      `<path d="M22 10 L42 10 Q46 12 46 16 L46 50 Q46 56 40 56 L24 56 Q18 56 18 50 L18 16 Q18 12 22 10 Z" fill="#d6dbdf" stroke="#616a6b" stroke-width="2"/>` +
      `<ellipse cx="32" cy="12" rx="10" ry="3" fill="#aeb6bf" stroke="#616a6b" stroke-width="1.5"/>` +
      `<rect x="22" y="26" width="20" height="12" fill="#e74c3c" opacity="0.8"/>`
    ),
    result: {
      en: {
        item: "Aluminum beverage can",
        materialType: "Aluminum",
        weight_grams: 15,
        category: "ANORGANIK",
        certainty: "high",
        disposal_steps: [
          "Empty the can and rinse it briefly.",
          "Crush it to save space.",
          "Put it in the anorganik bin or take it to a bank sampah.",
        ],
        reuse_idea: "Aluminum is infinitely recyclable — or reuse a clean can as a small herb planter.",
        hazard_warning: null,
      },
      id: {
        item: "Kaleng minuman aluminium",
        materialType: "Aluminum",
        weight_grams: 15,
        category: "ANORGANIK",
        certainty: "high",
        disposal_steps: [
          "Kosongkan kaleng dan bilas sebentar.",
          "Remukkan untuk menghemat tempat.",
          "Masukkan ke wadah anorganik atau bawa ke bank sampah.",
        ],
        reuse_idea: "Aluminium bisa didaur ulang tanpa batas — atau pakai kaleng bersih sebagai pot herba kecil.",
        hazard_warning: null,
      },
    },
  },
  {
    id: "pizza-box",
    name: "Pizza Box (greasy?)",
    kind: "illustration",
    svg: svgWrap(
      `<rect x="8" y="16" width="48" height="34" rx="3" fill="#e8c07a" stroke="#935116" stroke-width="2"/>` +
      `<path d="M8 16 L32 28 L56 16" fill="none" stroke="#935116" stroke-width="2"/>` +
      `<circle cx="24" cy="38" r="7" fill="#d35400" opacity="0.45"/>` +
      `<circle cx="40" cy="42" r="5" fill="#d35400" opacity="0.35"/>` +
      `<circle cx="32" cy="32" r="4" fill="#d35400" opacity="0.3"/>`
    ),
    result: {
      en: {
        item: "Cardboard pizza box",
        materialType: "Corrugated Cardboard",
        weight_grams: 300,
        category: "ANORGANIK",
        certainty: "medium",
        followUp: {
          question: "Is the base greasy?",
          options: [
            {
              label: "Yes, greasy",
              result: {
                item: "Greasy pizza box",
                materialType: "Corrugated Cardboard",
                weight_grams: 300,
                category: "RESIDU",
                certainty: "high",
                parts: [
                  {
                    materialType: "Corrugated Cardboard",
                    category: "RESIDU",
                    label: "Greasy base",
                    weight_grams: 200,
                    prep: ["Put the greasy base in the residual bin — grease cannot be recycled."],
                  },
                  {
                    materialType: "Corrugated Cardboard",
                    category: "ANORGANIK",
                    label: "Clean lid",
                    weight_grams: 100,
                    prep: ["Tear off the clean lid and put it in the anorganik bin or bank sampah."],
                  },
                ],
                disposal_steps: [
                  "Tear the box apart: greasy base to residual, clean lid to anorganik.",
                  "Do not put greasy cardboard in recycling — it contaminates the batch.",
                ],
                reuse_idea: "The clean lid can be a tray or a craft board.",
                hazard_warning: null,
              },
            },
            {
              label: "No, clean",
              result: {
                item: "Clean pizza box",
                materialType: "Corrugated Cardboard",
                weight_grams: 300,
                category: "ANORGANIK",
                certainty: "high",
                disposal_steps: [
                  "Flatten the box.",
                  "Remove any food residue.",
                  "Put it in the anorganik bin or take it to a bank sampah.",
                ],
                reuse_idea: "Use it as a tray or cut it into drawer dividers.",
                hazard_warning: null,
              },
            },
          ],
        },
        disposal_steps: [
          "Check whether the base is greasy before sorting.",
        ],
        reuse_idea: "A clean box can be a tray or a craft board.",
        hazard_warning: null,
      },
      id: {
        item: "Kotak pizza kardus",
        materialType: "Corrugated Cardboard",
        weight_grams: 300,
        category: "ANORGANIK",
        certainty: "medium",
        followUp: {
          question: "Apakah bagian bawahnya berminyak?",
          options: [
            {
              label: "Ya, berminyak",
              result: {
                item: "Kotak pizza berminyak",
                materialType: "Corrugated Cardboard",
                weight_grams: 300,
                category: "RESIDU",
                certainty: "high",
                parts: [
                  {
                    materialType: "Corrugated Cardboard",
                    category: "RESIDU",
                    label: "Dasar berminyak",
                    weight_grams: 200,
                    prep: ["Masukkan dasar yang berminyak ke wadah residu — minyak tidak bisa didaur ulang."],
                  },
                  {
                    materialType: "Corrugated Cardboard",
                    category: "ANORGANIK",
                    label: "Tutup bersih",
                    weight_grams: 100,
                    prep: ["Sobek tutup yang bersih dan masukkan ke wadah anorganik atau bank sampah."],
                  },
                ],
                disposal_steps: [
                  "Sobek kotaknya: dasar berminyak ke residu, tutup bersih ke anorganik.",
                  "Jangan masukkan kardus berminyak ke daur ulang — itu mengotori seluruh batch.",
                ],
                reuse_idea: "Tutup yang bersih bisa jadi nampan atau papan prakarya.",
                hazard_warning: null,
              },
            },
            {
              label: "Tidak, bersih",
              result: {
                item: "Kotak pizza bersih",
                materialType: "Corrugated Cardboard",
                weight_grams: 300,
                category: "ANORGANIK",
                certainty: "high",
                disposal_steps: [
                  "Pipihkan kotaknya.",
                  "Bersihkan sisa makanan.",
                  "Masukkan ke wadah anorganik atau bawa ke bank sampah.",
                ],
                reuse_idea: "Pakai sebagai nampan atau potong jadi pembatas laci.",
                hazard_warning: null,
              },
            },
          ],
        },
        disposal_steps: [
          "Periksa dulu apakah bagian bawahnya berminyak sebelum memilah.",
        ],
        reuse_idea: "Kotak yang bersih bisa jadi nampan atau papan prakarya.",
        hazard_warning: null,
      },
    },
  },
  {
    id: "coffee-cup",
    name: "Takeaway Coffee Cup",
    kind: "illustration",
    svg: svgWrap(
      `<path d="M20 14 L44 14 L42 52 Q42 56 38 56 L26 56 Q22 56 22 52 Z" fill="#fdfefe" stroke="#616a6b" stroke-width="2"/>` +
      `<rect x="18" y="8" width="28" height="8" rx="3" fill="#5d6d7e" stroke="#2c3e50" stroke-width="2"/>` +
      `<rect x="21" y="30" width="22" height="10" fill="#a93226" opacity="0.75"/>` +
      `<path d="M44 22 Q52 24 50 32 Q48 38 42 36" fill="none" stroke="#616a6b" stroke-width="2"/>`
    ),
    result: {
      en: {
        item: "Takeaway coffee cup",
        materialType: "Mixed Paper",
        weight_grams: 20,
        category: "RESIDU",
        certainty: "high",
        parts: [
          {
            materialType: "PP",
            category: "ANORGANIK",
            label: "Plastic lid",
            weight_grams: 5,
            prep: ["Remove the lid, rinse briefly, put it in the anorganik bin."],
          },
          {
            materialType: "Mixed Paper",
            category: "RESIDU",
            label: "Paper cup (plastic-lined)",
            weight_grams: 15,
            prep: ["The cup is lined with plastic and cannot be recycled — residual bin."],
          },
        ],
        disposal_steps: [
          "Take the lid off first — it is recyclable, the cup is not.",
          "Lid to anorganik, cup to residual.",
        ],
        reuse_idea: "Bring a reusable cup next time — most coffee shops in Jakarta accept them.",
        hazard_warning: null,
      },
      id: {
        item: "Gelas kopi sekali pakai",
        materialType: "Mixed Paper",
        weight_grams: 20,
        category: "RESIDU",
        certainty: "high",
        parts: [
          {
            materialType: "PP",
            category: "ANORGANIK",
            label: "Tutup plastik",
            weight_grams: 5,
            prep: ["Lepas tutupnya, bilas sebentar, masukkan ke wadah anorganik."],
          },
          {
            materialType: "Mixed Paper",
            category: "RESIDU",
            label: "Gelas kertas (berlapis plastik)",
            weight_grams: 15,
            prep: ["Gelasnya berlapis plastik dan tidak bisa didaur ulang — wadah residu."],
          },
        ],
        disposal_steps: [
          "Lepas dulu tutupnya — tutupnya bisa didaur ulang, gelasnya tidak.",
          "Tutup ke anorganik, gelas ke residu.",
        ],
        reuse_idea: "Bawa gelas pakai ulang lain kali — kebanyakan kedai kopi di Jakarta menerimanya.",
        hazard_warning: null,
      },
    },
  },
];

function svgWrap(inner) {
  return `<svg viewBox="0 0 64 64" role="img" aria-hidden="true">${inner}</svg>`;
}
