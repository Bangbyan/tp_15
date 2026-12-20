const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEFAULT_MODELS = {
  groq: 'llama-3.3-70b-versatile',
  gemini: 'gemini-2.5-flash',
  openrouter: 'meta-llama/llama-3.3-70b-instruct:free'
};

function getCorsOrigins() {
  const raw = process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function getAiConfig() {
  const provider = (process.env.AI_PROVIDER || 'groq').trim().toLowerCase();
  const supported = Object.keys(DEFAULT_MODELS);
  const normalizedProvider = supported.includes(provider) ? provider : 'groq';

  const apiKey = (
    process.env.AI_API_KEY ||
    (normalizedProvider === 'groq' ? process.env.GROQ_API_KEY : '') ||
    (normalizedProvider === 'gemini' ? process.env.GEMINI_API_KEY : '') ||
    (normalizedProvider === 'openrouter' ? process.env.OPENROUTER_API_KEY : '') ||
    ''
  ).trim();

  const model = (process.env.AI_MODEL || '').trim() || DEFAULT_MODELS[normalizedProvider];
  const timeoutMsRaw = Number(process.env.AI_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(timeoutMsRaw) && timeoutMsRaw >= 1000 && timeoutMsRaw <= 60000
    ? timeoutMsRaw
    : 15000;

  return {
    provider: normalizedProvider,
    apiKey,
    model,
    timeoutMs,
    isSupportedProvider: supported.includes(provider)
  };
}

const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'warung_umkm_dev_secret_change_me_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigins: getCorsOrigins(),
  getAiConfig
};

module.exports = {
  env,
  DEFAULT_MODELS,
  getAiConfig
};
