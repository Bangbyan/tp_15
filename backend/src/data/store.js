const fs = require('fs');
const path = require('path');
const { hashPassword } = require('../utils/password');

const DB_PATH = path.resolve(__dirname, 'db.json');

function createSeedData() {
  return {
    meta: {
      nextOrderSeq: 1001,
      nextMenuSeq: 9,
      nextUserSeq: 2,
      storeOpen: true
    },
    users: [
      {
        id: 'usr_1',
        username: 'farel',
        name: 'Farel',
        email: 'farel@warungumkm.com',
        storeName: 'Warung Ibu Dhiesna',
        businessCategory: 'warteg',
        storeAddress: 'Jl. Melati No. 12, Jakarta Pusat',
        image: '/momo-masak.webp',
        role: 'owner',
        passwordHash: hashPassword('farel123'),
        createdAt: new Date().toISOString()
      }
    ],
    menus: [
      {
        id: 'menu_1',
        title: 'Nasi Goreng Spesial',
        description: 'Nasi goreng kampung dengan telur ceplok, suwiran ayam, dan kerupuk udang.',
        price: 18000,
        stock: 25,
        category: 'Makanan',
        thumbnail: '/momo-masak.webp',
        source: 'manual',
        createdAt: new Date().toISOString()
      },
      {
        id: 'menu_2',
        title: 'Ayam Geprek Sambal Bawang',
        description: 'Ayam krispi geprek dengan sambal bawang segar dan nasi hangat.',
        price: 20000,
        stock: 18,
        category: 'Makanan',
        thumbnail: '/momo-masak.webp',
        source: 'manual',
        createdAt: new Date().toISOString()
      },
      {
        id: 'menu_3',
        title: 'Mie Ayam Bakso',
        description: 'Mie kenyal racikan sendiri dengan topping ayam kecap, pangsit, dan bakso sapi.',
        price: 16000,
        stock: 20,
        category: 'Makanan',
        thumbnail: '/momo-masak.webp',
        source: 'manual',
        createdAt: new Date().toISOString()
      },
      {
        id: 'menu_4',
        title: 'Es Teh Manis Jumbo',
        description: 'Teh melati seduh segar ukuran jumbo dengan gula tebu asli.',
        price: 6000,
        stock: 40,
        category: 'Minuman',
        thumbnail: '/momo-masak.webp',
        source: 'manual',
        createdAt: new Date().toISOString()
      },
      {
        id: 'menu_5',
        title: 'Kopi Susu Gula Aren',
        description: 'Espresso robusta lokal berpadu susu creamy dan gula aren murni.',
        price: 15000,
        stock: 22,
        category: 'Minuman',
        thumbnail: '/momo-masak.webp',
        source: 'manual',
        createdAt: new Date().toISOString()
      },
      {
        id: 'menu_6',
        title: 'Cireng Rujak Crispy',
        description: 'Cireng renyah di luar kenyal di dalam disajikan dengan bumbu rujak asam pedas.',
        price: 12000,
        stock: 15,
        category: 'Camilan',
        thumbnail: '/momo-masak.webp',
        source: 'manual',
        createdAt: new Date().toISOString()
      },
      {
        id: 'menu_7',
        title: 'Pisang Goreng Keju Cokelat',
        description: 'Pisang kepok manis goreng tepung dengan taburan keju parut dan meses.',
        price: 14000,
        stock: 12,
        category: 'Camilan',
        thumbnail: '/momo-masak.webp',
        source: 'manual',
        createdAt: new Date().toISOString()
      },
      {
        id: 'menu_8',
        title: 'Beras Pandan Wangi 5kg',
        description: 'Stok bahan baku beras pulen aromatik untuk operasional dapur harian.',
        price: 75000,
        stock: 8,
        category: 'Bahan Baku',
        thumbnail: '/momo-masak.webp',
        source: 'manual',
        createdAt: new Date().toISOString()
      }
    ],
    orders: [],
    transactions: []
  };
}

let memoryStore = null;

function isTestEnv() {
  return process.env.NODE_ENV === 'test';
}

function loadStore() {
  if (memoryStore) {
    return memoryStore;
  }

  if (isTestEnv()) {
    memoryStore = createSeedData();
    return memoryStore;
  }

  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      memoryStore = JSON.parse(raw);
      return memoryStore;
    }
  } catch (err) {
    console.warn('[store] Gagal membaca db.json, menginisialisasi ulang dengan data seed.');
  }

  memoryStore = createSeedData();
  saveStore();
  return memoryStore;
}

function saveStore() {
  if (isTestEnv() || !memoryStore) {
    return;
  }
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(memoryStore, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_PATH);
}

function resetStoreForTest() {
  memoryStore = createSeedData();
  return memoryStore;
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

module.exports = {
  loadStore,
  saveStore,
  resetStoreForTest,
  sanitizeUser
};
