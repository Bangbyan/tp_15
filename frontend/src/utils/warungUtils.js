/**
 * Fungsi murni utilitas Warung UMKM (dimigrasikan dari js/warung-utils.js).
 */

export function formatRupiah(number) {
  const value = Number(number);
  if (!Number.isFinite(value)) {
    return 'Rp 0';
  }
  return 'Rp ' + value.toLocaleString('id-ID');
}

export function calculatePasswordStrength(password) {
  if (typeof password !== 'string') {
    return 0;
  }

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(score, 4);
}

export function computeOrderTotal(items) {
  if (!Array.isArray(items)) {
    return 0;
  }

  return items.reduce((total, item) => {
    if (!item) {
      return total;
    }
    const qty = item.quantity || 1;
    return total + item.price * qty;
  }, 0);
}
