import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import '../styles/landing.css';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [serverStatus, setServerStatus] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadLandingData() {
      try {
        await api.health();
        if (active) setServerStatus('online');
      } catch {
        if (active) setServerStatus('offline');
        return;
      }

      try {
        const summary = await api.getStatsSummary();
        if (active) setStats(summary);
      } catch {
        // Biarkan statistik tersembunyi bila gagal dimuat
      }
    }

    loadLandingData();
    return () => {
      active = false;
    };
  }, []);

  const badgeClass =
    serverStatus === 'online'
      ? 'landing-status-badge status-online'
      : serverStatus === 'offline'
      ? 'landing-status-badge status-offline'
      : 'landing-status-badge';

  const statusText =
    serverStatus === 'online'
      ? 'Server Backend Online'
      : serverStatus === 'offline'
      ? 'Backend Offline'
      : 'Menghubungkan server...';

  return (
    <div className="page-landing">
      <header className="navbar">
        <Link to="/" className="navbar-brand">
          <span className="brand-name">Warung</span>
          <span className="brand-divider" />
          <span className="brand-category">UMKM</span>
        </Link>

        <div className={badgeClass} role="status" aria-live="polite">
          <span className="status-indicator-dot" aria-hidden="true" />
          <span>{statusText}</span>
        </div>
      </header>

      <main className="main-container">
        <section className="welcome-section">
          {isAuthenticated && user && (
            <div className="user-welcome-pill">
              👋 Sesi aktif: <strong>{user.name}</strong>
            </div>
          )}

          <h1>
            Kelola warung,
            <br />
            mulai dari sini.
          </h1>

          <p>
            Masuk untuk mengelola menu, stok, dan pesanan — kini dilengkapi{' '}
            <strong>Asisten AI</strong> untuk menyusun draf menu otomatis dengan konfirmasi aman
            (<em>human-in-the-loop</em>).
          </p>

          <div className="button-group">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary">
                Buka Dashboard <span aria-hidden="true">&rarr;</span>
              </Link>
            ) : (
              <Link to="/login" className="btn btn-primary">
                Masuk <span aria-hidden="true">&rarr;</span>
              </Link>
            )}

            <Link to="/register" className="btn btn-outline">
              Daftar Akun Baru
            </Link>
          </div>

          {stats && (
            <>
              <div className="landing-stats-teaser">
                <div className="teaser-item">
                  <span className="teaser-number">{stats.menuCount}</span>
                  <span className="teaser-desc">Menu Tersedia</span>
                </div>
                <div className="teaser-divider" />
                <div className="teaser-item">
                  <span className="teaser-number">{stats.partnerCount}</span>
                  <span className="teaser-desc">Mitra Terdaftar</span>
                </div>
              </div>

              <div className="ai-status-pill">
                <i className="fa-solid fa-robot" aria-hidden="true" />
                <span>
                  Asisten AI ({stats.aiProvider}):{' '}
                  {stats.aiConfigured ? 'API key terpasang di backend' : 'API key belum diisi di backend/.env'}
                </span>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
