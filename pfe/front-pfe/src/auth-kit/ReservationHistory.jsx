import React, { useEffect, useState, useContext } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Clock, CheckCircle2, XCircle, Hotel, CalendarDays,
  CreditCard, User, Phone, Mail, Hash, AlertTriangle, PhoneCall,
} from "lucide-react";
import api from "../api/api";
import Navbar from "../components/Navbar";
import { AuthContext } from "../context/AuthContext";
import toast from "react-hot-toast";

const STATUS_CONFIG = {
  PENDING: {
    label: "En attente de confirmation",
    sublabel: "Votre réservation est en cours de traitement par l'agence.",
    icon: Clock,
    bannerClass: "bg-amber-50 border-amber-300 text-amber-800",
    iconClass: "text-amber-500",
    cardBorder: "border-l-4 border-l-amber-400",
    pillClass: "bg-amber-100 text-amber-700 border border-amber-300",
  },
  APPROVED: {
    label: "Réservation confirmée",
    sublabel: "Votre réservation a été approuvée par l'agence. Bon séjour !",
    icon: CheckCircle2,
    bannerClass: "bg-emerald-50 border-emerald-300 text-emerald-800",
    iconClass: "text-emerald-500",
    cardBorder: "border-l-4 border-l-emerald-400",
    pillClass: "bg-emerald-100 text-emerald-700 border border-emerald-300",
  },
  CANCELED: {
    label: "Réservation annulée",
    sublabel: "Cette réservation a été annulée.",
    icon: XCircle,
    bannerClass: "bg-red-50 border-red-300 text-red-800",
    iconClass: "text-red-500",
    cardBorder: "border-l-4 border-l-red-400",
    pillClass: "bg-red-100 text-red-700 border border-red-300",
  },
};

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

const CANCEL_DEADLINE_DAYS = 3;

const daysUntilCheckIn = (checkIn) =>
  Math.ceil((new Date(checkIn) - new Date()) / (1000 * 60 * 60 * 24));

