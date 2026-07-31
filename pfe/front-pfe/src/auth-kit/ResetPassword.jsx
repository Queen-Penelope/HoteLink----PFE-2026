import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/api";
import toast from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const navigate = useNavigate();

  const [newPassword, setNewPwd] = useState("");
  const [confirmPassword, setConfirmPwd] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();

    const pwd1 = newPassword.trim();
    const pwd2 = confirmPassword.trim();

    if (!pwd1 || !pwd2) {
      toast.error("Tous les champs sont obligatoires");
      return;
    }

    if (pwd1 !== pwd2) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }

    try {
      await api.post("/auth/reset-password", {
        token,
        newPassword: pwd1,
      });

      toast.success("Mot de passe réinitialisé ✅");
      setTimeout(() => navigate("/"), 1200);
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur serveur");
    }
  };

  return (
    <div className="bg-base-200 min-h-screen flex items-center justify-center">
      <div className="w-full max-w-md p-8 rounded-2xl bg-base-100 border border-base-300 shadow-xl">

        <h2 className="text-xl font-bold text-center text-base-content mb-6">
          Nouveau mot de passe
        </h2>

        <form onSubmit={handleReset} className="space-y-4">

          <div className="flex items-center bg-base-200 rounded-xl px-4 py-3 border border-base-300">
            <input
              type={showNew ? "text" : "password"}
              placeholder="Nouveau mot de passe"
              value={newPassword}
              onChange={(e) => setNewPwd(e.target.value)}
              className="bg-transparent outline-none w-full text-base-content placeholder:text-base-content/50"
            />
            <button type="button" className="text-base-content/70 hover:text-primary" onClick={() => setShowNew(!showNew)}>
              {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="flex items-center bg-base-200 rounded-xl px-4 py-3 border border-base-300">
            <input
              type={showConfirm ? "text" : "password"}
              placeholder="Confirmer mot de passe"
              value={confirmPassword}
              onChange={(e) => setConfirmPwd(e.target.value)}
              className="bg-transparent outline-none w-full text-base-content placeholder:text-base-content/50"
            />
            <button type="button" className="text-base-content/70 hover:text-primary" onClick={() => setShowConfirm(!showConfirm)}>
              {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button className="btn btn-primary w-full">Réinitialiser</button>

        </form>
      </div>
    </div>
  );
}