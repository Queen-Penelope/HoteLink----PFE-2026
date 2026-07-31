import { useState } from "react";
import api from "../api/api";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

export default function ChangePassword() {
  const navigate = useNavigate();

  const [oldPassword, setOldPwd] = useState("");
  const [newPassword, setNewPwd] = useState("");
  const [confirmPassword, setConfirmPwd] = useState("");

  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleChangePwd = async (e) => {
    e.preventDefault();

    if (!oldPassword || !newPassword || !confirmPassword) {
      toast.error("Tous les champs sont obligatoires");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      await api.put(
        "/auth/change-pwd",
        { oldPassword, newPassword },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success("Mot de passe changé avec succès ✅");

      setTimeout(() => {
        window.location.href = "/dashboard/profile";
      }, 1000);
    } catch (err) {
      console.log(err);
      toast.error(err.response?.data?.message || "Erreur serveur");
    }
  };

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />

      <div className="flex pt-20">
        <Sidebar />

        {/* 🔥 FIXED LAYOUT */}
        <div className="flex-1 ml-64 p-6 overflow-x-hidden flex justify-center">
          
          <div className="card w-full max-w-md bg-base-100 shadow-xl rounded-2xl">
            <div className="card-body">

              {/* HEADER */}
              <div className="text-center mb-2">
                <h2 className="text-xl font-bold">
                  Changer votre mot de passe
                </h2>
                
              </div>

              <form onSubmit={handleChangePwd} className="space-y-4 mt-4">

                {/* OLD PASSWORD */}
                <div className="relative">
                  <input
                    type={showOld ? "text" : "password"}
                    placeholder="Ancien mot de passe"
                    className="input input-bordered w-full pr-10"
                    value={oldPassword}
                    onChange={(e) => setOldPwd(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowOld(!showOld)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 btn btn-ghost btn-xs"
                  >
                    {showOld ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {/* NEW PASSWORD */}
                <div className="relative">
                  <input
                    type={showNew ? "text" : "password"}
                    placeholder="Nouveau mot de passe"
                    className="input input-bordered w-full pr-10"
                    value={newPassword}
                    onChange={(e) => setNewPwd(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 btn btn-ghost btn-xs"
                  >
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {/* CONFIRM PASSWORD */}
                <div className="relative">
                  <input
                    type={showConfirm ? "text" : "password"}
                    placeholder="Confirmer le mot de passe"
                    className="input input-bordered w-full pr-10"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 btn btn-ghost btn-xs"
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {/* BUTTON */}
                <button className="btn btn-primary w-full mt-4">
                  Changer le mot de passe
                </button>

              </form>

              {/* FOOTER */}
              <div className="text-right mt-4">
                <a href="/forget-password" className="link link-primary text-sm">
                  Mot de passe oublié ?
                </a>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}