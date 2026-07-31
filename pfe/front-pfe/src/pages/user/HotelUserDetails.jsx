import React, { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api/api";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import AuthPromptModal from "../../components/AuthPromptModal";
import { AuthContext } from "../../context/AuthContext";

import {
  Info,
  CalendarDays,
  MoonStar,
  ArrowLeft,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudFog,
  CloudLightning,
  Sun,
  CloudSun,
} from "lucide-react";
import {
  FaBuilding,
  FaChevronUp,
  FaChevronDown,
  FaCheckCircle,
  FaTimesCircle,
  FaTag,
} from "react-icons/fa";

// Maps Open-Meteo weathercode to icon + french label
const getWeatherInfo = (code) => {
  if (code === 0) return { icon: Sun, label: "Ensoleillé" };
  if (code >= 1 && code <= 3) return { icon: CloudSun, label: "Partiellement nuageux" };
  if (code === 45 || code === 48) return { icon: CloudFog, label: "Brouillard" };
  if (code >= 51 && code <= 67) return { icon: CloudRain, label: "Pluie" };
  if (code >= 71 && code <= 77) return { icon: CloudSnow, label: "Neige" };
  if (code >= 80 && code <= 99) return { icon: CloudLightning, label: "Orage" };
  return { icon: Cloud, label: "Nuageux" };
};

export default function HotelUserDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [hotel, setHotel] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [imgIndex, setImgIndex] = useState(0);
  const [openAgency, setOpenAgency] = useState(null);

  const [checkIn, setCheckIn] = useState(
    () => sessionStorage.getItem("checkIn") || ""
  );
  const [checkOut, setCheckOut] = useState(
    () => sessionStorage.getItem("checkOut") || ""
  );
  const [availability, setAvailability] = useState({});
  const [availLoading, setAvailLoading] = useState(false);
  const [availFetched, setAvailFetched] = useState(false);

  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState(false);

  const { user } = useContext(AuthContext);
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/hotels/${id}`)
      .then((hotelRes) => {
        setHotel(hotelRes.data);
        setRooms(hotelRes.data.rooms || []);
      })
      .catch((err) => console.error("Error fetching hotel:", err))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    sessionStorage.setItem("checkIn", checkIn);
  }, [checkIn]);

  useEffect(() => {
    sessionStorage.setItem("checkOut", checkOut);
  }, [checkOut]);

  // Availability fetch
  useEffect(() => {
    setAvailFetched(false);

    if (!checkIn || !checkOut || rooms.length === 0) {
      setAvailability({});
      return;
    }

    if (new Date(checkOut) <= new Date(checkIn)) {
      setAvailability({});
      return;
    }

    setAvailLoading(true);

    Promise.all(
      rooms.map((room) =>
        api
          .get(`/reservations/availability`, {
            params: { roomId: room.id, checkIn, checkOut },
          })
          .then((res) => ({ roomId: room.id, available: res.data.available }))
          .catch(() => ({ roomId: room.id, available: 0 }))
      )
    )
      .then((results) => {
        const map = {};
        results.forEach(({ roomId, available }) => {
          map[roomId] = available;
        });
        setAvailability(map);
        setAvailFetched(true);
      })
      .finally(() => setAvailLoading(false));
  }, [checkIn, checkOut, rooms]);

  // Weather fetch
  useEffect(() => {
    if (!checkIn || !checkOut || new Date(checkOut) <= new Date(checkIn)) {
      setWeather(null);
      setWeatherError(false);
      return;
    }

    setWeatherLoading(true);
    setWeatherError(false);

    api
      .get(`/hotels/${id}/weather`, { params: { checkIn, checkOut } })
      .then((res) => setWeather(res.data))
      .catch(() => {
        setWeather(null);
        setWeatherError(true);
      })
      .finally(() => setWeatherLoading(false));
  }, [checkIn, checkOut, id]);

  const getAgencyName = (room) => {
    if (room.agency?.name) return room.agency.name;
    if (room.agency?.email) return room.agency.email;
    return "Agence Inconnue";
  };

  const groupedRooms = rooms.reduce((acc, room) => {
    const agencyName = getAgencyName(room);
    if (!acc[agencyName]) acc[agencyName] = [];
    acc[agencyName].push(room);
    return acc;
  }, {});

  const isAvailable = (room) => {
    if (!checkIn || !checkOut) {
      return room.status === "Available";
    }
    if (availLoading || !availFetched) return null;
    const count = availability[room.id];
    return count !== undefined ? count > 0 : false;
  };

  const nightCount =
    checkIn && checkOut
      ? Math.max(
          1,
          Math.ceil(
            (new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24)
          )
        )
      : null;

  const todayStr = new Date().toISOString().split("T")[0];

  const handleReserve = (room) => {
    if (!isAvailable(room)) return;

    if (!checkIn || !checkOut) {
      document
        .getElementById("date-picker-section")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    const price = room.discountPrice || room.pricePerNight;
    sessionStorage.setItem("selectedRoomId", room.id);
    sessionStorage.setItem("selectedHotelId", id);
    sessionStorage.setItem("selectedRoomPrice", price);
    sessionStorage.setItem("checkIn", checkIn);
    sessionStorage.setItem("checkOut", checkOut);

    if (!user) {
      setShowAuth(true);
      return;
    }

    navigate(`/book/${room.id}`);
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );

  if (!hotel)
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 opacity-40">
        <p className="font-bold text-xl">Hôtel introuvable</p>
        <button onClick={() => navigate(-1)} className="btn btn-sm">Retour</button>
      </div>
    );

  return (
    <div className="min-h-screen bg-base-100 flex flex-col">
      <Navbar />

      <main className="flex-grow">
        <div className="max-w-6xl mx-auto pt-32 px-6 pb-10">

          {/* ── BACK BUTTON ────────────────────────────────────────────────── */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm font-bold opacity-50 hover:opacity-100 transition-opacity mb-6"
          >
            <ArrowLeft size={16} />
            Retour
          </button>

          {/* ── HEADER ─────────────────────────────────────────────────────── */}
          <div className="mb-6">
            <h1 className="text-5xl font-black text-primary uppercase leading-none">
              {hotel.name}
            </h1>
            <p className="text-sm opacity-50 mt-2">
              {hotel.city}, {hotel.country} &mdash; {hotel.stars} étoiles
            </p>
          </div>

          {/* ── SLIDER ─────────────────────────────────────────────────────── */}
          <div className="relative mb-10 h-[450px] overflow-hidden rounded-2xl bg-base-200 shadow-lg">
            {hotel.images?.length > 0 ? (
              <>
                <div
                  className="flex h-full transition-transform duration-500 ease-in-out"
                  style={{ transform: `translateX(-${imgIndex * 100}%)` }}
                >
                  {hotel.images.map((imgUrl, i) => (
                    <img
                      key={i}
                      src={imgUrl}
                      className="w-full h-full object-cover flex-shrink-0"
                      alt=""
                      onError={(e) => {
                        e.target.src =
                          "https://placehold.co/800x450?text=No+Image";
                      }}
                    />
                  ))}
                </div>

                <button
                  className="absolute left-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-white/70 hover:bg-white z-10"
                  onClick={() =>
                    setImgIndex((p) =>
                      p === 0 ? hotel.images.length - 1 : p - 1
                    )
                  }
                >
                  &#8249;
                </button>

                <button
                  className="absolute right-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-white/70 hover:bg-white z-10"
                  onClick={() =>
                    setImgIndex((p) =>
                      p === hotel.images.length - 1 ? 0 : p + 1
                    )
                  }
                >
                  &#8250;
                </button>
              </>
            ) : (
              <div className="flex h-full items-center justify-center opacity-30">
                <FaBuilding size={48} />
              </div>
            )}
          </div>

          {/* ── INFO SECTION ───────────────────────────────────────────────── */}
          <div className="bg-base-200/50 border border-base-300 rounded-2xl p-6 mb-10">
            <div className="flex items-center gap-2 mb-3 text-primary">
              <Info size={20} />
              <h2 className="text-lg font-bold uppercase">
                Détails de l'établissement
              </h2>
            </div>
            <p className="text-sm mb-4">{hotel.address}</p>
            <div className="flex flex-wrap gap-2">
              {hotel.amenities?.map((a, i) => (
                <span
                  key={i}
                  className="badge bg-primary text-white text-xs border-0"
                >
                  {a}
                </span>
              ))}
            </div>
          </div>

          {/* ── DATE PICKER ────────────────────────────────────────────────── */}
          <div
            id="date-picker-section"
            className="bg-base-200/60 border border-base-300 rounded-2xl p-6 mb-10"
          >
            <div className="flex items-center gap-2 mb-4 text-primary">
              <CalendarDays size={20} />
              <h2 className="text-lg font-bold uppercase">
                Vérifier la disponibilité
              </h2>
            </div>

            <div className="flex flex-wrap gap-4 items-end mb-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold uppercase opacity-60">
                  Arrivée
                </label>
                <input
                  type="date"
                  className="input input-bordered input-sm"
                  min={todayStr}
                  value={checkIn}
                  onChange={(e) => {
                    setCheckIn(e.target.value);
                    if (checkOut && e.target.value >= checkOut)
                      setCheckOut("");
                  }}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold uppercase opacity-60">
                  Départ
                </label>
                <input
                  type="date"
                  className="input input-bordered input-sm"
                  min={
                    checkIn
                      ? new Date(
                          new Date(checkIn).getTime() + 86400000
                        )
                          .toISOString()
                          .split("T")[0]
                      : todayStr
                  }
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                />
              </div>

              {nightCount && (
                <div className="flex items-center gap-2 pb-1 text-primary">
                  <MoonStar size={16} />
                  <span className="text-sm font-bold">
                    {nightCount} nuit{nightCount > 1 ? "s" : ""}
                  </span>
                </div>
              )}

              {availLoading && (
                <span className="loading loading-spinner loading-sm text-primary pb-1" />
              )}
            </div>

            {/* ── WEATHER FORECAST ──────────────────────────────────────────── */}
            {checkIn && checkOut && new Date(checkOut) > new Date(checkIn) && (
              <div className="border-t border-base-300 pt-4">
                {weatherLoading && (
                  <div className="flex items-center gap-2 text-sm opacity-60">
                    <span className="loading loading-spinner loading-xs text-primary" />
                    Chargement des prévisions météo...
                  </div>
                )}

                {weatherError && (
                  <p className="text-sm opacity-50">
                    Prévisions météo indisponibles pour cette période.
                  </p>
                )}

                {weather?.outOfRange && (
                  <p className="text-sm opacity-50">
                    Prévisions météo non disponibles pour des dates aussi éloignées (max ~16 jours).
                  </p>
                )}

                {weather?.forecast && (
                  <>
                    <p className="text-xs font-bold uppercase opacity-60 mb-3">
                      Météo à {weather.city}
                    </p>
                    <div className="flex flex-wrap gap-3 overflow-x-auto">
                      {weather.forecast.time.map((date, i) => {
                        const { icon: Icon, label } = getWeatherInfo(
                          weather.forecast.weathercode[i]
                        );
                        const dateObj = new Date(date);
                        const dayLabel = dateObj.toLocaleDateString("fr-FR", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        });

                        return (
                          <div
                            key={date}
                            className="flex flex-col items-center gap-1 bg-base-100 border border-base-300 rounded-xl px-4 py-3 min-w-[100px]"
                          >
                            <span className="text-xs font-bold uppercase opacity-60">
                              {dayLabel}
                            </span>
                            <Icon size={28} className="text-primary" />
                            <span className="text-xs opacity-70">{label}</span>
                            <div className="flex items-center gap-1 text-sm font-bold">
                              <span className="text-red-500">
                                {Math.round(weather.forecast.temperature_2m_max[i])}°
                              </span>
                              <span className="opacity-30">/</span>
                              <span className="text-blue-500">
                                {Math.round(weather.forecast.temperature_2m_min[i])}°
                              </span>
                            </div>
                            <span className="text-xs opacity-50">
                              {Math.round(weather.forecast.precipitation_probability_max[i])}% pluie
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ── ROOMS SECTION ──────────────────────────────────────────────── */}
          <h2 className="text-2xl font-bold mb-5 uppercase tracking-tighter italic">
            Chambres &amp; Services
          </h2>

          <div className="grid grid-cols-1 gap-6">
            {Object.entries(groupedRooms).map(([agencyName, agencyRooms]) => {
              const isOpen = openAgency === agencyName;
              const hasDiscount = agencyRooms.some((r) => r.discountPrice);

              const availableCount = (!checkIn || !checkOut || availFetched)
                ? agencyRooms.filter((r) => isAvailable(r) === true).length
                : null;

              return (
                <div
                  key={agencyName}
                  className={`rounded-3xl border transition-all ${
                    isOpen
                      ? "bg-base-100 shadow-xl border-primary"
                      : "bg-base-100 border-base-300"
                  }`}
                >
                  <div
                    onClick={() =>
                      setOpenAgency(isOpen ? null : agencyName)
                    }
                    className="p-6 flex justify-between items-center cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`p-4 rounded-2xl ${
                          isOpen
                            ? "bg-primary text-white"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        <FaBuilding size={18} />
                      </div>
                      <div>
                        <h3 className="font-black text-lg uppercase">
                          {agencyName}
                        </h3>
                        <p className="text-xs opacity-60">
                          {agencyRooms.length} offres &bull;{" "}
                          {availableCount === null ? (
                            <span className="inline-block w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin align-middle" />
                          ) : (
                            <>{availableCount} disponibles{checkIn && checkOut ? " pour ces dates" : ""}</>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {hasDiscount && (
                        <span className="text-red-500 text-xs font-bold flex items-center gap-1">
                          <FaTag /> Promo
                        </span>
                      )}
                      {isOpen ? <FaChevronUp /> : <FaChevronDown />}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t p-4 overflow-x-auto">
                      {(!checkIn || !checkOut) && (
                        <div className="mb-3 flex items-center gap-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2">
                          <CalendarDays size={14} />
                          Sélectionnez vos dates ci-dessus pour voir la
                          disponibilité exacte.
                        </div>
                      )}

                      <table className="table w-full text-sm">
                        <thead>
                          <tr className="text-xs opacity-60">
                            <th>Type</th>
                            <th>Formule</th>
                            <th>Équipements</th>
                            <th>Lits</th>
                            <th>Capacité</th>
                            <th>Chambres</th>
                            <th>Prix / Nuit</th>
                            <th>Statut</th>
                            <th></th>
                          </tr>
                        </thead>

                        <tbody>
                          {agencyRooms.map((room) => {
                            const price =
                              room.discountPrice || room.pricePerNight;
                            const allAmenities = [
                              ...(room.equipments ?? []),
                              ...(room.bathroomAmenities ?? []),
                            ];
                            const roomAvailable = isAvailable(room);
                            const isLoading = roomAvailable === null;
                            const unitsLeft =
                              checkIn && checkOut && availFetched
                                ? availability[room.id]
                                : null;

                            return (
                              <tr key={room.id} className="hover">
                                <td><span className="font-bold uppercase block">{room.type}</span></td>
                                <td><span className="badge badge-outline text-xs">{room.formule ?? "N/A"}</span></td>
                                <td>
                                  <div className="flex flex-wrap gap-1 max-w-[260px]">
                                    {room.view && <span className="badge badge-ghost text-xs">Vue {room.view}</span>}
                                    {allAmenities.map((a, i) => (
                                      <span key={i} className="badge bg-primary/10 text-primary border-0 text-xs">{a}</span>
                                    ))}
                                  </div>
                                </td>
                                <td className="text-xs opacity-70">{room.bedTypes?.join(", ") || "N/A"}</td>
                                <td>{room.capacity} pers.</td>
                                <td>{room.count}</td>
                                <td>
                                  <div className="flex flex-col">
                                    <span className="font-black text-primary">
                                      {nightCount ? `${price * nightCount} TND` : `${price} TND`}
                                    </span>
                                    {nightCount && <span className="text-xs opacity-40">{price} TND / nuit</span>}
                                  </div>
                                </td>
                                <td>
                                  {isLoading ? (
                                    <span className="loading loading-spinner loading-xs text-primary" />
                                  ) : roomAvailable ? (
                                    <div className="flex flex-col gap-0.5">
                                      <span className="text-green-600 text-xs flex items-center gap-1 font-bold">
                                        <FaCheckCircle /> Disponible
                                      </span>
                                      {unitsLeft != null && (
                                        <span className="text-xs opacity-50">{unitsLeft} restants</span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-red-500 text-xs flex items-center gap-1 font-bold">
                                      <FaTimesCircle /> Occupé
                                    </span>
                                  )}
                                </td>
                                <td>
                                  <button
                                    disabled={isLoading || !roomAvailable}
                                    className={`btn btn-xs px-4 ${isLoading || !roomAvailable ? "btn-disabled" : "btn-primary"}`}
                                    onClick={() => handleReserve(room)}
                                  >
                                    {isLoading ? "..." : !checkIn || !checkOut ? "Choisir dates" : "Réserver"}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>
      <Footer />
      <AuthPromptModal open={showAuth} onClose={() => setShowAuth(false)} />
    </div>
  );
}