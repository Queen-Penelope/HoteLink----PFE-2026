import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";
import toast from "react-hot-toast";
import {
  FileText, Hash, ArrowLeft, CheckCircle,
  Clock, Percent, CalendarDays, NotebookPen,
} from "lucide-react";

export default function ContractPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    patente: "",
    platformFeePercent: "",
    startDate: "",
    endDate: "",
    notes: "",
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    if (!form.patente.trim()) { toast.error("Numéro de patente requis"); return false; }
    if (!form.platformFeePercent) { toast.error("Commission requise"); return false; }
    if (Number(form.platformFeePercent) < 0 || Number(form.platformFeePercent) > 100) {
      toast.error("La commission doit être entre 0 et 100"); return false;
    }
    if (!form.startDate) { toast.error("Date de début requise"); return false; }
    if (!form.endDate) { toast.error("Date de fin requise"); return false; }
    if (new Date(form.endDate) <= new Date(form.startDate)) {
      toast.error("La date de fin doit être après la date de début"); return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    // Token is set in localStorage by the login page — no race condition
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Vous devez être connecté pour soumettre un dossier.");
      navigate("/login");
      return;
    }

    setLoading(true);
    try {
      await api.post(
        "/contracts",
        {
          patente: form.patente.trim(),
          platformFeePercent: Number(form.platformFeePercent),
          startDate: form.startDate,
          endDate: form.endDate,
          notes: form.notes.trim() || undefined,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSubmitted(true);
    } catch (err) {
      const msg = err.response?.data?.message;
      if (err.response?.status === 401) {
        toast.error("Session expirée. Veuillez vous reconnecter.");
        navigate("/login");
      } else {
        toast.error(msg || "Une erreur est survenue");
      }
    } finally {
      setLoading(false);
    }
  };

  // ─── Success screen ───────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
        <div className="card w-full max-w-lg bg-base-100 shadow-2xl border border-base-300">
          <div className="card-body items-center text-center gap-6 p-12">
            <div className="w-24 h-24 bg-success/10 rounded-full flex items-center justify-center">
              <CheckCircle size={52} className="text-success" />
            </div>
            <div>
              <h2 className="text-2xl font-black uppercase tracking-widest mb-3">Dossier soumis !</h2>
              <p className="text-base-content/60 leading-relaxed">
                Notre équipe va vérifier votre dossier sous <strong>24 à 48h</strong>.
                Vous recevrez un email dès que votre espace sera activé.
              </p>
            </div>
            <div className="alert bg-warning/10 border border-warning/30 text-sm w-full">
              <Clock size={16} className="text-warning shrink-0" />
              <span className="text-base-content/70">Un email de confirmation vient de vous être envoyé.</span>
            </div>
            <Link to="/login" className="btn btn-primary w-full font-black uppercase tracking-widest">
              Retour à la connexion
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── Form ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center p-4 py-12">
      <div className="card w-full max-w-4xl bg-base-100 shadow-2xl flex flex-col md:flex-row overflow-hidden border border-base-300">

        {/* Left branding panel */}
        <div className="md:w-1/3 bg-primary p-10 text-primary-content flex flex-col justify-between items-center text-center">
          <div>
            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <FileText size={40} />
            </div>
            <h2 className="text-3xl font-black tracking-tight italic">
              Booster <span className="text-white">bc</span>
            </h2>
            <p className="mt-4 text-sm opacity-90 leading-relaxed italic">
              Finalisez votre inscription en soumettant votre dossier contractuel.
            </p>
            <div className="mt-6 bg-white/10 rounded-xl p-4 text-left text-xs leading-relaxed space-y-1">
              <p className="font-black uppercase tracking-widest mb-2 text-center">À savoir</p>
              <p>• Votre patente doit être valide</p>
              <p>• La commission est négociable</p>
              <p>• Validation sous 24–48h ouvrables</p>
              <p>• Email de confirmation envoyé</p>
            </div>
          </div>
          <Link to="/" className="btn btn-ghost btn-sm gap-2 text-white/70 hover:text-white">
            <ArrowLeft size={16} /> Accueil
          </Link>
        </div>

        {/* Right form panel */}
        <div className="card-body md:w-2/3 p-8 lg:p-12">
          <div className="mb-8">
            <div className="badge badge-warning badge-lg font-bold mb-4 gap-2">
              <Clock size={14} /> Dossier contractuel
            </div>
            <h2 className="text-2xl font-black uppercase tracking-widest text-base-content/80">
              Informations contractuelles
            </h2>
            <p className="text-sm text-base-content/50 mt-2 leading-relaxed">
              Ces informations seront vérifiées par notre équipe avant l'activation de votre espace agence.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Patente */}
            <div className="form-control md:col-span-2">
              <label className="label-text font-bold mb-2">
                Numéro de patente <span className="text-error">*</span>
              </label>
              <div className="relative group">
                <Hash size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                <input
                  name="patente" type="text"
                  placeholder="Ex: 12345678/A/M/000"
                  className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-mono font-medium tracking-widest"
                  value={form.patente} onChange={handleChange}
                />
              </div>
              <p className="text-xs text-base-content/40 mt-1">
                Votre numéro de patente figure sur votre registre de commerce.
              </p>
            </div>

            {/* Commission */}
            <div className="form-control md:col-span-2">
              <label className="label-text font-bold mb-2">
                Commission plateforme (%) <span className="text-error">*</span>
              </label>
              <div className="relative group">
                <Percent size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                <input
                  name="platformFeePercent" type="number"
                  min="0" max="100" step="0.1"
                  placeholder="Ex: 10"
                  className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium"
                  value={form.platformFeePercent} onChange={handleChange}
                />
              </div>
              <p className="text-xs text-base-content/40 mt-1">
                Pourcentage de commission prélevé sur chaque réservation.
              </p>
            </div>

            {/* Start date */}
            <div className="form-control">
              <label className="label-text font-bold mb-2">
                Date de début <span className="text-error">*</span>
              </label>
              <div className="relative group">
                <CalendarDays size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                <input
                  name="startDate" type="date"
                  className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium"
                  value={form.startDate} onChange={handleChange}
                />
              </div>
            </div>

            {/* End date */}
            <div className="form-control">
              <label className="label-text font-bold mb-2">
                Date de fin <span className="text-error">*</span>
              </label>
              <div className="relative group">
                <CalendarDays size={18} className="absolute left-3 top-3 text-base-content/30 group-focus-within:text-primary transition-colors" />
                <input
                  name="endDate" type="date"
                  min={form.startDate || undefined}
                  className="input input-bordered w-full pl-10 bg-base-200 focus:bg-base-100 transition-all font-medium"
                  value={form.endDate} onChange={handleChange}
                />
              </div>
            </div>

            {/* Notes */}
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
                  value={form.notes} onChange={handleChange}
                />
              </div>
            </div>

            {/* Info banner */}
            <div className="md:col-span-2 alert bg-base-200 border border-base-300 text-sm">
              <FileText size={16} className="shrink-0 text-primary" />
              <div>
                <p className="font-bold text-base-content/70">Que se passe-t-il ensuite ?</p>
                <p className="text-base-content/50 mt-1">
                  Notre équipe vérifie votre dossier sous{" "}
                  <strong>24–48h ouvrables</strong>. Vous recevrez un email dès l'activation de votre espace.
                </p>
              </div>
            </div>

            {/* Submit */}
            <div className="md:col-span-2">
              <button
                type="submit"
                className={`btn btn-primary w-full text-lg font-black uppercase tracking-widest shadow-lg ${loading ? "loading" : ""}`}
                disabled={loading}
              >
                Soumettre mon dossier
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}