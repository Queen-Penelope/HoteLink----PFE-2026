import React, { useState } from 'react';
import api from '../../api/api';
import toast from 'react-hot-toast';

function CreateSupplier({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', code: '', contractDate: '' });

  // ── Date Constraint Logic ────────────────────────────────────────────────
  // Get today's date in YYYY-MM-DD format
  const today = new Date();
  const maxDate = today.toISOString().split('T')[0];

  // Get the date 3 days ago
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(today.getDate() - 3);
  const minDate = threeDaysAgo.toISOString().split('T')[0];
  // ──────────────────────────────────────────────────────────────────────────

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      // Small safety check for the diva-level validation
      if (form.contractDate < minDate || form.contractDate > maxDate) {
        toast.error("La date doit être comprise entre les 3 derniers jours et aujourd'hui.");
        return;
      }

      const isoDate = new Date(form.contractDate).toISOString();
      await api.post('/admin/supliers', {
        name: form.name,
        code: form.code,
        contractDate: isoDate,
      });
      toast.success('Fournisseur créé');
      onCreated();
      onClose();
      setForm({ name: '', code: '', contractDate: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Échec de la création');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-md" onClick={onClose} />
      <div className="relative bg-white/80 backdrop-blur-2xl border border-white/40 p-10 rounded-[40px] shadow-2xl w-full max-w-md">
        
        <h2 className="text-2xl font-black uppercase tracking-tighter italic mb-1">
          Nouveau Fournisseur
        </h2>
        <p className="text-[10px] opacity-40 uppercase tracking-widest mb-8">
          Tous les champs sont obligatoires
        </p>

        <form onSubmit={handleCreate} className="space-y-5">

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest opacity-50">
              Nom du fournisseur <span className="text-error">*</span>
            </label>
            <input
              required
              className="input w-full bg-white/60 rounded-2xl font-bold border border-base-300 focus:outline-none focus:border-primary"
              placeholder="ex: Marriott International"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest opacity-50">
              Code fournisseur <span className="text-error">*</span>
            </label>
            <input
              required
              className="input w-full bg-white/60 rounded-2xl font-mono border border-base-300 focus:outline-none focus:border-primary"
              placeholder="ex: MAR-2026"
              value={form.code}
              onChange={e => setForm({ ...form, code: e.target.value })}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest opacity-50">
              Date de contrat <span className="text-error">*</span>
            </label>
            <input
              required
              type="date"
              // The magic happens here:
              min={minDate}
              max={maxDate}
              className="input w-full bg-white/60 rounded-2xl font-bold border border-base-300 focus:outline-none focus:border-primary"
              value={form.contractDate}
              onChange={e => setForm({ ...form, contractDate: e.target.value })}
            />
            <p className="text-[9px] font-bold text-primary/60 mt-1 uppercase italic">
              Sélection autorisée : {minDate} au {maxDate}
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost flex-1 rounded-2xl font-black uppercase"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1 h-14 rounded-2xl font-black uppercase shadow-lg shadow-primary/20"
            >
              Créer
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

export default CreateSupplier;