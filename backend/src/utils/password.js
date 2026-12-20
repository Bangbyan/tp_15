const crypto = require('crypto');

const KEY_LENGTH = 64;

/**
 * Meng-hash kata sandi menggunakan scrypt bawaan Node.js dengan salt acak.
 * Format hasil: "<saltHex>:<derivedKeyHex>"
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, KEY_LENGTH).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Memverifikasi kata sandi terhadap hash scrypt secara constant-time.
 */
function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }

  const parts = storedHash.split(':');
  if (parts.length !== 2) {
    return false;
  }

  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, KEY_LENGTH);

  if (keyBuffer.length !== derivedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

module.exports = {
  hashPassword,
  verifyPassword
};
