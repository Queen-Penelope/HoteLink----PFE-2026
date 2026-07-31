import React from "react";
import { Link } from "react-router-dom";
import { Building2, Mail, Phone, ArrowRight } from "lucide-react";
import { FaFacebook, FaInstagram, FaLinkedinIn } from "react-icons/fa";

export default function Footer() {
  return (
    <footer className="text-white pt-14 border-t border-white/5"
      style={{ background: 'linear-gradient(180deg, oklch(18% 0.03 265) 0%, oklch(14% 0.02 265) 100%)' }}>

      <div className="container mx-auto px-8 grid grid-cols-1 md:grid-cols-3 gap-12 pb-12">

        {/* Brand */}
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="bg-primary/20 border border-primary/30 p-2.5 rounded-xl">
              <Building2 size={22} className="text-primary" />
            </div>
            <span className="text-2xl font-black tracking-tight">
              Hote<span className="text-primary">Link</span>
            </span>
          </div>
          <p className="text-sm text-white/45 leading-relaxed">
            La plateforme leader pour la gestion hôtelière et la réservation en ligne.
            Connectez votre agence et boostez votre visibilité.
          </p>
          <div className="flex gap-3 mt-1">
            {[
              { href: "https://www.facebook.com/BoosterBC", Icon: FaFacebook },
              { href: "https://www.instagram.com/boosterbc_/", Icon: FaInstagram },
              { href: "https://www.linkedin.com/company/booster-bc/", Icon: FaLinkedinIn },
            ].map(({ href, Icon }) => (
              <a key={href} href={href} target="_blank" rel="noreferrer"
                className="w-9 h-9 rounded-xl bg-white/8 border border-white/10 flex items-center justify-center text-white/50 hover:bg-primary hover:text-white hover:border-primary transition-all duration-200">
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        {/* Navigation */}
        <div>
          <h3 className="text-xs font-black uppercase tracking-widest text-primary mb-5">Navigation</h3>
          <div className="flex flex-col gap-2.5">
            {[
              { to: "/", label: "Marketplace" },
              { to: "/register?type=AGENCY", label: "Devenir Partenaire" },
              { to: "/login", label: "Espace Membre" },
            ].map(({ to, label }) => (
              <Link key={to} to={to}
                className="flex items-center gap-2 text-sm text-white/45 hover:text-white transition-colors group">
                <ArrowRight size={12} className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* Contact */}
        <div>
          <h3 className="text-xs font-black uppercase tracking-widest text-primary mb-5">Contact</h3>
          <div className="flex flex-col gap-4 text-sm text-white/45">
            <div className="flex items-start gap-3">
              <Phone size={16} className="text-primary mt-0.5 shrink-0" />
              <div className="flex flex-col gap-0.5">
                <span>+216 25 237 337</span>
                <span>+216 50 270 270</span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail size={16} className="text-primary mt-0.5 shrink-0" />
              <div className="flex flex-col gap-0.5">
                <span>contact@hotelink.com</span>
                <span>support@hotelink.com</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-white/8 py-5 px-8">
        <div className="container mx-auto flex flex-col md:flex-row justify-between items-center gap-2 text-xs text-white/25">
          <p>© {new Date().getFullYear()} Tous droits réservés — <span className="text-primary">HoteLink</span></p>
          <p className="hidden md:block">Plateforme de gestion hôtelière</p>
        </div>
      </div>
    </footer>
  );
}