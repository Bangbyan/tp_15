const { createApp } = require('./app');
const { env, getAiConfig } = require('./config/env');
const { loadStore } = require('./data/store');

// Pastikan data seed/db siap saat server mulai
loadStore();

const app = createApp();

app.listen(env.port, () => {
  const ai = getAiConfig();
  console.log('==============================================');
  console.log(` Warung UMKM Backend berjalan di port ${env.port}`);
  console.log(` Health Check : http://localhost:${env.port}/api/health`);
  console.log(` AI Provider  : ${ai.provider} (model: ${ai.model})`);
  console.log(` AI API Key   : ${ai.apiKey ? 'Terpasang di backend/.env' : 'BELUM DIISI (cek backend/.env)'}`);
  console.log('==============================================');
});
