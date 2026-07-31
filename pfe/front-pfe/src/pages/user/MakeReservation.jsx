import React, { useState, useContext, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api/api";
import Navbar from "../../components/Navbar";
import { AuthContext } from "../../context/AuthContext";
import { toast } from "react-hot-toast";

const MakeReservation = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(true);

  const [checkIn] = useState(sessionStorage.getItem("checkIn") || "");
const [checkOut] = useState(sessionStorage.getItem("checkOut") || "");
const [hotelId] = useState(sessionStorage.getItem("selectedHotelId") || "");
  const [paymentMethod, setPaymentMethod] = useState("ONLINE");

  useEffect(() => {
    const fetchPreview = async () => {
      if (!checkIn || !checkOut || !hotelId) {
        setPreviewLoading(false);
        return;
      }

      try {
        setPreviewLoading(true);

        // Check availability
        const availRes = await api.get(
          `/reservations/availability?roomId=${roomId}&checkIn=${checkIn}&checkOut=${checkOut}`
        );

        if (availRes.data.available === 0) {
          toast.error("Aucune chambre disponible pour ces dates");
          setPreviewLoading(false);
          return;
        }

        // ✅ Correct endpoint with hotelId
        const roomRes = await api.get(`/hotels/${hotelId}/rooms/${roomId}`);
        const room = roomRes.data;

        // Mirror backend getActivePrice()
        const now = new Date();
        const hasDiscount =
          room.discountPrice &&
          room.discountExpires &&
          new Date(room.discountExpires) > now;
        const pricePerNight = hasDiscount ? room.discountPrice : room.pricePerNight;

        // Mirror backend nights calc
        const nights = Math.max(
          1,
          Math.ceil(
            (new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24)
          )
        );

        setPreview({ pricePerNight, nights, totalPrice: pricePerNight * nights });
      } catch (err) {
        console.error("Preview error:", err);
        toast.error("Impossible de charger les détails");
      } finally {
        setPreviewLoading(false);
      }
    };

    fetchPreview();
  }, [roomId, hotelId, checkIn, checkOut]);

  const handleSubmit = async () => {
    if (!checkIn || !checkOut) {
      toast.error("Sélectionnez vos dates");
      return;
    }

    setLoading(true);

    try {
      const res = await api.post("/reservations/create", {
        roomId: Number(roomId),
        userId: user?.id,
        checkIn,
        checkOut,
        paymentMethod,
        totalPrice: preview?.totalPrice ?? 0,
      });

      const checkoutUrl = res?.data?.checkoutUrl;

      if (paymentMethod === "ONLINE" && checkoutUrl) {
        window.location.assign(checkoutUrl);
        return;
      }

      toast.success("Réservation confirmée");
      navigate("/reservations-historique?created=1");
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.message || "Erreur réservation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-base-200 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="bg-base-100 border border-base-300 rounded-2xl shadow-xl p-6 space-y-5">

            <h1 className="text-xl font-black text-primary uppercase text-center">
              Réservation
            </h1>

            {/* USER */}
            <div className="text-sm space-y-1">
              <p className="font-bold">{user?.name}</p>
              <p className="opacity-60">{user?.email}</p>
            </div>

            {/* DATES */}
            <div className="bg-base-200 rounded-xl p-3 text-sm">
              <div className="flex justify-between">
                <span>Check-in</span>
                <span className="font-bold">{checkIn || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>Check-out</span>
                <span className="font-bold">{checkOut || "—"}</span>
              </div>
            </div>

            {/* PRICE BREAKDOWN */}
            <div className="bg-base-200 rounded-xl p-3 text-sm space-y-1">
              {previewLoading ? (
                <div className="text-center opacity-50">Calcul en cours...</div>
              ) : preview ? (
                <>
                  <div className="flex justify-between">
                    <span>Prix / nuit</span>
                    <span className="font-bold">{preview.pricePerNight} TND</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{preview.nights} nuit(s)</span>
                    <span className="font-black text-primary">
                      {preview.totalPrice} TND
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-center opacity-50">Prix indisponible</div>
              )}
            </div>

            {/* PAYMENT */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "ONLINE", label: "En ligne", icon: "💳" },
                { value: "ON_ARRIVAL", label: "Sur place", icon: "🏨" },
              ].map((m) => (
                <button
                  key={m.value}
                  onClick={() => setPaymentMethod(m.value)}
                  className={`p-3 rounded-xl border text-sm font-bold transition ${
                    paymentMethod === m.value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-base-300"
                  }`}
                >
                  <div>{m.icon}</div>
                  <div>{m.label}</div>
                </button>
              ))}
            </div>

            {/* CONFIRM */}
            <button
              onClick={handleSubmit}
              disabled={loading || previewLoading || !preview}
              className="btn btn-primary w-full"
            >
              {loading ? "Chargement..." : "Confirmer"}
            </button>

          </div>
        </div>
      </div>
    </>
  );
};

export default MakeReservation;