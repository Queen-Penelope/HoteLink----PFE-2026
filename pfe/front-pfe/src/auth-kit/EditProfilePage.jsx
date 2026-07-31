import React, { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import api from "../api/api";
import toast from "react-hot-toast";
import { Check } from "lucide-react";

export default function EditProfilePage({ isOpen, onClose }) {
  const { user, setUser } = useContext(AuthContext);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: ""
  });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        city: user.city || ""
      });
    }
  }, [user]);

  if (!isOpen) return null;

  const handleSave = async () => {
    try {
      const res = await api.patch(`/users/profile/${user.id}`, {
        name: form.name,
        email: form.email,
        phone: form.phone ? Number(form.phone) : null,
        city: form.city
      });

      // ⚠️ backend now returns partial user → we merge safely
      const updatedUser = {
        ...user,
        ...res.data
      };

      localStorage.setItem("user", JSON.stringify(updatedUser));
      if (setUser) setUser(updatedUser);

      toast.success("Profil mis à jour !");
      onClose();

    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">

      {/* BACKDROP */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      {/* MODAL */}
      <div className="relative w-full max-w-md bg-white rounded-[30px] border border-base-300 shadow-2xl p-10">

        {/* HEADER */}
        <div className="mb-8">
          <h2 className="text-2xl font-black uppercase tracking-tighter italic">
            Modifier <span className="text-primary">Profil</span>
          </h2>
          <p className="text-[10px] opacity-40 uppercase tracking-widest mt-1">
            Mise à jour des informations personnelles
          </p>
        </div>

        {/* FIELDS */}
        <div className="space-y-5">
          <Input label="Nom complet" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <Input label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
          <Input label="Téléphone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          <Input label="Ville" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
        </div>

        {/* ACTIONS */}
        <div className="flex gap-3 mt-10">
          <button
            onClick={onClose}
            className="btn btn-ghost flex-1 rounded-2xl font-black uppercase"
          >
            Annuler
          </button>

          <button
            onClick={handleSave}
            className="btn btn-primary flex-1 rounded-2xl font-black uppercase"
          >
            <Check size={16} />
            Sauver
          </button>
        </div>

      </div>
    </div>
  );
}

function Input({ label, value, onChange }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-black uppercase tracking-widest opacity-50">
        {label}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input w-full bg-white rounded-2xl border border-base-300 font-bold focus:outline-none focus:border-primary"
      />
    </div>
  );
}