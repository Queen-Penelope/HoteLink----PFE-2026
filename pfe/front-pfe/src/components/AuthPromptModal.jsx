import React from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";

export default function AuthPromptModal({ open, onClose }) {
  const navigate = useNavigate();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-6">

      {/* BACKDROP */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-md"
        onClick={onClose}
      />

      {/* MODAL */}
      <div className="relative w-full max-w-md bg-white/70 backdrop-blur-2xl border border-white/40 shadow-2xl rounded-[35px] p-10 animate-in fade-in zoom-in">

        {/* CLOSE */}
        <button
          onClick={onClose}
          className="btn btn-sm btn-circle btn-ghost absolute right-5 top-5"
        >
          <X size={16} />
        </button>

        {/* TITLE */}
        <h2 className="text-2xl font-black uppercase tracking-tighter">
          Connectez-vous
        </h2>

        <p className="text-xs opacity-50 mt-2 mb-8">
          Vous devez être connecté pour réserver une chambre.
        </p>

        {/* ACTIONS */}
        <div className="flex flex-col gap-3">
          <button
            onClick={() => navigate("/login")}
            className="btn btn-primary rounded-2xl font-black"
          >
            Connexion
          </button>

          <button
            onClick={() => navigate("/register")}
            className="btn btn-outline rounded-2xl font-black"
          >
            Créer un compte
          </button>
        </div>
      </div>
    </div>
  );
}