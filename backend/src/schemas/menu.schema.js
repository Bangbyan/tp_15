const { z } = require('zod');

const ALLOWED_MENU_CATEGORIES = ['Makanan', 'Minuman', 'Camilan', 'Bahan Baku'];

const createMenuSchema = z.object({
  title: z
    .string({ required_error: 'Nama menu wajib diisi.' })
    .trim()
    .min(2, 'Nama menu minimal 2 karakter.')
    .max(80, 'Nama menu maksimal 80 karakter.'),
  price: z.coerce
    .number({ invalid_type_error: 'Harga harus berupa angka.' })
    .int('Harga harus berupa bilangan bulat.')
    .min(1000, 'Harga minimal Rp 1.000.')
    .max(10000000, 'Harga maksimal Rp 10.000.000.'),
  stock: z.coerce
    .number({ invalid_type_error: 'Stok harus berupa angka.' })
    .int('Stok harus berupa bilangan bulat.')
    .min(0, 'Stok tidak boleh negatif.')
    .max(1000, 'Stok maksimal 1.000.'),
  category: z.enum(ALLOWED_MENU_CATEGORIES, {
    errorMap: () => ({ message: `Kategori harus salah satu dari: ${ALLOWED_MENU_CATEGORIES.join(', ')}.` })
  }),
  description: z
    .string()
    .trim()
    .max(240, 'Deskripsi maksimal 240 karakter.')
    .optional()
    .default(''),
  source: z
    .enum(['manual', 'ai_draft'])
    .optional()
    .default('manual')
});

const updateStockSchema = z.object({
  stock: z.coerce
    .number({ invalid_type_error: 'Stok harus berupa angka.' })
    .int('Stok harus berupa bilangan bulat.')
    .min(0, 'Stok tidak boleh negatif.')
    .max(10000, 'Stok maksimal 10.000.')
});

module.exports = {
  ALLOWED_MENU_CATEGORIES,
  createMenuSchema,
  updateStockSchema
};
