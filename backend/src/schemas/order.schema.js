const { z } = require('zod');

const orderItemSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  title: z.string().trim().min(1).max(100),
  price: z.coerce.number().finite().min(0).max(10000000),
  quantity: z.coerce.number().int().min(1).max(100).default(1)
});

const createOrderSchema = z.object({
  customer: z.string().trim().min(2).max(80),
  items: z.array(orderItemSchema).min(1, 'Pesanan minimal memiliki 1 item.').max(20)
});

const updateOrderStatusSchema = z.object({
  status: z.enum(['cooking', 'ready', 'completed'], {
    errorMap: () => ({ message: 'Status pesanan tidak valid.' })
  })
});

const updateStoreStatusSchema = z.object({
  storeOpen: z.boolean({ required_error: 'Status buka/tutup wajib diisi.' })
});

module.exports = {
  createOrderSchema,
  updateOrderStatusSchema,
  updateStoreStatusSchema
};
