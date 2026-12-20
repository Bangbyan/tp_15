const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { loadStore, saveStore, sanitizeUser } = require('../data/store');
const { hashPassword, verifyPassword } = require('../utils/password');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role || 'owner'
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function login(req, res) {
  const { identifier, password } = req.validatedBody;
  const normalized = identifier.toLowerCase();
  const store = loadStore();

  const user = store.users.find(
    (u) => u.username.toLowerCase() === normalized || u.email.toLowerCase() === normalized
  );

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Email/username atau kata sandi salah. Gunakan akun demo (farel / farel123) atau daftar akun baru.'
      }
    });
  }

  const token = signToken(user);
  return res.json({
    success: true,
    data: {
      token,
      user: sanitizeUser(user)
    }
  });
}

function register(req, res) {
  const { ownerName, email, storeName, businessCategory, storeAddress, password } = req.validatedBody;
  const store = loadStore();

  const existing = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'EMAIL_EXISTS',
        message: 'Email bisnis sudah terdaftar. Silakan gunakan email lain atau masuk ke halaman login.'
      }
    });
  }

  let baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (!baseUsername) baseUsername = `owner${store.meta.nextUserSeq}`;
  let username = baseUsername;
  let suffix = 1;
  while (store.users.some((u) => u.username.toLowerCase() === username)) {
    username = `${baseUsername}${suffix++}`;
  }

  const newUser = {
    id: `usr_${store.meta.nextUserSeq++}`,
    username,
    name: ownerName,
    email: email.toLowerCase(),
    storeName,
    businessCategory: businessCategory || 'makanan',
    storeAddress: storeAddress || '',
    image: '/momo-masak.webp',
    role: 'owner',
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString()
  };

  store.users.push(newUser);
  saveStore();

  return res.status(201).json({
    success: true,
    data: {
      user: sanitizeUser(newUser),
      message: 'Pendaftaran akun owner berhasil.'
    }
  });
}

function getMe(req, res) {
  return res.json({
    success: true,
    data: {
      user: req.user
    }
  });
}

function checkEmail(req, res) {
  const email = String(req.query.email || '').trim().toLowerCase();
  if (!email) {
    return res.json({ success: true, data: { exists: false } });
  }

  const store = loadStore();
  const exists = store.users.some((u) => u.email.toLowerCase() === email);
  return res.json({
    success: true,
    data: { exists }
  });
}

function forgotPassword(req, res) {
  const { email } = req.validatedBody;
  return res.json({
    success: true,
    data: {
      message: `Jika email ${email} terdaftar, tautan pemulihan kata sandi telah dikirim (simulasi).`
    }
  });
}

module.exports = {
  login,
  register,
  getMe,
  checkEmail,
  forgotPassword
};
