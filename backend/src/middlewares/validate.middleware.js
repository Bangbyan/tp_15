/**
 * Middleware validasi input menggunakan skema Zod (DTO validation).
 * Memastikan payload request dibersihkan dan sesuai skema sebelum diproses controller/AI.
 */
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message
      }));

      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: details[0]?.message || 'Data input tidak valid.',
          details
        }
      });
    }

    req.validatedBody = result.data;
    return next();
  };
}

module.exports = {
  validateBody
};
