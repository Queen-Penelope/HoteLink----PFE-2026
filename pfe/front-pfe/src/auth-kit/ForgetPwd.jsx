import { useState } from "react";
import api from "../api/api";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email) {
      toast.error("Veuillez entrer votre email");
      return;
    }

    try {
      await api.post("/auth/forget-pwd", { email });

      toast.success("Email envoyé 📩");

      setTimeout(() => {
        navigate("/check-email");
      }, 1200);

    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur serveur");
    }
  };

  return (
    <div className="bg-base-200 min-h-screen">

      <div className="flex pt-20">

        <div className="flex-1 flex justify-center items-center p-6 m-70">

          <div className="w-full max-w-md p-8 rounded-2xl bg-base-100 border border-base-300 shadow-xl">

            <h2 className="text-xl font-bold text-center text-base-content mb-6">
              Entrer votre adresse email
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">

              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input input-bordered w-full bg-base-200 text-base-content placeholder:text-base-content/50"
              />

              <button className="btn btn-primary w-full">
                Envoyer
              </button>

            </form>

          </div>

        </div>
      </div>
    </div>
  );
}