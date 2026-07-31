import React, { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import toast from "react-hot-toast";
import {
  User, Mail, MapPin, Phone, Edit3, Lock,
  Calendar, History, Trash2, AlertTriangle,
  ShieldCheck, X
} from "lucide-react";
import Navbar from "../components/Navbar";
import EditProfilePage from "./EditProfilePage";

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-3">
    <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
      <Icon size={13} className="text-primary" />
    </div>
    <div className="min-w-0">
      <p className="text-[10px] uppercase font-bold opacity-40 leading-none mb-0.5">{label}</p>
      <p className="text-sm font-semibold truncate">{value || "—"}</p>
    </div>
  </div>
);

export default function Profile() {
  const { user: authUser, logout } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (authUser?.id) {
      api.get(`/users/profile/${authUser.id}`)
        .then((res) => {
          const p = res.data?.user || res.data;
          setProfile({
            id: p.id,
            name: p.name || p.userName || "",
            email: p.email || p.userEmail || "",
            city: p.city || p.userCity || "",
            country: p.country || p.userCountry || "",
            phone: p.phone || p.userPhone || "",
            role: p.role || "USER",
            reservations: p.reservations || [],
          });
        })
        .finally(() => setLoading(false));
    }
  }, [authUser]);

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== profile?.email) {
      toast.error("L'email ne correspond pas");
      return;
    }
    setDeleting(true);
    try {
      await api.delete(`/users/${profile.id}`);
      toast.success("Compte supprimé");
      logout();
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur lors de la suppression");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center bg-base-200">
          <span className="loading loading-spinner loading-lg text-primary" />
        </div>
      </>
    );
  }

  const initials = profile?.name?.charAt(0)?.toUpperCase() || "?";
  const reservationCount = profile?.reservations?.length || 0;

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-base-200 px-4 py-10 pt-28">
        <div className="w-full max-w-5xl mx-auto">

          {/* ── Title ── */}
          <h1 className="text-4xl md:text-5xl font-bold text-primary mb-2 text-center">
            Mon Profil
          </h1>
          <p className="text-center text-sm opacity-50 mb-8">
            Gérez vos informations personnelles et la sécurité de votre compte
          </p>

          <div className="grid md:grid-cols-2 gap-6">

            {/* ── LEFT: identity ── */}
            <div>
              <h2 className="text-xl font-bold text-primary mb-4">Informations personnelles</h2>

              <div className="bg-base-100 rounded-2xl border border-base-300 p-6 flex flex-col gap-5">

                {/* Avatar + name */}
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-primary to-primary/60 text-white flex items-center justify-center text-2xl font-black shadow-lg shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="font-black text-xl truncate">{profile?.name}</p>
                    <span className="badge badge-primary badge-sm mt-0.5">{profile?.role}</span>
                  </div>
                </div>

                <div className="border-t border-base-200" />

                {/* Info rows */}
                <div className="space-y-4">
                  <InfoRow icon={Mail}  label="Adresse email"  value={profile?.email} />
                  <InfoRow icon={Phone} label="Téléphone"       value={profile?.phone} />
                  <InfoRow icon={MapPin} label="Ville"          value={profile?.city} />
                  <InfoRow icon={User}  label="Pays"            value={profile?.country} />
                </div>

                <div className="border-t border-base-200" />

                {/* Stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-base-200 rounded-xl p-4 flex flex-col items-center gap-1">
                    <p className="text-2xl font-black text-primary">{reservationCount}</p>
                    <p className="text-[10px] uppercase font-bold opacity-40">Réservations</p>
                  </div>
                  <div className="bg-base-200 rounded-xl p-4 flex flex-col items-center gap-1">
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block" />
                      <p className="text-sm font-black text-green-600">Actif</p>
                    </div>
                    <p className="text-[10px] uppercase font-bold opacity-40">Statut</p>
                  </div>
                </div>

              </div>
            </div>

            {/* ── RIGHT: actions ── */}
            <div>
              <h2 className="text-xl font-bold text-primary mb-4">Paramètres du compte</h2>

              <div className="bg-base-100 rounded-2xl border border-base-300 p-6 flex flex-col gap-4">

                {/* Edit profile */}
                <ActionCard
                  icon={Edit3}
                  title="Modifier le profil"
                  desc="Nom, email, téléphone, ville, pays"
                  color="text-primary"
                  bg="bg-primary/10"
                  onClick={() => setEditOpen(true)}
                  label="Modifier"
                  btnClass="btn-outline btn-primary"
                />

                {/* Change password */}
                <ActionCard
                  icon={Lock}
                  title="Sécurité"
                  desc="Modifier le mot de passe"
                  color="text-blue-500"
                  bg="bg-blue-500/10"
                  onClick={() => navigate("/change-password")}
                  label="Changer"
                  btnClass="btn-outline"
                />

                {/* Reservations */}
                {profile?.role === "USER" && (
                  <ActionCard
                    icon={History}
                    title="Mes réservations"
                    desc={`${reservationCount} réservation${reservationCount !== 1 ? "s" : ""} au total`}
                    color="text-emerald-500"
                    bg="bg-emerald-500/10"
                    onClick={() => navigate("/reservations-historique")}
                    label="Voir"
                    btnClass="btn-outline btn-success"
                  />
                )}

                <div className="border-t border-base-200 mt-2" />

                {/* Delete account — danger zone */}
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center gap-4">
                  <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                    <Trash2 size={16} className="text-red-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-red-700">Supprimer le compte</p>
                    <p className="text-xs text-red-500/80">Action irréversible</p>
                  </div>
                  <button
                    onClick={() => { setDeleteOpen(true); setDeleteConfirm(""); }}
                    className="btn btn-sm btn-error btn-outline rounded-xl shrink-0"
                  >
                    Supprimer
                  </button>
                </div>

              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ── Edit modal ── */}
      <EditProfilePage
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        initialData={profile}
        onSave={(updated) => setProfile((prev) => ({ ...prev, ...updated }))}
      />

      {/* ── Delete confirm modal ── */}
      {deleteOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteOpen(false)} />
          <div className="relative w-full max-w-md bg-white rounded-3xl border border-base-300 shadow-2xl p-8">

            <button
              onClick={() => setDeleteOpen(false)}
              className="absolute top-4 right-4 btn btn-ghost btn-sm btn-circle"
            >
              <X size={16} />
            </button>

            <div className="flex flex-col items-center gap-3 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-red-100 flex items-center justify-center">
                <AlertTriangle size={28} className="text-red-500" />
              </div>
              <h2 className="text-xl font-black text-center">Supprimer le compte</h2>
              <p className="text-sm text-center opacity-60 leading-relaxed">
                Cette action est <strong>irréversible</strong>. Toutes vos données seront supprimées définitivement.
              </p>
            </div>

            <div className="flex flex-col gap-2 mb-6">
              <label className="text-[11px] font-black uppercase tracking-widest opacity-50">
                Confirmez en tapant votre email
              </label>
              <input
                type="email"
                placeholder={profile?.email}
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                className="input w-full bg-base-100 rounded-xl border border-base-300 focus:outline-none focus:border-error text-sm"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setDeleteOpen(false)}
                className="btn btn-ghost flex-1 rounded-xl font-bold"
              >
                Annuler
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirm !== profile?.email || deleting}
                className="btn btn-error flex-1 rounded-xl font-bold text-white"
              >
                {deleting ? <span className="loading loading-spinner loading-sm" /> : <Trash2 size={15} />}
                Supprimer
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}

function ActionCard({ icon: Icon, title, desc, color, bg, onClick, label, btnClass }) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-xl bg-base-200/50 hover:bg-base-200 transition">
      <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
        <Icon size={16} className={color} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate">{title}</p>
        <p className="text-xs opacity-50 truncate">{desc}</p>
      </div>
      <button onClick={onClick} className={`btn btn-sm rounded-xl shrink-0 ${btnClass}`}>
        {label}
      </button>
    </div>
  );
}