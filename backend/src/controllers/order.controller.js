const { loadStore, saveStore } = require('../data/store');

const SAMPLE_CUSTOMERS = [
  'Budi Santoso',
  'Siti Rahma',
  'Andi Pratama',
  'Dewi Lestari',
  'Rizky Maulana',
  'Putri Amanda',
  'Fajar Nugroho',
  'Nadia Kusuma'
];

function computeOrderTotal(items) {
  if (!Array.isArray(items)) return 0;
  return items.reduce((total, item) => {
    if (!item) return total;
    const qty = Number(item.quantity) || 1;
    return total + Number(item.price) * qty;
  }, 0);
}

function getDashboardState(req, res) {
  const store = loadStore();
  const todayRevenue = store.transactions.reduce((sum, tx) => sum + (Number(tx.total) || 0), 0);
  const totalOrdersCount = store.orders.length + store.transactions.length;

  return res.json({
    success: true,
    data: {
      storeOpen: store.meta.storeOpen,
      todayRevenue,
      totalOrdersCount,
      activeOrders: store.orders,
      completedTransactions: store.transactions
    }
  });
}

function updateStoreStatus(req, res) {
  const { storeOpen } = req.validatedBody;
  const store = loadStore();
  store.meta.storeOpen = storeOpen;
  saveStore();

  return res.json({
    success: true,
    data: {
      storeOpen: store.meta.storeOpen
    }
  });
}

function createOrder(req, res) {
  const { customer, items } = req.validatedBody;
  const store = loadStore();

  if (!store.meta.storeOpen) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'STORE_CLOSED',
        message: 'Toko sedang TUTUP. Silakan buka warung terlebih dahulu.'
      }
    });
  }

  const order = {
    id: `ORD-${store.meta.nextOrderSeq++}`,
    customer,
    items,
    total: computeOrderTotal(items),
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    status: 'cooking',
    createdAt: new Date().toISOString()
  };

  store.orders.unshift(order);
  saveStore();

  return res.status(201).json({
    success: true,
    data: {
      order
    }
  });
}

function simulateOrder(req, res) {
  const store = loadStore();

  if (!store.meta.storeOpen) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'STORE_CLOSED',
        message: 'Toko sedang TUTUP. Silakan buka warung terlebih dahulu.'
      }
    });
  }

  const availableMenus = store.menus.filter((m) => m.category !== 'Bahan Baku');
  const pool = availableMenus.length > 0 ? availableMenus : store.menus;

  const pickedMenu = pool.length > 0
    ? pool[Math.floor(Math.random() * pool.length)]
    : { id: 'fallback_1', title: 'Paket Nasi Warung Spesial', price: 25000 };

  const customer = SAMPLE_CUSTOMERS[Math.floor(Math.random() * SAMPLE_CUSTOMERS.length)];
  const qty = Math.floor(Math.random() * 2) + 1;
  const items = [
    {
      id: pickedMenu.id,
      title: pickedMenu.title,
      price: pickedMenu.price,
      quantity: qty
    }
  ];

  const order = {
    id: `ORD-${store.meta.nextOrderSeq++}`,
    customer,
    items,
    total: computeOrderTotal(items),
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    status: 'cooking',
    createdAt: new Date().toISOString()
  };

  store.orders.unshift(order);
  saveStore();

  return res.status(201).json({
    success: true,
    data: {
      order
    }
  });
}

function updateOrderStatus(req, res) {
  const { id } = req.params;
  const { status } = req.validatedBody;
  const store = loadStore();

  const idx = store.orders.findIndex((o) => o.id === id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'ORDER_NOT_FOUND',
        message: 'Pesanan tidak ditemukan.'
      }
    });
  }

  if (status === 'completed') {
    const [order] = store.orders.splice(idx, 1);
    const tx = {
      ...order,
      status: 'completed',
      completedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      completedAtIso: new Date().toISOString()
    };
    store.transactions.unshift(tx);
    saveStore();

    return res.json({
      success: true,
      data: {
        transaction: tx,
        completed: true
      }
    });
  }

  store.orders[idx].status = status;
  saveStore();

  return res.json({
    success: true,
    data: {
      order: store.orders[idx],
      completed: false
    }
  });
}

function cancelOrder(req, res) {
  const { id } = req.params;
  const store = loadStore();

  const idx = store.orders.findIndex((o) => o.id === id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'ORDER_NOT_FOUND',
        message: 'Pesanan tidak ditemukan.'
      }
    });
  }

  const [removed] = store.orders.splice(idx, 1);
  saveStore();

  return res.json({
    success: true,
    data: {
      removed
    }
  });
}

function listTransactions(req, res) {
  const store = loadStore();
  return res.json({
    success: true,
    data: {
      items: store.transactions
    }
  });
}

function clearTransactions(req, res) {
  const store = loadStore();
  store.transactions = [];
  saveStore();

  return res.json({
    success: true,
    data: {
      message: 'Riwayat transaksi berhasil dibersihkan.'
    }
  });
}

module.exports = {
  getDashboardState,
  updateStoreStatus,
  createOrder,
  simulateOrder,
  updateOrderStatus,
  cancelOrder,
  listTransactions,
  clearTransactions
};
