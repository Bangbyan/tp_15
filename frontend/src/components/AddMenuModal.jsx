import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import AiDraftPanel from './AiDraftPanel';

const INITIAL_FORM = {
  title: '',
  price: '',
  stock: '',
  category: 'Makanan',
  description: ''
};

export default function AddMenuModal({ isOpen, onClose, onMenuSaved }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [draftMeta, setDraftMeta] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(INITIAL_FORM);
      setDraftMeta(null);
      setFormError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isFieldFallback = (fieldName) =>
    Boolean(draftMeta && draftMeta.fallbackFields && draftMeta.fallbackFields.includes(fieldName));

  function getFieldClass(fieldName) {
    if (!draftMeta) return '';
    return isFieldFallback(fieldName) ? 'input-fallback-highlight' : 'input-draft-highlight';
  }

  function renderFieldBadge(fieldName) {
    if (!draftMeta) return null;
    if (isFieldFallback(fieldName)) {
      return <span className="draft-field-badge draft-field-badge-fallback">Fallback</span>;
    }
    return <span className="draft-field-badge">Draf AI</span>;
  }

  function handleDraftReceived(draft, normalization) {
    setForm({
      title: draft.title || '',
      price: String(draft.price ?? ''),
      stock: String(draft.stock ?? ''),
      category: draft.category || 'Makanan',
      description: draft.description || ''
    });
    setDraftMeta(normalization);
    setFormError('');
  }

  function handleClearDraft() {
    setForm(INITIAL_FORM);
    setDraftMeta(null);
    setFormError('');
  }

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (formError) setFormError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const payload = {
      title: form.title.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      category: form.category,
      description: form.description.trim(),
      source: draftMeta ? 'ai_draft' : 'manual'
    };

    if (payload.title.length < 2) {
      setFormError('Nama menu minimal 2 karakter.');
      return;
    }
    if (!Number.isFinite(payload.price) || payload.price < 1000) {
      setFormError('Harga minimal Rp 1.000.');
      return;
    }
    if (!Number.isFinite(payload.stock) || payload.stock < 0) {
      setFormError('Stok tidak boleh negatif.');
      return;
    }

    setIsSaving(true);
    setFormError('');

    try {
      const data = await api.createMenu(payload);
      onMenuSaved(data.item);
      onClose();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan menu ke server.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="addMenuModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div className="modal-content modal-menu-content">
        <div className="modal-header">
          <h3 id="addMenuModalTitle">Tambah Menu Baru ke Warung</h3>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Tutup modal"
            disabled={isSaving}
          >
            &times;
          </button>
        </div>

        <AiDraftPanel
          onDraftReceived={handleDraftReceived}
          onClearDraft={handleClearDraft}
          hasDraft={Boolean(draftMeta)}
        />

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-control">
            <label htmlFor="newMenuTitle">
              NAMA MENU / PRODUK {renderFieldBadge('title')}
            </label>
            <input
              id="newMenuTitle"
              type="text"
              className={getFieldClass('title')}
              placeholder="Contoh: Nasi Goreng Spesial"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              required
            />
          </div>

          <div className="form-grid-2">
            <div className="form-control">
              <label htmlFor="newMenuPrice">
                HARGA (RP) {renderFieldBadge('price')}
              </label>
              <input
                id="newMenuPrice"
                type="number"
                className={getFieldClass('price')}
                placeholder="15000"
                min={1000}
                max={10000000}
                value={form.price}
                onChange={(e) => handleChange('price', e.target.value)}
                required
              />
            </div>

            <div className="form-control">
              <label htmlFor="newMenuStock">
                STOK AWAL {renderFieldBadge('stock')}
              </label>
              <input
                id="newMenuStock"
                type="number"
                className={getFieldClass('stock')}
                placeholder="20"
                min={0}
                max={1000}
                value={form.stock}
                onChange={(e) => handleChange('stock', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-control">
            <label htmlFor="newMenuCategory">
              KATEGORI {renderFieldBadge('category')}
            </label>
            <select
              id="newMenuCategory"
              className={getFieldClass('category')}
              value={form.category}
              onChange={(e) => handleChange('category', e.target.value)}
            >
              <option value="Makanan">Makanan</option>
              <option value="Minuman">Minuman</option>
              <option value="Camilan">Camilan</option>
              <option value="Bahan Baku">Bahan Baku</option>
            </select>
          </div>

          <div className="form-control">
            <label htmlFor="newMenuDesc">
              DESKRIPSI SINGKAT {renderFieldBadge('description')}
            </label>
            <textarea
              id="newMenuDesc"
              rows={2}
              maxLength={240}
              className={getFieldClass('description')}
              placeholder="Komposisi atau catatan rasa..."
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
            />
          </div>

          {formError && (
            <div className="login-message msg-error" role="alert">
              <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {draftMeta && (
            <div className="hitl-confirm-note">
              <i className="fa-solid fa-user-check" aria-hidden="true" style={{ marginTop: '2px', color: '#2563eb' }} />
              <span>
                <strong>Periksa sebelum menyimpan:</strong> Kolom di atas saat ini masih berupa{' '}
                <em>draf</em>. Anda bebas mengubah nilai apa pun lalu klik{' '}
                <strong>Konfirmasi &amp; Simpan Menu</strong> untuk menyimpan ke database.
              </span>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose} disabled={isSaving}>
              Batal
            </button>
            <button type="submit" className="btn-submit-modal" disabled={isSaving}>
              {isSaving ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Menyimpan...
                </>
              ) : draftMeta ? (
                <>
                  <i className="fa-solid fa-check-double" aria-hidden="true" />
                  Konfirmasi &amp; Simpan Menu
                </>
              ) : (
                'Simpan ke Menu'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
