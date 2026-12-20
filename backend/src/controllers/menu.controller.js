const { loadStore, saveStore } = require('../data/store');

function listMenus(req, res) {
  const store = loadStore();
  const category = String(req.query.category || 'all').trim();
  const query = String(req.query.q || '').trim().toLowerCase();

  let items = [...store.menus];

  if (category && category.toLowerCase() !== 'all') {
    items = items.filter((item) => item.category.toLowerCase() === category.toLowerCase());
  }

  if (query) {
    items = items.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        (item.description || '').toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );
  }

  return res.json({
    success: true,
    data: {
      items,
      total: items.length
    }
  });
}

function createMenu(req, res) {
  const { title, price, stock, category, description, source } = req.validatedBody;
  const store = loadStore();

  const newMenu = {
    id: `menu_${store.meta.nextMenuSeq++}`,
    title,
    description: description || 'Menu spesial warung.',
    price,
    stock,
    category,
    thumbnail: '/momo-masak.webp',
    source: source || 'manual',
    createdBy: req.user.id,
    createdAt: new Date().toISOString()
  };

  store.menus.unshift(newMenu);
  saveStore();

  return res.status(201).json({
    success: true,
    data: {
      item: newMenu
    }
  });
}

function updateMenuStock(req, res) {
  const { id } = req.params;
  const { stock } = req.validatedBody;
  const store = loadStore();

  const item = store.menus.find((m) => String(m.id) === String(id));
  if (!item) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'MENU_NOT_FOUND',
        message: 'Menu tidak ditemukan.'
      }
    });
  }

  item.stock = stock;
  item.updatedAt = new Date().toISOString();
  saveStore();

  return res.json({
    success: true,
    data: {
      item
    }
  });
}

function deleteMenu(req, res) {
  const { id } = req.params;
  const store = loadStore();

  const idx = store.menus.findIndex((m) => String(m.id) === String(id));
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'MENU_NOT_FOUND',
        message: 'Menu tidak ditemukan.'
      }
    });
  }

  const [removed] = store.menus.splice(idx, 1);
  saveStore();

  return res.json({
    success: true,
    data: {
      removed
    }
  });
}

module.exports = {
  listMenus,
  createMenu,
  updateMenuStock,
  deleteMenu
};
