const { loadStore } = require('../data/store');
const { getAiConfig } = require('../config/env');

function getSummaryStats(req, res) {
  const store = loadStore();
  const aiConfig = getAiConfig();

  return res.json({
    success: true,
    data: {
      menuCount: store.menus.length,
      partnerCount: store.users.length,
      recipeCount: store.menus.filter((m) => m.category === 'Makanan' || m.category === 'Camilan').length,
      aiConfigured: Boolean(aiConfig.apiKey),
      aiProvider: aiConfig.provider
    }
  });
}

module.exports = {
  getSummaryStats
};
