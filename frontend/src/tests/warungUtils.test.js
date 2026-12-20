import { describe, test, expect } from 'vitest';
import {
  formatRupiah,
  calculatePasswordStrength,
  computeOrderTotal
} from '../utils/warungUtils';

describe('formatRupiah', () => {
  test('memformat angka ribuan menjadi Rupiah dengan pemisah titik', () => {
    expect(formatRupiah(15000)).toBe('Rp 15.000');
  });

  test('memformat angka jutaan dengan dua pemisah ribuan', () => {
    expect(formatRupiah(1250000)).toBe('Rp 1.250.000');
  });

  test('menerima angka dalam bentuk string numerik', () => {
    expect(formatRupiah('25000')).toBe('Rp 25.000');
  });

  test('angka nol tetap menghasilkan Rp 0', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
  });

  test('nilai di bawah seribu tidak diberi pemisah', () => {
    expect(formatRupiah(999)).toBe('Rp 999');
  });

  test('angka negatif tetap diformat dengan tanda minus', () => {
    expect(formatRupiah(-5000)).toBe('Rp -5.000');
  });

  test('angka desimal memakai koma sesuai locale Indonesia', () => {
    expect(formatRupiah(1500.5)).toBe('Rp 1.500,5');
  });

  test('input tidak valid dikembalikan menjadi Rp 0', () => {
    [NaN, undefined, Infinity, 'abc'].forEach((input) => {
      expect(formatRupiah(input)).toBe('Rp 0');
    });
  });
});

describe('calculatePasswordStrength', () => {
  test('kata sandi kompleks memperoleh skor maksimal 4', () => {
    expect(calculatePasswordStrength('P@ssw0rd1234')).toBe(4);
  });

  test('kata sandi 8 karakter huruf kecil dan angka memperoleh skor 2', () => {
    expect(calculatePasswordStrength('abcdefgh1')).toBe(2);
  });

  test('kata sandi huruf besar, kecil, dan angka memperoleh skor 3', () => {
    expect(calculatePasswordStrength('Abcdefg1')).toBe(3);
  });

  test('kata sandi kosong memperoleh skor 0', () => {
    expect(calculatePasswordStrength('')).toBe(0);
  });

  test('kata sandi 8 karakter huruf kecil semua memperoleh skor 1', () => {
    expect(calculatePasswordStrength('abcdefgh')).toBe(1);
  });

  test('kata sandi 12 karakter tanpa angka dan simbol memperoleh skor 3', () => {
    expect(calculatePasswordStrength('Abcdefghijkl')).toBe(3);
  });

  test('skor dibatasi maksimal 4 walau 5 aturan terpenuhi', () => {
    expect(calculatePasswordStrength('Abcdefghij1!')).toBe(4);
  });

  test('input non-string menghasilkan skor 0', () => {
    [null, undefined, 12345678, {}].forEach((input) => {
      expect(calculatePasswordStrength(input)).toBe(0);
    });
  });
});

describe('computeOrderTotal', () => {
  test('menghitung total satu item dengan kuantitas > 1', () => {
    expect(computeOrderTotal([{ price: 15000, quantity: 2 }])).toBe(30000);
  });

  test('menjumlahkan beberapa item dengan default quantity 1', () => {
    expect(
      computeOrderTotal([
        { price: 10000, quantity: 2 },
        { price: 25000 }
      ])
    ).toBe(45000);
  });

  test('mendukung harga desimal', () => {
    expect(computeOrderTotal([{ price: 2500.5, quantity: 2 }])).toBe(5001);
  });

  test('daftar kosong menghasilkan 0', () => {
    expect(computeOrderTotal([])).toBe(0);
  });

  test('kuantitas 0 dianggap 1', () => {
    expect(computeOrderTotal([{ price: 5000, quantity: 0 }])).toBe(5000);
  });

  test('item null dilewati tanpa error', () => {
    expect(computeOrderTotal([{ price: 1000, quantity: 2 }, null])).toBe(2000);
  });

  test('argumen bukan array menghasilkan 0', () => {
    [null, undefined, 'abc', 123, { price: 1000 }].forEach((input) => {
      expect(computeOrderTotal(input)).toBe(0);
    });
  });
});
