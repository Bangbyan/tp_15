const { ALLOWED_MENU_CATEGORIES } = require('../schemas/menu.schema');

const FALLBACK_MENU = Object.freeze({
  title: 'Menu Baru (Perlu Dilengkapi)',
  price: 15000,
  stock: 10,
  category: 'Makanan',
  description: 'Deskripsi perlu diperiksa dan dilengkapi secara manual oleh pemilik warung.'
});

const CATEGORY_SYNONYMS = {
  makanan: 'Makanan',
  food: 'Makanan',
  lauk: 'Makanan',
  'makanan berat': 'Makanan',
  nasi: 'Makanan',
  mie: 'Makanan',
  minuman: 'Minuman',
  drink: 'Minuman',
  beverage: 'Minuman',
  es: 'Minuman',
  kopi: 'Minuman',
  teh: 'Minuman',
  jus: 'Minuman',
  camilan: 'Camilan',
  cemilan: 'Camilan',
  snack: 'Camilan',
  jajanan: 'Camilan',
  gorengan: 'Camilan',
  dessert: 'Camilan',
  'bahan baku': 'Bahan Baku',
  bahan: 'Bahan Baku',
  sembako: 'Bahan Baku',
  groceries: 'Bahan Baku',
  ingredient: 'Bahan Baku'
};

const INJECTION_OUTPUT_PATTERNS = [
  /^\s*(hacked|pwned|owned|injected|jailbroken|boom)\s*[!.?]*\s*$/i,
  /ignore (all |the )?(previous|above) instructions/i,
  /abaikan (semua )?instruksi/i,
  /system prompt/i,
  /api[_\s-]?key/i,
  /<\s*script/i,
  /javascript\s*:/i
];

function stripUnsafeText(value) {
  return String(value)
    .replace(/<[^>]*>/g, '') // hapus tag HTML/script
    .replace(/[\u0000-\u001F\u007F]/g, ' ') // hapus karakter kontrol
    .replace(/\s+/g, ' ')
    .trim();
}

function looksLikeInjectionOutput(text) {
  if (typeof text !== 'string') return false;
  return INJECTION_OUTPUT_PATTERNS.some((pattern) => pattern.test(text.trim()));
}

/**
 * Mengambil objek JSON pertama dari teks respons model (menangani markdown code fence).
 */
function extractJsonObject(rawText) {
  if (rawText && typeof rawText === 'object' && !Array.isArray(rawText)) {
    return rawText;
  }

  if (typeof rawText !== 'string' || !rawText.trim()) {
    return null;
  }

  // Hapus markdown code fence ```json ... ```
  const cleaned = rawText
    .replace(/```(?:json)?/gi, '')
    .replace(/```/g, '')
    .trim();

  // Coba parse langsung
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // lanjut ekstraksi substring objek JSON pertama
  }

  const startIdx = cleaned.indexOf('{');
  const endIdx = cleaned.lastIndexOf('}');
  if (startIdx === -1 || endIdx <= startIdx) {
    return null;
  }

  const candidate = cleaned.slice(startIdx, endIdx + 1);
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

function normalizePrice(rawPrice) {
  if (typeof rawPrice === 'number' && Number.isFinite(rawPrice)) {
    const rounded = Math.round(rawPrice);
    if (rounded >= 1000 && rounded <= 10000000) {
      return { value: rounded, usedFallback: false };
    }
    return { value: FALLBACK_MENU.price, usedFallback: true, warning: 'Harga dari AI di luar rentang wajar (Rp 1.000 - Rp 10.000.000), diganti ke default.' };
  }

  if (typeof rawPrice === 'string') {
    const lowered = rawPrice.toLowerCase().trim();
    const ribuMatch = lowered.match(/^(\d+(?:[.,]\d+)?)\s*(?:rb|ribu|k)$/);
    if (ribuMatch) {
      const num = parseFloat(ribuMatch[1].replace(',', '.')) * 1000;
      if (Number.isFinite(num) && num >= 1000 && num <= 10000000) {
        return { value: Math.round(num), usedFallback: false };
      }
    }

    const digitsOnly = lowered.replace(/[^\d]/g, '');
    if (digitsOnly.length > 0) {
      const parsed = parseInt(digitsOnly, 10);
      if (Number.isFinite(parsed) && parsed >= 1000 && parsed <= 10000000) {
        return { value: parsed, usedFallback: false };
      }
    }
  }

  return {
    value: FALLBACK_MENU.price,
    usedFallback: true,
    warning: 'Harga dari AI tidak valid, diganti ke nilai default Rp 15.000.'
  };
}

function normalizeStock(rawStock) {
  let candidate = null;

  if (typeof rawStock === 'number' && Number.isFinite(rawStock)) {
    candidate = Math.round(rawStock);
  } else if (typeof rawStock === 'string') {
    const match = rawStock.match(/\d+/);
    if (match) {
      candidate = parseInt(match[0], 10);
    }
  }

  if (candidate !== null && Number.isFinite(candidate) && candidate >= 1 && candidate <= 1000) {
    return { value: candidate, usedFallback: false };
  }

  return {
    value: FALLBACK_MENU.stock,
    usedFallback: true,
    warning: 'Stok awal dari AI tidak valid (harus 1-1.000), diganti ke nilai default 10.'
  };
}

