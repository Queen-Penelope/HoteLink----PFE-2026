import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Building2, PhoneCall } from 'lucide-react';

export default function SupplierUnavailable() {
  const { supplierName } = useParams();
  const navigate = useNavigate();
  const decoded = decodeURIComponent(supplierName || 'ce fournisseur');

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center px-6 relative overflow-hidden">

      {/* ── background grid ── */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      {/* ── blurred glow ── */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />

      {/* ── content ── */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full">

        {/* icon ring */}
        <div className="relative mb-10">
          <div className="w-24 h-24 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-sm">
            <Building2 size={40} className="text-white/60" />
          </div>
          <div className="absolute -top-2 -right-2 w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/40">
            <Clock size={14} className="text-white" />
          </div>
        </div>

        {/* supplier name */}
        <div className="mb-3 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm">
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">
            {decoded}
          </span>
        </div>

        {/* headline */}
        <h1 className="text-5xl md:text-6xl font-black text-white uppercase leading-none tracking-tighter mb-4">
          Actuellement
          <br />
          <span className="text-primary">indisponible</span>
        </h1>

        {/* subtext */}
        <p className="text-white/30 text-sm font-medium leading-relaxed max-w-sm mb-12">
          La réservation en ligne pour les hôtels de <strong className="text-white/50">{decoded}</strong> n'est
          pas encore disponible sur cette plateforme. Contactez-nous pour plus d'informations.
        </p>

        {/* divider */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mb-10" />

        {/* info pills */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
          {[
            { icon: Clock,      label: 'Bientôt disponible' },
            { icon: PhoneCall,  label: 'Réservation sur demande' },
            { icon: Building2,  label: decoded },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/50 text-xs font-bold uppercase tracking-wider"
            >
              <Icon size={12} />
              {label}
            </div>
          ))}
        </div>

        {/* CTA */}
        <button
          onClick={() => navigate(-1)}
          className="group flex items-center gap-3 px-8 py-4 rounded-2xl bg-white text-black font-black uppercase tracking-wider text-sm hover:bg-primary hover:text-white transition-all duration-300 shadow-lg"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Retour aux hôtels
        </button>
      </div>

      {/* ── bottom label ── */}
      <p className="absolute bottom-6 text-[10px] font-black uppercase tracking-[0.4em] text-white/10">
        Plateforme hôtelière
      </p>
    </div>
  );
}