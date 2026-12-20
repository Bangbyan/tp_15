const { z } = require('zod');

/**
 * Skema validasi input (DTO) sebelum teks bebas pengguna dikirim ke provider AI.
 * - Mencegah input kosong, bukan string, atau terlalu panjang (mitigasi token exhaustion / LLM04).
 * - Membersihkan karakter kontrol berbahaya (null bytes, dll).
 */
const parseMenuInputSchema = z.object({
  text: z
    .string({
      required_error: 'Deskripsi menu wajib diisi.',
      invalid_type_error: 'Deskripsi menu harus berupa teks.'
    })
    .transform((value) =>
      value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .pipe(
      z
        .string()
        .min(3, 'Deskripsi menu terlalu pendek (minimal 3 karakter).')
        .max(500, 'Deskripsi menu terlalu panjang (maksimal 500 karakter).')
    )
});

module.exports = {
  parseMenuInputSchema
};
