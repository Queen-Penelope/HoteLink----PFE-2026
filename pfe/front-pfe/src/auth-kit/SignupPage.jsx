import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import api from "../api/api";
import toast from "react-hot-toast";
import countries from "world-countries";
import {
  User, Mail, Phone, Lock, Globe, MapPin, Eye, EyeOff,
  ArrowLeft, Building2, ChevronDown, Hash, Percent,
  CalendarDays, NotebookPen, Clock, ArrowRight, HourglassIcon,
} from "lucide-react";

const GOUVERNORATS = [
  "Ariana", "Béja", "Ben Arous", "Bizerte", "Gabès", "Gafsa",
  "Jendouba", "Kairouan", "Kasserine", "Kébili", "Kef", "Mahdia",
  "Manouba", "Médenine", "Monastir", "Nabeul", "Sfax", "Sidi Bouzid",
  "Siliana", "Sousse", "Tataouine", "Tozeur", "Tunis", "Zaghouan",
];

export default function SignupPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  const typeFromUrl = searchParams.get("type") || "USER";
  const [role, setRole] = useState(typeFromUrl);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [step, setStep] = useState(1);
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const countryData = countries
    .map((c) => ({ name: c.name.common, emoji: c.flag, code: c.cca2 }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const [form, setForm] = useState({
    name: "", email: "", phone: "", password: "", confirmedPassword: "",
    country: "", countryEmoji: "", city: "",
  });

  const [contract, setContract] = useState({
    patente: "", platformFeePercent: "", startDate: "", endDate: "", notes: "",
  });

  const isAgency = role === "AGENCY";

  useEffect(() => {
    if (typeFromUrl) setRole(typeFromUrl);
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [typeFromUrl]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleContractChange = (e) => setContract({ ...contract, [e.target.name]: e.target.value });

  const validateStep1 = () => {
    if (!form.name || !form.email || !form.country || !form.password) {
      toast.error("Veuillez remplir les champs obligatoires");
      return false;
    }
    if (form.password !== form.confirmedPassword) {
      toast.error("Les mots de passe ne correspondent pas");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!contract.patente.trim()) { toast.error("Numéro de patente requis"); return false; }
    if (!contract.platformFeePercent) { toast.error("Commission requise"); return false; }
    if (Number(contract.platformFeePercent) < 0 || Number(contract.platformFeePercent) > 100) {
      toast.error("La commission doit être entre 0 et 100"); return false;
    }
    if (!contract.startDate) { toast.error("Date de début requise"); return false; }
    if (!contract.endDate) { toast.error("Date de fin requise"); return false; }
    if (new Date(contract.endDate) <= new Date(contract.startDate)) {
      toast.error("La date de fin doit être après la date de début"); return false;
    }
    return true;
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    if (validateStep1()) setStep(2);
  };

  const handleAgencySubmit = async (e) => {
    e.preventDefault();
    if (!validateStep2()) return;
    setLoading(true);
    try {
      const { confirmedPassword, countryEmoji, ...userData } = form;
      await api.post("/users/register-agency", {
        name: userData.name,
        email: userData.email,
        password: userData.password,
        phone: userData.phone ? Number(userData.phone) : undefined,
        country: userData.country,
        city: userData.city || undefined,
        contract: {
          patente: contract.patente.trim(),
          platformFeePercent: Number(contract.platformFeePercent),
          startDate: contract.startDate,
          endDate: contract.endDate,
          notes: contract.notes.trim() || undefined,
        },
      });
      setSubmitted(true);
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur lors de l'inscription");
    } finally {
      setLoading(false);
    }
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep1()) return;
    setLoading(true);
    try {
      const { confirmedPassword, countryEmoji, ...userData } = form;
      await api.post("/auth/register", {
        ...userData,
        role: "USER",
        phone: userData.phone ? Number(userData.phone) : undefined,
      });
      toast.success("Compte créé !");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur lors de l'inscription");
    } finally {
      setLoading(false);
    }
  };

  const filteredCountries = countryData.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (submitted) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
        <div className="card w-full max-w-lg bg-base-100 shadow-2xl border border-base-300">
          <div className="card-body items-center text-center gap-6 p-12">
            <div className="w-24 h-24 bg-warning/10 rounded-full flex items-center justify-center">
              <HourglassIcon size={48} className="text-warning animate-pulse" />
            </div>
            <div>
              <h2 className="text-2xl font-black uppercase tracking-widest mb-3">
                Dossier soumis !
              </h2>
              <p className="text-base-content/60 leading-relaxed">
                Votre dossier est en cours de vérification par notre équipe.
                Ce processus prend généralement <strong>24 à 48h ouvrables</strong>.
              </p>
            </div>

            <div className="w-full space-y-3">
              {[
                { icon: "✅", label: "Compte créé", done: true },
                { icon: "✅", label: "Dossier contractuel soumis", done: true },
                { icon: "⏳", label: "Validation par l'admin", done: false },
                { icon: "🔒", label: "Connexion disponible après validation", done: false },
              ].map((s, i) => (
                <div key={i} className={`flex items-center gap-3 p-3 rounded-xl text-sm font-medium ${s.done ? "bg-success/10 text-success" : "bg-base-200 text-base-content/40"}`}>
                  <span className="text-lg">{s.icon}</span>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>

            <div className="alert bg-info/10 border border-info/30 text-sm w-full">
              <Mail size={16} className="text-info shrink-0" />
              <span className="text-base-content/70">
                Un email de confirmation a été envoyé à <strong>{form.email}</strong>.
                Vous serez notifié par email dès que votre compte sera activé.
              </span>
            </div>

            <Link to="/" className="btn btn-ghost w-full font-bold">
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center p-4 py-12 font-sans">
      <style>{`
        input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}</style>

      <div className="card w-full max-w-4xl bg-base-100 shadow-2xl flex flex-col md:flex-row overflow-hidden border border-base-300">

        {/* LEFT PANEL */}
        <div className="md:w-1/3 bg-primary p-10 text-primary-content flex flex-col justify-between items-center text-center">
          <div className="w-full">
            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-md">
              {isAgency ? <Building2 size={40} /> : <User size={40} />}
            </div>
            <h2 className="text-3xl font-black tracking-tight italic">Hote<span className="text-white">Link</span></h2>
            <p className="mt-4 text-sm opacity-90 leading-relaxed italic">
              {isAgency ? "Créez votre espace agence." : "Planifiez vos voyages et gérez vos réservations."}
            </p>

            {isAgency && (
              <div className="mt-8 w-full text-left space-y-3">
                {[
                  { n: 1, label: "Informations du compte" },
                  { n: 2, label: "Dossier contractuel" },
                  { n: 3, label: "Validation admin" },
                  { n: 4, label: "Connexion" },
                ].map(({ n, label }) => (
                  <div
                    key={n}
                    className={`flex items-center gap-3 text-sm transition-all ${
                      step === n ? "opacity-100" : n < step ? "opacity-60" : "opacity-30"
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
                      step === n ? "bg-white text-primary" : n < step ? "bg-white/40 text-white" : "bg-white/10 text-white/50"
                    }`}>
                      {n < step ? "✓" : n}
                    </div>
                    <span className={`font-bold ${step === n ? "text-white" : ""}`}>{label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <Link to="/" className="btn btn-ghost btn-sm gap-2 text-white/70 hover:text-white mt-8">
            <ArrowLeft size={16} /> Accueil
          </Link>
        </div>

        {/* RIGHT PANEL */}
        <div className="card-body md:w-2/3 p-8 lg:p-12">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-widest text-base-content/80">
                {isAgency ? (step === 1 ? "Votre compte" : "Votre dossier") : "Espace Voyageur"}
              </h2>
              {isAgency && (
                <p className="text-xs text-base-content/40 mt-1 font-medium uppercase tracking-widest">
                  Étape {step} sur 2
                </p>
              )}
            </div>
            <div className="badge badge-primary font-bold px-4 py-3 shadow-md">{role}</div>
          </div>

          {/* Role toggle — only step 1 */}
          {step === 1 && (
            <div className="flex justify-center items-center gap-12 mb-10 border-b border-base-200">
              <button
                type="button" onClick={() => setRole("USER")}
                className={`pb-4 text-xs font-black tracking-[0.2em] uppercase transition-all duration-300 border-b-2 ${!isAgency ? "text-primary border-primary scale-110" : "text-base-content/20 border-transparent hover:text-base-content/40"}`}
              >
                Compte Voyageur
              </button>
              <button
                type="button" onClick={() => setRole("AGENCY")}
                className={`pb-4 text-xs font-black tracking-[0.2em] uppercase transition-all duration-300 border-b-2 ${isAgency ? "text-primary border-primary scale-110" : "text-base-content/20 border-transparent hover:text-base-content/40"}`}
              >
                Compte Agence
              </button>
            </div>
          )}

          {/* ── STEP 1 ──────────────────────────────────────────────────────── */}
          {step === 1 && (
            <form onSubmit={isAgency ? handleNextStep : handleUserSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div className="form-control md:col-span-2">
                <label className="label-text font-bold mb-2">
                  {isAgency ? "Nom de l'agence / Raison sociale" : "Nom et Prénom"} <span className="text-error">*</span>
                </label>
                <div className="relative group">
                  <span className="absolute inset-y-0 left-3 flex items-center text-base-content/30 group-focus-within:text-primary transition-colors">
                    {isAgency ? <Building2 size={18} /> : <User size={18} />}
                  </span>
                  <input
                    name="name" type="text"
                    placeholder={isAgency ? "Ex: Agence Horizon" : "Ex:  John Doe "}
                    className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium"
                    value={form.name} onChange={handleChange} required
                  />
                </div>
              </div>

              <div className="form-control">
                <label className="label-text font-bold mb-2">Email <span className="text-error">*</span></label>
                <div className="relative group">
                  <Mail size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                  <input
                    name="email" type="email" placeholder="mail@example.com"
                    className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium"
                    value={form.email} onChange={handleChange} required
                  />
                </div>
              </div>

              <div className="form-control">
                <label className="label-text font-bold mb-2">Téléphone</label>
                <div className="relative group">
                  <Phone size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                  <input
                    name="phone" type="number" placeholder="+216 ..."
                    className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium"
                    value={form.phone} onChange={handleChange}
                  />
                </div>
              </div>

              {/* ── PAYS (USER) / GOUVERNORAT (AGENCY) ── */}
              {!isAgency ? (
                // USER: country picker with world-countries
                <div className="form-control relative" ref={dropdownRef}>
                  <label className="label-text font-bold mb-2">Pays <span className="text-error">*</span></label>
                  <div
                    className={`flex items-center input input-bordered bg-base-200 cursor-pointer transition-all ${isOpen ? "ring-1 ring-primary border-primary bg-base-100" : ""}`}
                    onClick={() => setIsOpen(!isOpen)}
                  >
                    <Globe size={18} className={`mr-3 ${isOpen ? "text-primary" : "opacity-30"}`} />
                    <span className={`flex-grow font-medium ${!form.country ? "opacity-40" : ""}`}>
                      {form.countryEmoji} {form.country || "Sélectionner..."}
                    </span>
                    <ChevronDown size={18} className={`transition-transform duration-300 ${isOpen ? "rotate-180 text-primary" : "opacity-30"}`} />
                  </div>
                  {isOpen && (
                    <div className="absolute top-[85px] left-0 w-full bg-base-100 shadow-2xl rounded-xl border border-base-300 z-[100] overflow-hidden">
                      <div className="p-2 border-b border-base-200">
                        <input autoFocus type="text" placeholder="Rechercher..." className="input input-sm w-full bg-base-200" onChange={(e) => setSearchTerm(e.target.value)} />
                      </div>
                      <div className="max-h-60 overflow-y-auto custom-scrollbar">
                        {filteredCountries.map((c) => (
                          <div
                            key={c.code}
                            className="flex items-center px-4 py-3 hover:bg-primary hover:text-primary-content cursor-pointer text-sm font-medium transition-colors"
                            onClick={() => { setForm({ ...form, country: c.name, countryEmoji: c.emoji }); setIsOpen(false); }}
                          >
                            <span className="text-lg mr-3">{c.emoji}</span>{c.name}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                // AGENCY: gouvernorat dropdown (24 gouvernorats de Tunisie)
                <div className="form-control">
                  <label className="label-text font-bold mb-2">Gouvernorat <span className="text-error">*</span></label>
                  <div className="relative group">
                    <MapPin size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors pointer-events-none" />
                    <ChevronDown size={18} className="absolute right-3 top-3 opacity-30 pointer-events-none" />
                    <select
                      name="country"
                      className="select select-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium appearance-none"
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value, countryEmoji: "" })}
                      required
                    >
                      <option value="" disabled>Sélectionner...</option>
                      {GOUVERNORATS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="form-control">
                <label className="label-text font-bold mb-2">Ville</label>
                <div className="relative group">
                  <MapPin size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                  <input
                    name="city" type="text" placeholder="Ex: Tunis"
                    className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 font-medium"
                    value={form.city} onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-control">
                <label className="label-text font-bold mb-2">Mot de passe <span className="text-error">*</span></label>
                <div className="relative group">
                  <Lock size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                  <input
                    name="password" type={showPassword ? "text" : "password"}
                    className="input input-bordered w-full pl-10 pr-10 bg-base-200 focus:bg-base-100 transition-all"
                    value={form.password} onChange={handleChange} required
                  />
                  <button type="button" className="absolute right-3 top-3 opacity-30 hover:opacity-100 transition-opacity" onClick={() => setShowPassword((v) => !v)}>
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className="form-control">
                <label className="label-text font-bold mb-2">Confirmation <span className="text-error">*</span></label>
                <div className="relative group">
                  <input
                    name="confirmedPassword" type={showConfirmPassword ? "text" : "password"}
                    className="input input-bordered w-full pl-4 pr-10 bg-base-200 focus:bg-base-100 transition-all"
                    value={form.confirmedPassword} onChange={handleChange} required
                  />
                  <button type="button" className="absolute right-3 top-3 opacity-30 hover:opacity-100 transition-opacity" onClick={() => setShowConfirmPassword((v) => !v)}>
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className="md:col-span-2 mt-4">
                <button
                  type="submit"
                  className={`btn btn-primary w-full text-lg font-black uppercase tracking-widest shadow-lg ${loading ? "loading" : ""}`}
                  disabled={loading}
                >
                  {isAgency
                    ? <span className="flex items-center gap-2">Étape suivante <ArrowRight size={18} /></span>
                    : "S'inscrire"
                  }
                </button>
                <div className="mt-6 text-center">
                  <p className="text-sm text-base-content/60 font-medium">
                    Déjà un compte ?{" "}
                    <Link to="/login" className="text-primary font-bold underline underline-offset-4 hover:text-primary/80 transition-all">
                      Connectez-vous ici
                    </Link>
                  </p>
                </div>
              </div>

            </form>
          )}

          {/* ── STEP 2 ──────────────────────────────────────────────────────── */}
          {step === 2 && (
            <form onSubmit={handleAgencySubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div className="form-control md:col-span-2">
                <label className="label-text font-bold mb-2">
                  Numéro de patente <span className="text-error">*</span>
                </label>
                <div className="relative group">
                  <Hash size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                  <input
                    name="patente" type="text" placeholder="Ex: 12345678/A/M/000"
                    className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-mono font-medium tracking-widest"
                    value={contract.patente} onChange={handleContractChange}
                  />
                </div>
                <p className="text-xs text-base-content/40 mt-1">Votre numéro de patente figure sur votre registre de commerce.</p>
              </div>

              <div className="form-control md:col-span-2">
                <label className="label-text font-bold mb-2">
                  Commission plateforme (%) <span className="text-error">*</span>
                </label>
                <div className="relative group">
                  <Percent size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                  <input
                    name="platformFeePercent" type="number"
                    min="0" max="100" step="0.1" placeholder="Ex: 10"
                    className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium"
                    value={contract.platformFeePercent} onChange={handleContractChange}
                  />
                </div>
                <p className="text-xs text-base-content/40 mt-1">Pourcentage de commission prélevé sur chaque réservation.</p>
              </div>

              <div className="form-control">
                <label className="label-text font-bold mb-2">Date de début <span className="text-error">*</span></label>
                <div className="relative group">
                  <CalendarDays size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                  <input
                    name="startDate" type="date"
                    className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium"
                    value={contract.startDate} onChange={handleContractChange}
                  />
                </div>
              </div>

              <div className="form-control">
                <label className="label-text font-bold mb-2">Date de fin <span className="text-error">*</span></label>
                <div className="relative group">
                  <CalendarDays size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                  <input
                    name="endDate" type="date"
                    min={contract.startDate || undefined}
                    className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium"
                    value={contract.endDate} onChange={handleContractChange}
                  />
                </div>
              </div>

              <div className="form-control md:col-span-2">
                <label className="label-text font-bold mb-2">
                  Notes <span className="text-base-content/30 font-normal text-xs">(optionnel)</span>
                </label>
                <div className="relative group">
                  <NotebookPen size={18} className="absolute top-3 left-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                  <textarea
                    name="notes"
                    placeholder="Informations complémentaires, conditions particulières..."
                    className="textarea textarea-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium min-h-[90px] resize-none"
                    value={contract.notes} onChange={handleContractChange}
                  />
                </div>
              </div>

              <div className="md:col-span-2 alert bg-base-200 border border-base-300 text-sm">
                <Clock size={16} className="shrink-0 text-primary" />
                <div>
                  <p className="font-bold text-base-content/70">Que se passe-t-il ensuite ?</p>
                  <p className="text-base-content/50 mt-1">
                    Notre équipe vérifie votre dossier sous <strong>24–48h ouvrables</strong>.
                    Vous recevrez un email dès l'activation de votre espace.
                  </p>
                </div>
              </div>

              <div className="md:col-span-2 flex gap-3">
                <button
                  type="button"
                  className="btn btn-ghost font-black uppercase tracking-widest"
                  onClick={() => setStep(1)}
                  disabled={loading}
                >
                  <ArrowLeft size={16} /> Retour
                </button>
                <button
                  type="submit"
                  className={`btn btn-primary flex-1 text-lg font-black uppercase tracking-widest shadow-lg ${loading ? "loading" : ""}`}
                  disabled={loading}
                >
                  Soumettre mon dossier
                </button>
              </div>

            </form>
          )}

        </div>
      </div>
    </div>
  );
}