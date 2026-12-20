import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import '../styles/login.css';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }
  const [isShaking, setIsShaking] = useState(false);

  // Forgot password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetStatus, setResetStatus] = useState(null);

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  function handleAutoFillDemo() {
    setIdentifier('farel');
    setPassword('farel123');
    setMessage({
      type: 'info',
      text: 'Akun demo berhasil diisi (farel / farel123). Silakan klik Login.'
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setMessage({ type: 'error', text: 'Harap isi email/username dan kata sandi.' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const user = await login(identifier.trim(), password);
      setMessage({ type: 'success', text: `Login berhasil! Selamat datang, ${user.name}.` });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Login gagal.' });
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 450);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setResetStatus({ type: 'error', text: 'Harap masukkan email bisnis Anda.' });
      return;
    }

    setResetLoading(true);
    setResetStatus(null);
    try {
      const res = await api.forgotPassword(resetEmail.trim());
      setResetStatus({ type: 'success', text: res.message });
    } catch (err) {
      setResetStatus({ type: 'error', text: err.message || 'Gagal mengirim permintaan reset.' });
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <div className="page-login">
      <header className="navbar">
        <Link to="/" className="brand">
          <span className="brand-title">Warung</span>
          <span className="brand-divider">|</span>
          <span className="brand-subtitle">UMKM</span>
        </Link>
      </header>

      <main className="login-container">
        <div className={`card-login ${isShaking ? 'shake' : ''}`}>
          <div className="card-header">
            <h1 className="card-title">Selamat datang kembali.</h1>
            <p className="card-subtitle">Masuk ke panel pengelolaan warung Anda.</p>
          </div>

          {message && (
            <div className={`login-message msg-${message.type}`} role="alert">
              <span>{message.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="identifier">EMAIL / USERNAME BISNIS</label>
                <span className="badge-required">Wajib</span>
              </div>
              <input
                type="text"
                id="identifier"
                placeholder="farel atau nama@warunganda.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="password">KATA SANDI</label>
                <button
                  type="button"
                  className="link-forgot"
                  onClick={() => {
                    setResetEmail(identifier.includes('@') ? identifier : '');
                    setResetStatus(null);
                    setShowForgotModal(true);
                  }}
                >
                  Lupa sandi?
                </button>
              </div>
              <div className="input-password-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="btn-toggle-password"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Sembunyi' : 'Lihat'}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-login" disabled={isLoading}>
              {isLoading ? (
                <>
                  <span className="spinner" aria-hidden="true" /> Memproses...
                </>
              ) : (
                'Login →'
              )}
            </button>
          </form>

          <div className="card-footer">
            <p>
              Belum punya akun? <Link to="/register">Daftar sekarang</Link>
            </p>

            <div className="demo-login-bar">
              <button type="button" className="btn-demo-pill" onClick={handleAutoFillDemo}>
                <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
                Gunakan Akun Demo (farel / farel123)
              </button>
            </div>
          </div>
        </div>
      </main>

      {showForgotModal && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowForgotModal(false);
          }}
        >
          <div className="modal-content">
            <div className="modal-header">
              <h3>Lupa Kata Sandi?</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForgotModal(false)}
                aria-label="Tutup modal"
              >
                &times;
              </button>
            </div>
            <p style={{ fontSize: '13px', color: '#4b5563' }}>
              Masukkan email bisnis Anda untuk simulasi pemulihan kata sandi.
            </p>
            <form onSubmit={handleResetPassword}>
              <input
                type="email"
                className="modal-input"
                placeholder="nama@warunganda.com"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                required
              />
              {resetStatus && (
                <div
                  className={`login-message msg-${resetStatus.type}`}
                  style={{ marginTop: '12px', marginBottom: 0 }}
                >
                  {resetStatus.text}
                </div>
              )}
              <button type="submit" className="btn-login" style={{ marginTop: '14px' }} disabled={resetLoading}>
                {resetLoading ? 'Mengirim...' : 'Kirim Link Reset'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
