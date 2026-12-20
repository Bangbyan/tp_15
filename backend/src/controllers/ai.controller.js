const { generateMenuDraftFromAI } = require('../services/ai.service');
const { normalizeMenuDraft } = require('../services/normalize.service');

/**
 * POST /api/ai/parse-menu
 *
 * Alur keamanan:
 * 1. requireAuth      -> hanya owner terautentikasi (JWT Bearer valid)
 * 2. aiRateLimiter    -> cegah abuse & pembengkakan kuota API
 * 3. validateBody     -> validasi DTO Zod sebelum teks dikirim ke AI
 * 4. ai.service       -> panggil provider AI dengan API key dari backend/.env
 * 5. normalizeMenuDraft -> validasi ulang tiap field + fallback aman (anti prompt injection)
 *
 * Catatan human-in-the-loop:
 * Endpoint ini TIDAK menyimpan data apa pun ke database.
 * Hasil hanya berupa DRAF untuk ditinjau dan dikonfirmasi pengguna via POST /api/menus.
 */
async function parseMenu(req, res, next) {
  try {
    const { text } = req.validatedBody;
    const { rawOutput, provider, model } = await generateMenuDraftFromAI(text);
    const { draft, meta } = normalizeMenuDraft(rawOutput);

    return res.json({
      success: true,
      data: {
        draft,
        normalization: {
          ...meta,
          provider,
          model,
          humanInTheLoopRequired: true
        }
      }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  parseMenu
};
