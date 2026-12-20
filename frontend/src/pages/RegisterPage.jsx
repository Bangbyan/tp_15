import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { calculatePasswordStrength } from '../utils/warungUtils';
import '../styles/register.css';

const BUSINESS_CATEGORIES = [
  { value: 'warteg', label: 'Warteg / RM' },
  { value: 'coffee-shop', label: 'Coffee Shop' },
  { value: 'makanan', label: 'Makanan' },
  { value: 'minuman', label: 'Minuman' },
  { value: 'jajanan', label: 'Jajanan / Camilan' }
];

const STRENGTH_COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#22c55e'];
const STRENGTH_LABELS = ['Sangat Lemah', 'Lemah', 'Cukup Kuat', 'Kuat'];

export default function RegisterPage() {
  const navigate = useNavigate();
  const [connectionId] = useState(() => `ID-JKT${Math.floor(Math.random() * 900 + 100)}`);
  const [activeStep, setActiveStep] = useState(1);
  const [stats, setStats] = useState({ partnerCount: '—', menuCount: '—' });

  const [form, setForm] = useState({
    ownerName: '',
    email: '',
    storeName: '',
    businessCategory: '',
    storeAddress: '',
    password: '',
    confirmPassword: ''
  });

  const [showPwd1, setShowPwd1] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);
  const [emailStatus, setEmailStatus] = useState({ type: '', text: '' });
  const [statusMessage, setStatusMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    api
      .getStatsSummary()
      .then((res) => {
        setStats({
          partnerCount: res.partnerCount,
          menuCount: res.menuCount
        });
      })
      .catch(() => {
        // Biarkan placeholder
      });
  }, []);

  useEffect(() => {
    const email = form.email.trim();
    clearTimeout(debounceRef.current);

    if (!email) {
      setEmailStatus({ type: '', text: '' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailStatus({ type: 'error', text: 'Format email tidak valid' });
      return;
    }

    setEmailStatus({ type: 'info', text: 'Memeriksa ketersediaan email...' });
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await api.checkEmail(email);
        if (res.exists) {
          setEmailStatus({ type: 'warning', text: 'Email sudah terdaftar — silakan gunakan email lain atau login.' });
        } else {
          setEmailStatus({ type: 'success', text: 'Email tersedia ✓' });
        }
      } catch {
        setEmailStatus({ type: 'info', text: 'Email siap digunakan (backend offline).' });
      }
    }, 500);

    return () => clearTimeout(debounceRef.current);
  }, [form.email]);

  const strengthScore = calculatePasswordStrength(form.password);
  const passwordsMatch = form.confirmPassword.length > 0 && form.password === form.confirmPassword;
  const ownerValid = form.ownerName.trim().length >= 3;

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (statusMessage) setStatusMessage(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!ownerValid) {
      setStatusMessage({ type: 'error', text: 'Nama lengkap owner minimal 3 karakter.' });
      return;
    }
    if (form.password.length < 8) {
      setStatusMessage({ type: 'error', text: 'Kata sandi minimal 8 karakter.' });
      return;
    }
    if (form.password !== form.confirmPassword) {
      setStatusMessage({ type: 'error', text: 'Kata sandi dan konfirmasi kata sandi tidak cocok.' });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await api.register({
        ownerName: form.ownerName.trim(),
        email: form.email.trim(),
        storeName: form.storeName.trim(),
        businessCategory: form.businessCategory || 'makanan',
        storeAddress: form.storeAddress.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword
      });
      setSuccessData(res.user);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Gagal mendaftar.' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="page-register">
      <header className="navbar">
        <Link to="/" className="brand">
          <span className="brand-title">Warung</span>
          <span className="brand-divider">|</span>
          <span className="brand-subtitle">UMKM</span>
        </Link>
        <img
          src="/momo-masak.webp"
          alt="Logo Warung UMKM"
          className="profile-avatar"
          width="36"
          height="36"
        />
      </header>

      <main className="page-container">
        <div className="card-register-wrapper">
          <div className="status-bar">
            <span className="security-status">
              <i className="fa-solid fa-shield-halved" aria-hidden="true" />
              Hash Scrypt &amp; Validasi Server
            </span>
            <span className="connection-id">
              Koneksi ID: <strong>{connectionId}</strong>
            </span>
          </div>

          <div className="register-grid">
            <section>
              <span className="badge-tag">PENDAFTARAN PORTAL &bull; KHUSUS PEMILIK &amp; WARUNG</span>
              <h1 className="page-title">Buat akun owner &amp; warung.</h1>
              <p className="page-subtitle">
                Daftarkan identitas pemilik dan profil usaha Anda untuk mulai mengelola kasir terpadu.
              </p>

              {statusMessage && (
                <div className={`login-message msg-${statusMessage.type}`} role="alert">
                  {statusMessage.text}
                </div>
              )}

              <div className="progress-steps">
                {[
                  { num: 1, label: 'Info Pemilik' },
                  { num: 2, label: 'Detail Bisnis' },
                  { num: 3, label: 'Keamanan' }
                ].map((step, idx) => (
                  <React.Fragment key={step.num}>
                    {idx > 0 && <div className="progress-line" />}
                    <div
                      className={`progress-step ${activeStep >= step.num ? 'active' : ''} ${
                        activeStep > step.num ? 'completed' : ''
                      }`}
                    >
                      <div className="step-circle">{step.num}</div>
                      <span>{step.label}</span>
                    </div>
                  </React.Fragment>
                ))}
              </div>

              <form onSubmit={handleSubmit}>
                <fieldset className="form-group-section" onFocus={() => setActiveStep(1)}>
                  <legend>
                    <i className="fa-regular fa-user" aria-hidden="true" /> 1. INFORMASI PEMILIK
                  </legend>

                  <div className="form-control">
                    <label htmlFor="owner-name">NAMA LENGKAP OWNER</label>
                    <input
                      type="text"
                      id="owner-name"
                      placeholder="Budi Santoso"
                      value={form.ownerName}
                      onChange={(e) => updateField('ownerName', e.target.value)}
                      className={
                        form.ownerName.length === 0 ? '' : ownerValid ? 'input-valid' : 'input-error'
                      }
                      required
                    />
                    {form.ownerName.length > 0 && (
                      <span className={`validation-msg ${ownerValid ? 'field-success' : 'field-error'}`}>
                        {ownerValid ? 'Nama valid ✓' : 'Nama minimal 3 karakter'}
                      </span>
                    )}
                  </div>

                  <div className="form-control">
                    <label htmlFor="business-email">EMAIL BISNIS</label>
                    <input
                      type="email"
                      id="business-email"
                      placeholder="budi@warungpadang.com"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      className={
                        emailStatus.type === 'success'
                          ? 'input-valid'
                          : emailStatus.type === 'error'
                          ? 'input-error'
                          : ''
                      }
                      required
                    />
                    {emailStatus.text && (
                      <span className={`validation-msg field-${emailStatus.type}`}>
                        {emailStatus.text}
                      </span>
                    )}
                  </div>
                </fieldset>

                <fieldset className="form-group-section" onFocus={() => setActiveStep(2)}>
                  <legend>
                    <i className="fa-solid fa-store" aria-hidden="true" /> 2. DETAIL BISNIS / WARUNG
                  </legend>

                  <div className="form-control">
                    <label htmlFor="store-name">NAMA BISNIS / WARUNG</label>
                    <input
                      type="text"
                      id="store-name"
                      placeholder="Contoh: Warung Bu Dhiesna"
                      value={form.storeName}
                      onChange={(e) => updateField('storeName', e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-control">
                    <div className="label-row">
                      <label htmlFor="business-category">KATEGORI / JENIS BISNIS</label>
                      <span className="helper-text">Pilih salah satu</span>
                    </div>
                    <select
                      id="business-category"
                      value={form.businessCategory}
                      onChange={(e) => updateField('businessCategory', e.target.value)}
                    >
                      <option value="">-- Pilih Kategori Usaha --</option>
                      {BUSINESS_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                    <div className="category-tags">
                      {BUSINESS_CATEGORIES.map((cat) => (
                        <button
                          key={cat.value}
                          type="button"
                          className={`btn-tag ${
                            form.businessCategory === cat.value ? 'btn-tag-active' : ''
                          }`}
                          onClick={() => updateField('businessCategory', cat.value)}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-control">
                    <label htmlFor="store-address">ALAMAT LENGKAP BISNIS</label>
                    <textarea
                      id="store-address"
                      rows={3}
                      maxLength={200}
                      placeholder="Jl. Melati No. 12, Kel. Menteng, Jakarta Pusat"
                      value={form.storeAddress}
                      onChange={(e) => updateField('storeAddress', e.target.value)}
                    />
                    <div className="char-counter">{form.storeAddress.length} / 200 karakter</div>
                  </div>
                </fieldset>

                <fieldset className="form-group-section" onFocus={() => setActiveStep(3)}>
                  <legend>
                    <i className="fa-solid fa-lock" aria-hidden="true" /> 3. KEAMANAN AKUN
                  </legend>

                  <div className="form-control">
                    <div className="label-row">
                      <label htmlFor="password">KATA SANDI</label>
                      <span className="helper-text">Min. 8 karakter</span>
                    </div>
                    <div className="input-password-wrapper">
                      <input
                        type={showPwd1 ? 'text' : 'password'}
                        id="password"
                        placeholder="Minimal 8 karakter"
                        value={form.password}
                        onChange={(e) => updateField('password', e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="toggle-password"
                        onClick={() => setShowPwd1((p) => !p)}
                        aria-label="Lihat kata sandi"
                      >
                        <i className={`fa-regular ${showPwd1 ? 'fa-eye-slash' : 'fa-eye'}`} />
                      </button>
                    </div>
                    <div className="password-strength">
                      <div className="strength-bars">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className="strength-bar"
                            style={{
                              backgroundColor:
                                bar <= strengthScore ? STRENGTH_COLORS[strengthScore - 1] : '#e5e7eb'
                            }}
                          />
                        ))}
                      </div>
                      <span className="strength-label">
                        {strengthScore > 0 ? STRENGTH_LABELS[strengthScore - 1] : 'Masukkan kata sandi'}
                      </span>
                    </div>
                  </div>

                  <div className="form-control">
                    <label htmlFor="confirm-password">KONFIRMASI KATA SANDI</label>
                    <div className="input-password-wrapper">
                      <input
                        type={showPwd2 ? 'text' : 'password'}
                        id="confirm-password"
                        placeholder="Ulangi kata sandi"
                        value={form.confirmPassword}
                        onChange={(e) => updateField('confirmPassword', e.target.value)}
                        className={
                          form.confirmPassword.length === 0
                            ? ''
                            : passwordsMatch
                            ? 'input-valid'
                            : 'input-error'
                        }
                        required
                      />
                      <button
                        type="button"
                        className="toggle-password"
                        onClick={() => setShowPwd2((p) => !p)}
                        aria-label="Lihat konfirmasi kata sandi"
                      >
                        <i className={`fa-regular ${showPwd2 ? 'fa-eye-slash' : 'fa-eye'}`} />
                      </button>
                    </div>
                    {form.confirmPassword.length > 0 && (
                      <span
                        className={`validation-msg ${passwordsMatch ? 'field-success' : 'field-error'}`}
                      >
                        {passwordsMatch ? 'Kata sandi cocok ✓' : 'Kata sandi tidak cocok'}
                      </span>
                    )}
                  </div>
                </fieldset>

                <p className="terms-text">
                  Dengan mendaftar, Anda menyetujui Ketentuan Layanan Kasir dan Kebijakan Privasi data
                  finansial UMKM Warung.
                </p>

                <button type="submit" className="btn-submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <span className="spinner" aria-hidden="true" /> Mendaftarkan...
                    </>
                  ) : (
                    'Daftar Akun & Bisnis Baru →'
                  )}
                </button>

                <div className="divider-text">
                  <span>SUDAH TERDAFTAR?</span>
                </div>

                <p className="login-redirect">
                  Sudah punya akun? <Link to="/login">Masuk ke Login</Link>
                </p>
              </form>
            </section>

            <aside className="promo-sidebar-card">
              <img
                src="/momo-masak.webp"
                alt="Ilustrasi Warung UMKM"
                className="promo-image"
                width="640"
                height="640"
                loading="lazy"
              />
              <span className="promo-badge">
                <i className="fa-solid fa-desktop" aria-hidden="true" /> KELOLA WARUNG MANDIRI
              </span>
              <h2 className="promo-title">Kelola Pesanan &amp; Kasir Lebih Praktis</h2>
              <p className="promo-desc">
                Sistem pencatatan transaksi kasir, stok bahan, draf menu berbantuan AI, dan rekapan
                omzet harian ramah pemilik usaha kecil &amp; menengah.
              </p>

              <div className="live-stats-sidebar">
                <div className="live-stat-item">
                  <span className="live-stat-number">{stats.partnerCount}</span>
                  <span className="live-stat-label">Mitra Terdaftar</span>
                </div>
                <div className="live-stat-item">
                  <span className="live-stat-number">{stats.menuCount}</span>
                  <span className="live-stat-label">Menu Tersedia</span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {successData && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-content success-modal">
            <div className="success-icon">✓</div>
            <h3>Pendaftaran Berhasil!</h3>
            <p style={{ marginTop: '8px', fontSize: '13px', color: '#4b5563' }}>
              Akun <strong>{successData.name}</strong> untuk{' '}
              <strong>{successData.storeName}</strong> berhasil didaftarkan!
              <br />
              <small style={{ color: '#6b7280' }}>Username login: {successData.username}</small>
            </p>
            <button type="button" className="btn-go-login" onClick={() => navigate('/login')}>
              Masuk ke Login →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