const ReservationHistory = () => {
  const { user: authUser } = useContext(AuthContext);
  const [reservations, setReservations] = useState([]);
  const [profile, setProfile] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [resRes, profileRes] = await Promise.all([
          api.get("/reservations/my-reservations"),
          authUser?.id ? api.get(`/users/profile/${authUser.id}`) : Promise.resolve(null),
        ]);

        const data = resRes.data;
        setReservations(data);

        if (profileRes) {
          const p = profileRes.data?.user || profileRes.data;
          setProfile({
            name: p.name || p.userName || authUser?.name || "",
            email: p.email || authUser?.email || "",
            phone: p.phone || p.userPhone || "",
          });
        }

        const lastId = localStorage.getItem("lastReservationId");
        const created = searchParams.get("created");

        if (created && lastId) {
          const last = data.find((r) => String(r.id) === String(lastId));
          setSelected(last || data[0]);
          localStorage.removeItem("lastReservationId");
        } else if (data.length > 0) {
          setSelected(data[0]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [authUser]);

  const handleCancel = async () => {
    if (!selected || !cancelReason.trim()) return;
    setCancelling(true);
    try {
      await api.patch(`/reservations/${selected.id}/cancel`, { reason: cancelReason.trim() });
      toast.success("Réservation annulée avec succès.");
      const updated = reservations.map(r =>
        r.id === selected.id ? { ...r, status: "CANCELED" } : r
      );
      setReservations(updated);
      setSelected({ ...selected, status: "CANCELED" });
      setCancelReason("");
    } catch {
      toast.error("Erreur lors de l'annulation.");
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  };

  const pendingCount = reservations.filter(r => r.status === "PENDING").length;
  const approvedCount = reservations.filter(r => r.status === "APPROVED").length;

  const nights = selected
    ? Math.max(0, Math.ceil((new Date(selected.checkOut) - new Date(selected.checkIn)) / (1000 * 60 * 60 * 24)))
    : 0;

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-base-200 px-4 py-10 pt-28">
        <div className="w-full max-w-5xl mx-auto">

          <h1 className="text-4xl md:text-5xl font-bold text-primary mb-2 text-center">
            Mes Réservations
          </h1>

          {/* Summary pills */}
          {!loading && reservations.length > 0 && (
            <div className="flex justify-center gap-3 mb-8 flex-wrap">
              <div className="flex items-center gap-2 bg-white rounded-full px-4 py-1.5 border border-amber-200 shadow-sm text-sm font-semibold text-amber-700">
                <Clock size={13} />
                {pendingCount} en attente
              </div>
              <div className="flex items-center gap-2 bg-white rounded-full px-4 py-1.5 border border-emerald-200 shadow-sm text-sm font-semibold text-emerald-700">
                <CheckCircle2 size={13} />
                {approvedCount} confirmée{approvedCount !== 1 ? "s" : ""}
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-6">

            {/* ── LEFT: list ── */}
            <div>
              <h2 className="text-xl font-bold text-primary mb-4">Liste des réservations</h2>

              <div className="h-140 bg-base-100 rounded-2xl border border-base-300 p-3 overflow-y-auto space-y-3">
                {loading && (
                  <div className="h-full flex items-center justify-center">
                    <span className="loading loading-spinner loading-lg text-primary"></span>
                  </div>
                )}

                {!loading && reservations.length === 0 && (
                  <div className="h-full flex items-center justify-center text-sm opacity-60">
                    Aucune réservation trouvée
                  </div>
                )}

                {!loading && reservations.map((r) => {
                  const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.PENDING;
                  const Icon = cfg.icon;
                  const isActive = selected?.id === r.id;

                  return (
                    <div
                      key={r.id}
                      onClick={() => { setSelected(r); setConfirmCancel(false); setCancelReason(""); }}
                      className={`p-4 rounded-xl cursor-pointer transition border relative overflow-hidden
                        ${isActive
                          ? "bg-primary text-primary-content border-primary shadow-md"
                          : `bg-base-100 hover:bg-base-200 border-base-300 ${cfg.cardBorder}`
                        }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm truncate">
                            {r.room?.hotel?.name || "Hôtel"}
                          </p>
                          <p className={`text-xs mt-0.5 ${isActive ? "opacity-75" : "opacity-50"}`}>
                            {r.room?.type || "Chambre"} · #{r.id}
                          </p>
                          <p className={`text-xs mt-1.5 ${isActive ? "opacity-75" : "opacity-60"}`}>
                            {new Date(r.checkIn).toLocaleDateString("fr-FR")} →{" "}
                            {new Date(r.checkOut).toLocaleDateString("fr-FR")}
                          </p>
                        </div>

                        {/* Status pill */}
                        <div className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap
                          ${isActive ? "bg-white/20 text-white border border-white/30" : cfg.pillClass}`}
                        >
                          <Icon size={11} />
                          {r.status === "PENDING"
                            ? "En attente"
                            : r.status === "APPROVED"
                              ? "Confirmée"
                              : "Annulée"}
                        </div>
                      </div>

                      {/* Price footer */}
                      <div className={`mt-3 pt-3 border-t flex justify-between items-center text-xs
                        ${isActive ? "border-white/20 opacity-80" : "border-base-300 opacity-60"}`}>
                        <span>{r.paymentMethod === "ONLINE" ? "Paiement en ligne" : "Paiement sur place"}</span>
                        <span className="font-black text-sm">{r.totalPrice} DT</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── RIGHT: details ── */}
            <div>
              <h2 className="text-xl font-bold text-primary mb-4">Détails</h2>

              <div className="h-140 bg-base-100 rounded-2xl border border-base-300 p-6 flex flex-col gap-5 overflow-y-auto">
                {!selected ? (
                  <div className="h-full flex items-center justify-center text-sm opacity-60">
                    Sélectionnez une réservation
                  </div>
                ) : (() => {
                  const cfg = STATUS_CONFIG[selected.status] || STATUS_CONFIG.PENDING;
                  const Icon = cfg.icon;

                  return (
                    <>
                      {/* ── Status banner ── */}
                      <div className={`flex items-start gap-3 p-4 rounded-xl border ${cfg.bannerClass}`}>
                        <Icon size={22} className={`shrink-0 mt-0.5 ${cfg.iconClass}`} />
                        <div>
                          <p className="font-black text-sm">{cfg.label}</p>
                          <p className="text-xs mt-0.5 opacity-80">{cfg.sublabel}</p>
                        </div>
                      </div>

                      {/* ── Hotel / room ── */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                          <Hotel size={18} className="text-primary" />
                        </div>
                        <div>
                          <p className="font-black text-base">
                            {selected.room?.hotel?.name || "Hôtel"}
                          </p>
                          <p className="text-xs opacity-50">
                            {selected.room?.type || "Chambre"} · Réservation #{selected.id}
                          </p>
                        </div>
                      </div>

                      {/* ── Dates ── */}
                      <div className="bg-base-200 rounded-xl p-4 grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] uppercase font-bold opacity-40 mb-1">Check-in</p>
                          <p className="font-bold text-sm">
                            {new Date(selected.checkIn).toLocaleDateString("fr-FR", { dateStyle: "medium" })}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase font-bold opacity-40 mb-1">Check-out</p>
                          <p className="font-bold text-sm">
                            {new Date(selected.checkOut).toLocaleDateString("fr-FR", { dateStyle: "medium" })}
                          </p>
                        </div>
                        <div className="col-span-2 pt-2 border-t border-base-300 flex justify-between items-center">
                          <span className="text-xs opacity-50">{nights} nuit{nights !== 1 ? "s" : ""}</span>
                          <span className="font-black text-primary text-lg">{selected.totalPrice} DT</span>
                        </div>
                      </div>

                      {/* ── Guest info ── */}
                      <div>
                        <p className="text-xs uppercase font-black opacity-40 mb-3">Informations du voyageur</p>
                        <div className="space-y-3">
                          <InfoRow icon={User}  label="Nom complet" value={profile?.name || selected.user?.name} />
                          <InfoRow icon={Mail}  label="Email"       value={profile?.email || selected.user?.email} />
                          <InfoRow icon={Phone} label="Téléphone"   value={profile?.phone || "Non renseigné"} />
                        </div>
                      </div>

                      {/* ── Payment ── */}
                      <div>
                        <p className="text-xs uppercase font-black opacity-40 mb-3">Paiement</p>
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <CreditCard size={13} className="text-primary" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold">
                              {selected.paymentMethod === "ONLINE" ? "Paiement en ligne" : "Paiement à l'arrivée"}
                            </p>
                            {selected.paymentStatus && (
                              <p className="text-xs opacity-50">{selected.paymentStatus}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* ── Cancellation ── */}
                      {selected.status !== "CANCELED" && (() => {
                        const isPending = selected.status === "PENDING";
                        const days = daysUntilCheckIn(selected.checkIn);
                        const canCancel = isPending || days > CANCEL_DEADLINE_DAYS;

                        if (canCancel) {
                          return (
                            <div className="pt-2 border-t border-base-200 flex flex-col gap-2">
                              {isPending && (
                                <p className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                                  Votre réservation est encore en attente — vous pouvez l'annuler librement.
                                </p>
                              )}
                              {!confirmCancel ? (
                                <button
                                  onClick={() => setConfirmCancel(true)}
                                  className="btn btn-outline btn-error btn-sm w-full gap-2 rounded-xl font-bold"
                                >
                                  <XCircle size={15} />
                                  Annuler cette réservation
                                </button>
                              ) : (
                                <div className="bg-error/8 border border-error/30 rounded-xl p-4 flex flex-col gap-3">
                                  <p className="text-sm font-bold text-error flex items-center gap-2">
                                    <AlertTriangle size={15} /> Confirmer l'annulation ?
                                  </p>
                                  <p className="text-xs opacity-60">Cette action est irréversible. La réservation sera définitivement annulée.</p>
                                  <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold opacity-60 uppercase tracking-wide">
                                      Motif d'annulation <span className="text-error">*</span>
                                    </label>
                                    <textarea
                                      value={cancelReason}
                                      onChange={e => setCancelReason(e.target.value)}
                                      placeholder="Expliquez la raison de votre annulation…"
                                      rows={3}
                                      className="textarea textarea-bordered textarea-sm w-full rounded-xl text-sm resize-none focus:outline-none focus:border-error"
                                    />
                                    {cancelReason.trim().length === 0 && (
                                      <p className="text-[11px] text-error">Le motif est obligatoire pour confirmer l'annulation.</p>
                                    )}
                                  </div>
                                  <div className="flex gap-2">
                                    <button
                                      onClick={handleCancel}
                                      disabled={cancelling || !cancelReason.trim()}
                                      className="btn btn-error btn-sm flex-1 rounded-xl font-bold disabled:opacity-40"
                                    >
                                      {cancelling ? <span className="loading loading-spinner loading-xs" /> : "Oui, annuler"}
                                    </button>
                                    <button
                                      onClick={() => { setConfirmCancel(false); setCancelReason(""); }}
                                      disabled={cancelling}
                                      className="btn btn-ghost btn-sm flex-1 rounded-xl font-bold"
                                    >
                                      Garder
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        }

                        return (
                          <div className="pt-2 border-t border-base-200">
                            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col gap-2">
                              <p className="text-sm font-bold text-amber-700 flex items-center gap-2">
                                <AlertTriangle size={15} /> Annulation non disponible
                              </p>
                              <p className="text-xs text-amber-600">
                                L'annulation n'est plus possible — le check-in est dans{" "}
                                <strong>{days <= 0 ? "moins d'1 jour" : `${days} jour${days > 1 ? "s" : ""}`}</strong>.
                                La limite est de {CANCEL_DEADLINE_DAYS} jours avant l'arrivée.
                              </p>
                              <a
                                href="mailto:admin@hotelink.com"
                                className="btn btn-warning btn-sm w-full rounded-xl gap-2 font-bold mt-1"
                              >
                                <PhoneCall size={14} />
                                Contacter l'administrateur
                              </a>
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  );
                })()}
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
};

export default ReservationHistory;