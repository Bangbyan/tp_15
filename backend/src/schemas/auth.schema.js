const { z } = require('zod');

const loginSchema = z.object({
  identifier: z
    .string({ required_error: 'Email atau username wajib diisi.' })
    .trim()
    .min(2, 'Email atau username minimal 2 karakter.')
    .max(120, 'Email atau username terlalu panjang.'),
  password: z
    .string({ required_error: 'Kata sandi wajib diisi.' })
    .min(1, 'Kata sandi wajib diisi.')
    .max(128, 'Kata sandi terlalu panjang.')
});

const registerSchema = z.object({
  ownerName: z
    .string({ required_error: 'Nama lengkap owner wajib diisi.' })
    .trim()
    .min(3, 'Nama lengkap minimal 3 karakter.')
    .max(80, 'Nama lengkap maksimal 80 karakter.'),
  email: z
    .string({ required_error: 'Email bisnis wajib diisi.' })
    .trim()
    .toLowerCase()
    .email('Format email bisnis tidak valid.')
    .max(120, 'Email terlalu panjang.'),
  storeName: z
    .string({ required_error: 'Nama warung wajib diisi.' })
    .trim()
    .min(2, 'Nama warung minimal 2 karakter.')
    .max(100, 'Nama warung maksimal 100 karakter.'),
  businessCategory: z
    .enum(['warteg', 'coffee-shop', 'makanan', 'minuman', 'jajanan', ''])
    .optional()
    .default('makanan'),
  storeAddress: z
    .string()
    .trim()
    .max(200, 'Alamat maksimal 200 karakter.')
    .optional()
    .default(''),
  password: z
    .string({ required_error: 'Kata sandi wajib diisi.' })
    .min(8, 'Kata sandi minimal 8 karakter.')
    .max(128, 'Kata sandi maksimal 128 karakter.'),
  confirmPassword: z
    .string()
    .optional()
}).refine(
  (data) => data.confirmPassword === undefined || data.password === data.confirmPassword,
  {
    message: 'Kata sandi dan konfirmasi kata sandi tidak cocok.',
    path: ['confirmPassword']
  }
);

const forgotPasswordSchema = z.object({
  email: z
    .string({ required_error: 'Email bisnis wajib diisi.' })
    .trim()
    .email('Format email tidak valid.')
    .max(120, 'Email terlalu panjang.')
});

module.exports = {
  loginSchema,
  registerSchema,
  forgotPasswordSchema
};
