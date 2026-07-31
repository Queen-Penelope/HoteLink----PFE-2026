import React, { useState, useRef } from 'react';
import { UploadCloud, Loader2, ChevronDown, Hotel, BedDouble } from 'lucide-react';
import api from '../api/api';
import toast from 'react-hot-toast';

const MODES = [
  {
    key: 'hotels',
    label: 'Hôtels',
    endpoint: (id) => `/admin/supliers/${id}/import`,
    icon: Hotel,
    accept: '.csv, .xlsx, .xls, .json, .xml',
  },
  {
    key: 'rooms',
    label: 'Chambres',
    endpoint: (id) => `/admin/supliers/${id}/import-rooms`,
    icon: BedDouble,
    accept: '.csv',
  },
];

function UploadInSupplier({ supplierId, onUploadSuccess }) {
  const [uploading, setUploading] = useState(false);
  const [mode, setMode] = useState(MODES[0]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const fileInputRef = useRef(null);

  const handleModeSelect = (m) => {
    setMode(m);
    setDropdownOpen(false);
    // trigger file picker after mode is set
    setTimeout(() => fileInputRef.current?.click(), 50);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    const tid = toast.loading(`Import ${mode.label} en cours...`);

    try {
      const res = await api.post(mode.endpoint(supplierId), formData, {
        headers: { 'Content-Type': undefined },
      });

      toast.dismiss(tid);

      const {
        inserted_count = 0,
        duplicate_count = 0,
        unmatched_count,
      } = res.data;

      toast(
        <div style={{ lineHeight: '1.8', fontSize: 13 }}>
          <div style={{ fontWeight: 900, marginBottom: 4 }}>
            {mode.label} importés ✅
          </div>
          <div>Insérés : <b>{inserted_count.toLocaleString('fr-FR')}</b></div>
          <div>Doublons : <b>{duplicate_count.toLocaleString('fr-FR')}</b></div>
          {unmatched_count !== undefined && (
            <div>Non trouvés : <b>{unmatched_count.toLocaleString('fr-FR')}</b></div>
          )}
        </div>,
        { duration: 6000 }
      );

      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      console.error('UPLOAD ERROR:', err.response?.data);
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Upload échoué';
      toast.error(msg, { id: tid });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="relative flex items-center">
      {/* hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept={mode.accept}
        onChange={handleFileUpload}
        disabled={uploading}
      />

      {/* Main upload button */}
      <button
        disabled={uploading}
        onClick={() => fileInputRef.current?.click()}
        className={`btn btn-primary h-12 rounded-l-xl rounded-r-none px-6 font-black uppercase tracking-widest text-[10px] shadow-lg shadow-primary/20 border-r border-primary-focus ${
          uploading ? 'opacity-60 pointer-events-none' : ''
        }`}
      >
        {uploading ? (
          <div className="flex items-center gap-2">
            <Loader2 className="animate-spin" size={14} />
            <span>Processing...</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <UploadCloud size={14} />
            <span>Upload {mode.label}</span>
          </div>
        )}
      </button>

      {/* Dropdown toggle */}
      <div className="relative">
        <button
          disabled={uploading}
          onClick={() => setDropdownOpen((o) => !o)}
          className="btn btn-primary h-12 rounded-l-none rounded-r-xl px-3 shadow-lg shadow-primary/20"
        >
          <ChevronDown
            size={14}
            className={`transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {dropdownOpen && (
          <>
            {/* backdrop */}
            <div
              className="fixed inset-0 z-10"
              onClick={() => setDropdownOpen(false)}
            />
            <div className="absolute right-0 top-full mt-2 z-20 bg-white border border-base-200 rounded-2xl shadow-xl overflow-hidden min-w-[160px]">
              {MODES.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.key}
                    onClick={() => handleModeSelect(m)}
                    className={`w-full flex items-center gap-3 px-5 py-3 text-left text-xs font-black uppercase tracking-widest transition-colors hover:bg-base-100 ${
                      mode.key === m.key ? 'text-primary' : 'opacity-60'
                    }`}
                  >
                    <Icon size={14} />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default UploadInSupplier;