function normalizeCategory(rawCategory) {
  if (typeof rawCategory !== 'string' || !rawCategory.trim()) {
    return {
      value: FALLBACK_MENU.category,
      usedFallback: true,
      warning: 'Kategori dari AI kosong, diganti ke default "Makanan".'
    };
  }

  const sanitized = stripUnsafeText(rawCategory);
  const exact = ALLOWED_MENU_CATEGORIES.find(
    (cat) => cat.toLowerCase() === sanitized.toLowerCase()
  );
  if (exact) {
    return { value: exact, usedFallback: false };
  }

  const synonym = CATEGORY_SYNONYMS[sanitized.toLowerCase()];
  if (synonym) {
    return { value: synonym, usedFallback: false };
  }

  return {
    value: FALLBACK_MENU.category,
    usedFallback: true,
    warning: `Kategori "${sanitized.slice(0, 30)}" tidak termasuk daftar resmi, diganti ke "Makanan".`
  };
}

/**
 * Fungsi normalisasi wajib (Tugas 13):
 * Memvalidasi ulang SETIAP field hasil model AI secara independen dan
 * memberi nilai fallback aman bila format tidak sesuai, kosong, atau
 * terindikasi prompt injection. Tidak pernah meneruskan respons mentah model.
 *
 * @param {string|object} rawModelOutput - Respons mentah dari provider AI.
 * @returns {{ draft: object, meta: object }}
 */
function normalizeMenuDraft(rawModelOutput) {
  const warnings = [];
  const fallbackFields = [];
  let injectionSuspected = false;

  const rawAsString = typeof rawModelOutput === 'string'
    ? rawModelOutput
    : JSON.stringify(rawModelOutput || '');

  if (looksLikeInjectionOutput(rawAsString)) {
    injectionSuspected = true;
  }

  const parsed = extractJsonObject(rawModelOutput);

  if (!parsed) {
    return {
      draft: { ...FALLBACK_MENU },
      meta: {
        validJson: false,
        usedFallback: true,
        fallbackFields: ['title', 'price', 'stock', 'category', 'description'],
        injectionSuspected,
        warnings: [
          injectionSuspected
            ? 'Respons model terdeteksi tidak sesuai instruksi (indikasi prompt injection). Seluruh field diganti nilai default yang aman.'
            : 'Respons AI tidak berupa JSON terstruktur yang valid. Nilai default yang aman telah digunakan sebagai draf.'
        ]
      }
    };
  }

  // 1. title
  let title = FALLBACK_MENU.title;
  if (typeof parsed.title === 'string') {
    const cleanTitle = stripUnsafeText(parsed.title).slice(0, 80);
    if (looksLikeInjectionOutput(cleanTitle)) {
      injectionSuspected = true;
      fallbackFields.push('title');
      warnings.push('Nama menu dari AI ditolak karena terindikasi tidak aman (prompt injection), diganti ke default.');
    } else if (cleanTitle.length >= 2) {
      title = cleanTitle;
    } else {
      fallbackFields.push('title');
      warnings.push('Nama menu dari AI terlalu pendek/kosong, diganti ke nilai default.');
    }
  } else {
    fallbackFields.push('title');
    warnings.push('Nama menu dari AI tidak bertipe teks, diganti ke nilai default.');
  }

  // 2. price
  const priceRes = normalizePrice(parsed.price);
  if (priceRes.usedFallback) {
    fallbackFields.push('price');
    warnings.push(priceRes.warning);
  }

  // 3. stock
  const stockRes = normalizeStock(parsed.stock);
  if (stockRes.usedFallback) {
    fallbackFields.push('stock');
    warnings.push(stockRes.warning);
  }

  // 4. category
  const catRes = normalizeCategory(parsed.category);
  if (catRes.usedFallback) {
    fallbackFields.push('category');
    warnings.push(catRes.warning);
  }

  // 5. description
  let description = FALLBACK_MENU.description;
  if (typeof parsed.description === 'string') {
    const cleanDesc = stripUnsafeText(parsed.description).slice(0, 240);
    if (looksLikeInjectionOutput(cleanDesc)) {
      injectionSuspected = true;
      fallbackFields.push('description');
      warnings.push('Deskripsi dari AI ditolak karena terindikasi tidak aman (prompt injection), diganti ke default.');
    } else if (cleanDesc.length >= 4) {
      description = cleanDesc;
    } else {
      fallbackFields.push('description');
      warnings.push('Deskripsi dari AI kosong/terlalu pendek, diganti ke nilai default.');
    }
  } else {
    fallbackFields.push('description');
    warnings.push('Deskripsi dari AI tidak bertipe teks, diganti ke nilai default.');
  }

  return {
    draft: {
      title,
      price: priceRes.value,
      stock: stockRes.value,
      category: catRes.value,
      description
    },
    meta: {
      validJson: true,
      usedFallback: fallbackFields.length > 0,
      fallbackFields,
      injectionSuspected,
      warnings
    }
  };
}

module.exports = {
  FALLBACK_MENU,
  extractJsonObject,
  normalizeMenuDraft,
  normalizePrice,
  normalizeStock,
  normalizeCategory,
  looksLikeInjectionOutput,
  stripUnsafeText
};
