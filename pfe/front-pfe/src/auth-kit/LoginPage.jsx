import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";
import { AuthContext } from "../context/AuthContext";
import toast from "react-hot-toast";
import { Eye, EyeOff, Building2, Star, TrendingUp, Users } from "lucide-react";

const STATS = [
  { icon: Building2, num: "500+", label: "Hôtels" },
  { icon: Users,    num: "50+",  label: "Agences" },
  { icon: TrendingUp, num: "10k+", label: "Réservations" },
  { icon: Star,     num: "4.9",  label: "Note moyenne" },
];

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({ email: false, password: false });
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    const newErrors = {
      email: !form.email,
      password: !form.password,
    };
    setErrors(newErrors);

    if (newErrors.email || newErrors.password) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    try {
      const res = await api.post("/auth/login", form);
      login(res.data.user, res.data.accessToken);
      toast.success(`Bienvenue ${res.data.user.name}`);

      if (res.data.user.role === "ADMIN") navigate("/admin/dashboard");
      else if (res.data.user.role === "AGENCY") navigate("/agency/dashboard");
      else navigate("/");
    } catch (err) {
      const status = err?.response?.status;
      if (status === 403) {
        toast.error(err.response.data?.message || "Votre compte est désactivé. Veuillez contacter l'administration.");
      } else {
        toast.error("Email ou mot de passe incorrect");
      }
    }
  };

  return (
    <div className="min-h-screen flex">

      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-[45%] bg-primary relative overflow-hidden flex-col items-center justify-center p-14 text-primary-content">
        {/* Decorative blobs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 -right-20 w-80 h-80 rounded-full bg-black/10" />
        <div className="absolute top-1/2 left-1/4 w-64 h-64 rounded-full bg-white/5" />

        <div className="relative z-10 w-full max-w-xs">
          {/* Brand */}
          <div className="flex items-center gap-3 mb-10">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <Building2 size={26} />
            </div>
            <span className="text-3xl font-black tracking-tight">
              Hote<span className="opacity-60">Link</span>
            </span>
          </div>

          <h2 className="text-4xl font-black leading-tight mb-4">
            Votre portail<br />hôtelier
          </h2>
          <p className="text-primary-content/65 text-sm leading-relaxed mb-12">
            Gérez vos réservations, hôtels et partenaires depuis un seul espace.
          </p>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3">
            {STATS.map(({ icon: Icon, num, label }) => (
              <div key={label} className="bg-primary-content/10 backdrop-blur-sm rounded-2xl p-4 border border-primary-content/15">
                <Icon size={16} className="mb-2 opacity-70" />
                <p className="text-2xl font-black leading-none">{num}</p>
                <p className="text-xs text-primary-content/55 mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right panel – form ── */}
      <div className="flex-1 flex items-center justify-center bg-base-100 p-8">
        <div className="w-full max-w-md">

          {/* Header */}
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-widest text-primary/70 mb-2">
              Bienvenue
            </p>
            <h1 className="text-3xl font-black tracking-tight">Connexion</h1>
            <p className="text-base-content/45 mt-1.5 text-sm">
              Entrez vos identifiants pour accéder à votre espace.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">

            {/* Email */}
            <div className="form-control">
              <label className="label py-1">
                <span className={`label-text font-bold text-sm ${errors.email ? "text-error" : ""}`}>
                  Email <span className="text-error">*</span>
                </span>
              </label>
              <input
                type="email"
                placeholder="votre@email.com"
                className={`input input-bordered w-full transition-all ${errors.email ? "input-error bg-error/5" : "focus:border-primary"}`}
                onChange={(e) => {
                  setForm({ ...form, email: e.target.value });
                  if (e.target.value) setErrors({ ...errors, email: false });
                }}
              />
            </div>

            {/* Password */}
            <div className="form-control">
              <div className="flex justify-between items-center py-1">
                <label className={`label-text font-bold text-sm ${errors.password ? "text-error" : ""}`}>
                  Mot de passe <span className="text-error">*</span>
                </label>
                <Link to="/forget-password" className="text-xs text-primary font-semibold hover:underline">
                  Mot de passe oublié ?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className={`input input-bordered w-full pr-11 transition-all ${errors.password ? "input-error bg-error/5" : "focus:border-primary"}`}
                  onChange={(e) => {
                    setForm({ ...form, password: e.target.value });
                    if (e.target.value) setErrors({ ...errors, password: false });
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/35 hover:text-base-content transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button className="btn btn-primary w-full font-bold text-base shadow-lg shadow-primary/25 mt-2">
              Se connecter
            </button>
          </form>

          <div className="divider text-xs text-base-content/25 my-6">ou</div>

          <p className="text-center text-sm text-base-content/50">
            Pas encore de compte ?{" "}
            <Link to="/register" className="text-primary font-bold hover:underline underline-offset-4">
              Créer un compte
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}