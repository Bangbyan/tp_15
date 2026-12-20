import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { formatRupiah } from '../utils/warungUtils';
import AddMenuModal from '../components/AddMenuModal';
import '../styles/dashboard.css';

const MENU_CATEGORIES = [
  { value: 'all', label: 'Semua Menu' },
  { value: 'Makanan', label: 'Makanan' },
  { value: 'Minuman', label: 'Minuman' },
  { value: 'Camilan', label: 'Camilan' },
  { value: 'Bahan Baku', label: 'Bahan Baku' }
];

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('beranda');
  const [storeOpen, setStoreOpen] = useState(true);
  const [todayRevenue, setTodayRevenue] = useState(0);
  const [totalOrdersCount, setTotalOrdersCount] = useState(0);
  const [activeOrders, setActiveOrders] = useState([]);
  const [completedTransactions, setCompletedTransactions] = useState([]);

  const [menus, setMenus] = useState([]);
  const [menuCategory, setMenuCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [menusLoading, setMenusLoading] = useState(false);

  const [simulatingOrder, setSimulatingOrder] = useState(false);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);

  const searchAbortRef = useRef(null);
  const searchDebounceRef = useRef(null);

  const liveDateText = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const handleAuthFailure = useCallback(
    (err) => {
      if (err && err.status === 401) {
        showToast('Sesi login Anda berakhir. Silakan login kembali.', 'warning');
        logout();
        navigate('/login', { replace: true });
        return true;
      }
      return false;
    },
    [logout, navigate, showToast]
  );

  const fetchDashboardState = useCallback(async () => {
    try {
      const data = await api.getDashboardState();
      setStoreOpen(data.storeOpen);
      setTodayRevenue(data.todayRevenue);
      setTotalOrdersCount(data.totalOrdersCount);
      setActiveOrders(data.activeOrders);
      setCompletedTransactions(data.completedTransactions);
    } catch (err) {
      if (!handleAuthFailure(err)) {
        showToast(err.message || 'Gagal memuat status dashboard.', 'error');
      }
    }
  }, [handleAuthFailure, showToast]);

  const fetchMenus = useCallback(
    async (category, q) => {
      if (searchAbortRef.current) {
        searchAbortRef.current.abort();
      }
      const controller = new AbortController();
      searchAbortRef.current = controller;

      setMenusLoading(true);
      try {
        const data = await api.getMenus({ category, q, signal: controller.signal });
        setMenus(data.items || []);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        if (!handleAuthFailure(err)) {
          showToast(err.message || 'Gagal memuat katalog menu.', 'error');
        }
      } finally {
        if (searchAbortRef.current === controller) {
          setMenusLoading(false);
        }
      }
    },
    [handleAuthFailure, showToast]
  );

  useEffect(() => {
    fetchDashboardState();
  }, [fetchDashboardState]);

  useEffect(() => {
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      fetchMenus(menuCategory, searchQuery.trim());
    }, searchQuery ? 350 : 0);

    return () => clearTimeout(searchDebounceRef.current);
  }, [menuCategory, searchQuery, fetchMenus]);

  async function handleToggleStoreStatus() {
    const nextStatus = !storeOpen;
    try {
      const res = await api.updateStoreStatus(nextStatus);
      setStoreOpen(res.storeOpen);
      showToast(
        res.storeOpen
          ? 'Status toko diubah: Buka untuk menerima pesanan.'
          : 'Status toko diubah: Tutup sementara.',
        res.storeOpen ? 'info' : 'warning'
      );
    } catch (err) {
      if (!handleAuthFailure(err)) {
        showToast(err.message || 'Gagal mengubah status toko.', 'error');
      }
    }
  }

  async function handleSimulateOrder() {
    if (!storeOpen) {
      showToast('Toko sedang TUTUP. Silakan buka warung terlebih dahulu.', 'warning');
      return;
    }

    setSimulatingOrder(true);
    try {
      const data = await api.simulateOrder();
      setActiveOrders((prev) => [data.order, ...prev]);
      setTotalOrdersCount((c) => c + 1);
      showToast(`Pesanan baru masuk dari ${data.order.customer}!`, 'success');
    } catch (err) {
      if (!handleAuthFailure(err)) {
        showToast(err.message || 'Gagal membuat pesanan simulasi.', 'error');
      }
    } finally {
      setSimulatingOrder(false);
    }
  }

  async function handleAdvanceOrder(order) {
    const nextStatus = order.status === 'cooking' ? 'ready' : 'completed';
    try {
      const data = await api.updateOrderStatus(order.id, nextStatus);
      if (data.completed) {
        setActiveOrders((prev) => prev.filter((o) => o.id !== order.id));
        setCompletedTransactions((prev) => [data.transaction, ...prev]);
        setTodayRevenue((rev) => rev + data.transaction.total);
        showToast(`Pesanan ${order.id} selesai! Pendapatan +${formatRupiah(order.total)}`, 'success');
      } else {
        setActiveOrders((prev) =>
          prev.map((o) => (o.id === order.id ? data.order : o))
        );
        showToast(`Pesanan ${order.id} siap disajikan!`, 'info');
      }
    } catch (err) {
      if (!handleAuthFailure(err)) {
        showToast(err.message || 'Gagal memperbarui status pesanan.', 'error');
      }
    }
  }

  async function handleCancelOrder(orderId) {
    if (!window.confirm(`Apakah Anda yakin ingin membatalkan pesanan ${orderId}?`)) return;
    try {
      await api.cancelOrder(orderId);
      setActiveOrders((prev) => prev.filter((o) => o.id !== orderId));
      setTotalOrdersCount((c) => Math.max(0, c - 1));
      showToast(`Pesanan ${orderId} dibatalkan.`, 'warning');
    } catch (err) {
      if (!handleAuthFailure(err)) {
        showToast(err.message || 'Gagal membatalkan pesanan.', 'error');
      }
    }
  }

  async function handleAdjustStock(item, delta) {
    const newStock = Math.max(0, (item.stock || 0) + delta);
    if (newStock === item.stock && delta < 0) {
      showToast(`Stok "${item.title}" sudah 0 (habis).`, 'warning');
      return;
    }

    try {
      const data = await api.updateMenuStock(item.id, newStock);
      setMenus((prev) => prev.map((m) => (m.id === item.id ? data.item : m)));
      const actionLabel = delta > 0 ? 'ditambah (+1)' : 'dikurangi (-1)';
      showToast(`Stok "${item.title}" ${actionLabel} → Sisa: ${newStock}`, delta > 0 ? 'success' : 'info');
    } catch (err) {
      if (!handleAuthFailure(err)) {
        showToast(err.message || 'Gagal memperbarui stok.', 'error');
      }
    }
  }

  async function handleClearHistory() {
    if (completedTransactions.length === 0) return;
    if (!window.confirm('Bersihkan seluruh riwayat transaksi hari ini?')) return;
    try {
      await api.clearTransactions();
      setCompletedTransactions([]);
      setTodayRevenue(0);
      showToast('Riwayat transaksi dibersihkan.', 'info');
    } catch (err) {
      if (!handleAuthFailure(err)) {
        showToast(err.message || 'Gagal membersihkan riwayat.', 'error');
      }
    }
  }

  function handleMenuSaved(newItem) {
    setMenus((prev) => {
      if (menuCategory !== 'all' && menuCategory !== newItem.category) {
        return prev;
      }
      return [newItem, ...prev];
    });
    showToast(
      newItem.source === 'ai_draft'
        ? `Menu "${newItem.title}" (dari draf AI) dikonfirmasi & disimpan!`
        : `Menu "${newItem.title}" berhasil ditambahkan!`,
      'success'
    );
  }

  function handleLogoutClick() {
    if (window.confirm('Apakah Anda yakin ingin keluar dari panel warung?')) {
      logout();
      navigate('/login');
    }
  }

  function renderOrdersGrid() {
    if (activeOrders.length === 0) {
      return (
        <div className="empty-card">
          <div className="empty-icon">
            <i className="fa-solid fa-bell-concierge" aria-hidden="true" />
          </div>
          <div className="empty-title">Tidak Ada Pesanan yang Perlu Diproses</div>
          <p className="empty-desc">
            Semua pesanan sudah ditangani atau belum ada pesanan baru yang masuk. Warung siap menerima
            pesanan berikutnya.
          </p>
          <div className="sound-badge">
            <i className="fa-regular fa-bell" aria-hidden="true" /> Notifikasi otomatis aktif saat
            pesanan baru masuk
          </div>
        </div>
      );
    }

    return (
      <div className="active-orders-grid">
        {activeOrders.map((order) => (
          <div className="kitchen-order-card" key={order.id}>
            <div>
              <div className="order-card-header">
                <div>
                  <span className="order-id">{order.id}</span>
                  <span className="order-time">
                    <i className="fa-regular fa-clock" aria-hidden="true" /> {order.time}
                  </span>
                </div>
                <span className={`order-badge ${order.status}`}>
                  <i
                    className={`fa-solid ${
                      order.status === 'ready' ? 'fa-check' : 'fa-fire-burner'
                    }`}
                    aria-hidden="true"
                  />{' '}
                  {order.status === 'ready' ? 'Siap Saji' : 'Sedang Dimasak'}
                </span>
              </div>

              <div className="order-customer">
                <i className="fa-solid fa-user" aria-hidden="true" /> <strong>{order.customer}</strong>
              </div>

              <div className="order-items-wrapper">
                {order.items.map((it, idx) => (
                  <div className="order-item-detail" key={idx}>
                    <span>
                      {it.quantity || 1}x {it.title}
                    </span>
                    <span className="item-subtotal">
                      {formatRupiah((it.quantity || 1) * it.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="order-card-footer">
              <div>
                <span className="total-label">Total</span>
                <span className="total-price">{formatRupiah(order.total)}</span>
              </div>
              <div className="order-btn-group">
                <button
                  type="button"
                  className={`btn-order-action ${
                    order.status === 'cooking' ? 'btn-ready' : 'btn-complete'
                  }`}
                  onClick={() => handleAdvanceOrder(order)}
                >
                  <i
                    className={`fa-solid ${
                      order.status === 'cooking' ? 'fa-bell' : 'fa-circle-check'
                    }`}
                    aria-hidden="true"
                  />{' '}
                  {order.status === 'cooking' ? 'Tandai Siap Saji' : 'Selesaikan & Bayar'}
                </button>
                <button
                  type="button"
                  className="btn-order-cancel"
                  title="Batalkan Pesanan"
                  onClick={() => handleCancelOrder(order.id)}
                >
                  <i className="fa-solid fa-xmark" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="page-dashboard">
      <nav className="navbar">
        <div className="nav-left">
          <Link to="/" className="brand">
            Warung
          </Link>
          <ul className="nav-menu">
            <li>
              <button
                type="button"
                className={`tab-link ${activeTab === 'beranda' ? 'active' : ''}`}
                onClick={() => setActiveTab('beranda')}
              >
                Beranda
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`tab-link ${activeTab === 'pesanan' ? 'active' : ''}`}
                onClick={() => setActiveTab('pesanan')}
              >
                Pesanan
                {activeOrders.length > 0 && (
                  <span className="badge-count">{activeOrders.length}</span>
                )}
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`tab-link ${activeTab === 'menu' ? 'active' : ''}`}
                onClick={() => setActiveTab('menu')}
              >
                Menu &amp; Produk
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`tab-link ${activeTab === 'riwayat' ? 'active' : ''}`}
                onClick={() => setActiveTab('riwayat')}
              >
                Riwayat Transaksi
              </button>
            </li>
          </ul>
        </div>

        <div className="user-profile">
          <div className="profile-info">
            <div className="profile-name">{user?.name || 'Owner Warung'}</div>
            <div className={`profile-status ${storeOpen ? '' : 'closed'}`}>
              • {storeOpen ? 'Toko Buka' : 'Toko Tutup'}
            </div>
          </div>
          <div className="avatar-icon">
            <img src={user?.image || '/momo-masak.webp'} alt="Avatar" className="avatar-img-round" />
          </div>
          <button
            type="button"
            className="btn-logout"
            title="Keluar Akun"
            onClick={handleLogoutClick}
          >
            <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
          </button>
        </div>
      </nav>

      <main className="container">
        {activeTab === 'beranda' && (
          <div>
            <div className="header-section">
              <div>
                <h1>Selamat datang, {user?.storeName || user?.name || 'Warung UMKM'}</h1>
                <p>Berikut ringkasan operasional dan penjualan warung Anda hari ini.</p>
              </div>
              <div className="date-badge">
                <i className="fa-regular fa-calendar" aria-hidden="true" />
                <span>Hari ini, {liveDateText}</span>
              </div>
            </div>

            <div className="status-card">
              <div className="status-info">
                <div className={`status-icon ${storeOpen ? '' : 'closed'}`}>
                  <i className="fa-solid fa-store" aria-hidden="true" />
                </div>
                <div>
                  <div className="status-label">
                    STATUS OPERASIONAL WARUNG
                    <span className={storeOpen ? 'badge-open' : 'badge-closed'}>
                      <span className="dot" />
                      {storeOpen ? 'BUKA' : 'TUTUP'}
                    </span>
                  </div>
                  <div className="status-title">
                    {storeOpen
                      ? 'Warung Buka — Siap Menerima Pesanan'
                      : 'Warung Tutup Sementara — Tidak Menerima Pesanan Baru'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className={`btn-tutup ${storeOpen ? '' : 'btn-status-open'}`}
                onClick={handleToggleStoreStatus}
              >
                <i className="fa-solid fa-power-off" aria-hidden="true" />
                <span>{storeOpen ? 'Tutup Warung Sementara' : 'Buka Kembali Warung'}</span>
              </button>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <div>
                  <div className="stat-header">
                    <span className="stat-title">Pendapatan Hari Ini</span>
                    <div className="icon-box">
                      <i className="fa-solid fa-wallet" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="stat-value">{formatRupiah(todayRevenue)}</div>
                  <div className="stat-sub">
                    {completedTransactions.length > 0
                      ? `${completedTransactions.length} transaksi berhasil`
                      : 'Belum ada transaksi hari ini'}
                  </div>
                </div>
                <div className="stat-footer">
                  <i className="fa-solid fa-circle-info" aria-hidden="true" />
                  <span>Terupdate otomatis saat pesanan selesai</span>
                </div>
              </div>

              <div className="stat-card">
                <div>
                  <div className="stat-header">
                    <span className="stat-title">Total Pesanan Hari Ini</span>
                    <div className="icon-box">
                      <i className="fa-solid fa-receipt" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="stat-value">{totalOrdersCount} Pesanan</div>
                  <div className="stat-sub">
                    {activeOrders.length > 0
                      ? `${activeOrders.length} pesanan aktif dalam proses`
                      : 'Semua pesanan selesai'}
                  </div>
                </div>
                <div className="stat-footer">
                  <i className="fa-solid fa-circle-check" aria-hidden="true" />
                  <span>{activeOrders.length} antrean dapur aktif</span>
                </div>
              </div>
            </div>

            <div className="simulation-toolbar">
              <span className="toolbar-title">
                <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
                <strong>Aksi Cepat &amp; Asisten AI</strong>
              </span>
              <div className="toolbar-buttons">
                <button
                  type="button"
                  className="btn-action-sm btn-action-ai"
                  onClick={() => setIsAddMenuOpen(true)}
                >
                  <i className="fa-solid fa-robot" aria-hidden="true" />+ Tambah Menu (Draf AI)
                </button>
                <button
                  type="button"
                  className="btn-action-sm btn-action-outline"
                  onClick={handleSimulateOrder}
                  disabled={simulatingOrder}
                >
                  {simulatingOrder ? (
                    <>
                      <span className="spinner spinner-dark" aria-hidden="true" /> Membuat...
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-plus" aria-hidden="true" /> Simulasikan Pesanan
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="section-header">
              <div>
                <span className="dapur-badge">• DAPUR STANDBY</span>
                <h2>Pesanan Perlu Diproses</h2>
                <p>Pesanan berikut membutuhkan tindakan segera dari dapur.</p>
              </div>
              <span className="orders-counter">{activeOrders.length} pesanan aktif</span>
            </div>

            {renderOrdersGrid()}
          </div>
        )}

        {activeTab === 'pesanan' && (
          <div>
            <div className="section-header">
              <div>
                <span className="dapur-badge">• MANAJEMEN ANTRIAN DAPUR</span>
                <h2>Daftar Pesanan Masuk</h2>
                <p>Pantau proses masak dan ubah status pesanan secara real-time.</p>
              </div>
              <button
                type="button"
                className="btn-action-sm"
                onClick={handleSimulateOrder}
                disabled={simulatingOrder}
              >
                <i className="fa-solid fa-plus" aria-hidden="true" /> Simulasikan Pesanan
              </button>
            </div>
            {renderOrdersGrid()}
          </div>
        )}

        {activeTab === 'menu' && (
          <div>
            <div className="menu-header-bar">
              <div>
                <h2>Daftar Menu &amp; Stok Warung</h2>
                <p>Kelola stok menu atau tambahkan menu baru menggunakan draf berbantuan AI.</p>
              </div>
              <button
                type="button"
                className="btn-primary-action"
                onClick={() => setIsAddMenuOpen(true)}
              >
                <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
                Tambah Menu (Manual / AI)
              </button>
            </div>

            <div className="menu-controls-box">
              <div className="search-input-wrapper">
                <i className="fa-solid fa-magnifying-glass search-icon" aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Cari menu (contoh: nasi goreng, kopi, cireng)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="btn-clear-search"
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus pencarian"
                  >
                    &times;
                  </button>
                )}
              </div>

              <div className="filter-pills">
                {MENU_CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    className={`pill ${menuCategory === cat.value ? 'active' : ''}`}
                    onClick={() => setMenuCategory(cat.value)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {menusLoading ? (
              <div className="catalog-loading-state">
                <div className="spinner-large" />
                <p>Memuat katalog menu dari backend...</p>
              </div>
            ) : menus.length === 0 ? (
              <div className="empty-card">
                <div className="empty-icon">
                  <i className="fa-solid fa-utensils" aria-hidden="true" />
                </div>
                <div className="empty-title">Menu Tidak Ditemukan</div>
                <p className="empty-desc">
                  Coba gunakan kata kunci pencarian lain atau pilih kategori berbeda.
                </p>
              </div>
            ) : (
              <div className="products-grid">
                {menus.map((item) => {
                  const isEmpty = (item.stock || 0) <= 0;
                  return (
                    <div className="product-card" key={item.id}>
                      <div className="product-thumb-wrapper">
                        <img
                          src={item.thumbnail || '/momo-masak.webp'}
                          alt={item.title}
                          className="product-thumb"
                          loading="lazy"
                        />
                        {item.source === 'ai_draft' && (
                          <span className="product-ai-badge">Dikonfirmasi dari AI</span>
                        )}
                        <span className="product-badge">{item.category}</span>
                      </div>

                      <div className="product-info">
                        <h4 className="product-title" title={item.title}>
                          {item.title}
                        </h4>
                        <p className="product-desc">{item.description}</p>

                        <div className="product-footer-row">
                          <div className="product-price">{formatRupiah(item.price)}</div>
                          <span className={`stock-status-pill ${isEmpty ? 'stock-empty' : ''}`}>
                            {isEmpty ? 'Stok Habis' : `Stok: ${item.stock}`}
                          </span>
                        </div>

                        <div className="stock-control-group">
                          <button
                            type="button"
                            className="btn-stock-adjust"
                            title="Kurangi Stok 1"
                            disabled={isEmpty}
                            onClick={() => handleAdjustStock(item, -1)}
                          >
                            <i className="fa-solid fa-minus" aria-hidden="true" />
                          </button>
                          <div className="stock-info-box">
                            <span className="stock-info-label">Stok Tersedia</span>
                            <span className="stock-num-display">{item.stock || 0}</span>
                          </div>
                          <button
                            type="button"
                            className="btn-stock-adjust"
                            title="Tambah Stok 1"
                            onClick={() => handleAdjustStock(item, 1)}
                          >
                            <i className="fa-solid fa-plus" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'riwayat' && (
          <div>
            <div className="section-header">
              <div>
                <span className="dapur-badge">• LOG TRANSAKSI HARI INI</span>
                <h2>Riwayat Transaksi Kasir</h2>
                <p>Daftar seluruh pesanan yang telah diselesaikan dan dibayar.</p>
              </div>
              <button
                type="button"
                className="btn-action-sm btn-action-outline"
                onClick={handleClearHistory}
              >
                <i className="fa-solid fa-trash-can" aria-hidden="true" /> Bersihkan Riwayat
              </button>
            </div>

            <div className="card-table-wrapper">
              <table className="table-transactions">
                <thead>
                  <tr>
                    <th>ID Transaksi</th>
                    <th>Pelanggan</th>
                    <th>Item Pesanan</th>
                    <th>Waktu Selesai</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {completedTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: '#9ca3af', padding: '32px' }}>
                        Belum ada transaksi yang diselesaikan hari ini.
                      </td>
                    </tr>
                  ) : (
                    completedTransactions.map((tx) => (
                      <tr key={tx.id}>
                        <td>
                          <strong>{tx.id}</strong>
                        </td>
                        <td>{tx.customer}</td>
                        <td>
                          {tx.items.map((it) => `${it.quantity || 1}x ${it.title}`).join(', ')}
                        </td>
                        <td>{tx.completedAt}</td>
                        <td>
                          <strong style={{ color: '#16a34a' }}>{formatRupiah(tx.total)}</strong>
                        </td>
                        <td>
                          <span className="badge-status-paid">Lunas</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      <AddMenuModal
        isOpen={isAddMenuOpen}
        onClose={() => setIsAddMenuOpen(false)}
        onMenuSaved={handleMenuSaved}
      />
    </div>
  );
}
