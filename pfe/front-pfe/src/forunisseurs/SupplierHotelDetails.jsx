import React, { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthPromptModal from '../components/AuthPromptModal';
import { AuthContext } from '../context/AuthContext';
import api from '../api/api';
import { Info, ArrowLeft } from 'lucide-react';
import {
  FaBuilding,
  FaChevronUp,
  FaChevronDown,
  FaTag,
} from 'react-icons/fa';

function toArray(value) {
  if (Array.isArray(value)) return value.map(s => typeof s === 'string' ? s.replace(/"/g, '').trim() : s);
  if (!value || typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.map(item => typeof item === 'string' ? item.replace(/"/g, '').trim() : item);
    }
  } catch {}
  const matches = value.match(/""([^"]+)""/g);
  if (matches && matches.length > 0) {
    return matches.map(m => m.replace(/""/g, '').trim()).filter(Boolean);
  }
  return value.replace(/[\[\]"]/g, '').split(',').map(s => s.trim()).filter(Boolean);
}

function resolvePhotos(photo) {
  if (!photo) return [];
  return photo
    .split(',')
    .map(url => url.trim().replace(/\\/g, '/'))
    .filter(url => url.startsWith('http'))
    .map(url => `http://localhost:3000/api/hotels/proxy-image?url=${encodeURIComponent(url)}`);
}

export default function SupplierHotelDetails() {
  const { supplierId } = useParams();
  const navigate = useNavigate();

  const { user } = useContext(AuthContext);
  const [showAuth, setShowAuth] = useState(false);

  const [hotel, setHotel]       = useState(null);
  const [loading, setLoading]   = useState(true);
  const [imgIndex, setImgIndex] = useState(0);
  const [openSupplier, setOpenSupplier] = useState(null);

  useEffect(() => {
    api
      .get(`/hotels/supplier-hotels/${supplierId}`)
      .then((res) => {
        const data = res.data;

        const supplierIdToName = {};
        (data.suppliers ?? []).forEach((s) => {
          if (s.suplier) supplierIdToName[s.suplier.id] = s.suplier.name;
        });

        const normalizedRooms = (data.rooms ?? []).map((room) => ({
          ...room,
          bedTypes:   toArray(room.bedTypes),
          equipments: toArray(room.equipments),
          _supplierName:
            room.suplier?.name ??
            supplierIdToName[room.suplierId] ??
            `Fournisseur #${room.suplierId}`,
        }));

        setHotel({ ...data, rooms: normalizedRooms });
      })
      .catch(() => setHotel(null))
      .finally(() => setLoading(false));
  }, [supplierId]);

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );

  if (!hotel)
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 opacity-40">
        <p className="font-bold text-xl">Hôtel introuvable</p>
        <button onClick={() => navigate(-1)} className="btn btn-sm">Retour</button>
      </div>
    );

  const images = resolvePhotos(hotel.photo);

  const groupedBySupplier = hotel.rooms.reduce((acc, room) => {
    const name = room._supplierName;
    if (!acc[name]) acc[name] = [];
    acc[name].push(room);
    return acc;
  }, {});

  const supplierEntries = Object.entries(groupedBySupplier);

  const handleReserve = (supplierName) => {
    if (!user) { setShowAuth(true); return; }
    navigate(`/supplier-unavailable/${encodeURIComponent(supplierName)}`);
  };

  return (
    <div className="min-h-screen bg-base-100 flex flex-col">
      <Navbar />

      <main className="flex-grow">
        <div className="max-w-6xl mx-auto pt-32 px-6 pb-10">

          {/* ── Back ── */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm opacity-50 hover:opacity-100 transition mb-6"
          >
            <ArrowLeft size={16} /> Retour
          </button>

          {/* ── HEADER ── */}
          <div className="mb-6">
            <h1 className="text-5xl font-black text-primary uppercase leading-none">
              {hotel.name}
            </h1>
            <p className="text-sm opacity-50 mt-2">
              {[hotel.city, hotel.country].filter(Boolean).join(', ')}
              {hotel.stars > 0 && ` — ${hotel.stars} étoiles`}
            </p>
          </div>

          {/* ── SLIDER ── */}
          <div className="relative mb-10 h-[450px] overflow-hidden rounded-2xl bg-base-200">
            {images.length > 0 ? (
              <>
                <div
                  className="flex h-full transition-transform duration-500 ease-in-out"
                  style={{ transform: `translateX(-${imgIndex * 100}%)` }}
                >
                  {images.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      className="w-full h-full object-cover flex-shrink-0"
                      alt={hotel.name}
                    />
                  ))}
                </div>
                {images.length > 1 && (
                  <>
                    <button
                      className="absolute left-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-white/70 hover:bg-white"
                      onClick={() => setImgIndex((p) => (p === 0 ? images.length - 1 : p - 1))}
                    >‹</button>
                    <button
                      className="absolute right-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-white/70 hover:bg-white"
                      onClick={() => setImgIndex((p) => (p === images.length - 1 ? 0 : p + 1))}
                    >›</button>
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                      {images.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setImgIndex(i)}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            imgIndex === i ? 'bg-white w-6' : 'bg-white/40 w-2'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="flex h-full items-center justify-center opacity-30 font-bold">
                Aucune image disponible
              </div>
            )}
          </div>

          {/* ── INFO ── */}
          <div className="bg-base-200/50 border border-base-300 rounded-2xl p-6 mb-10">
            <div className="flex items-center gap-2 mb-3 text-primary">
              <Info size={20} />
              <h2 className="text-lg font-bold uppercase">Détails de l'établissement</h2>
            </div>
            {hotel.address && (
              <p className="text-sm mb-4 opacity-60">{hotel.address}</p>
            )}
            <div className="flex flex-wrap gap-3 text-sm opacity-60">
              {hotel.city    && <span>📍 {hotel.city}</span>}
              {hotel.country && <span>🌍 {hotel.country}</span>}
              {hotel.stars > 0 && <span>⭐ {hotel.stars} étoiles</span>}
              {hotel.rank    && <span>🏆 Rang #{hotel.rank}</span>}
            </div>
          </div>

          {/* ── ROOMS ── */}
          <h2 className="text-2xl font-bold mb-5 uppercase">Chambres & Tarifs</h2>

          {supplierEntries.length === 0 ? (
            <div className="text-center opacity-30 py-20 font-bold">
              Aucune chambre disponible
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {supplierEntries.map(([supplierName, rooms]) => {
                const isOpen      = openSupplier === supplierName;
                const hasDiscount = rooms.some((r) => r.discountPrice);

                return (
                  <div
                    key={supplierName}
                    className={`rounded-3xl border bg-base-100 transition-all ${
                      isOpen
                        ? 'shadow-xl border-primary'
                        : 'shadow-md border-base-300 hover:shadow-xl'
                    }`}
                  >
                    <div
                      onClick={() => setOpenSupplier(isOpen ? null : supplierName)}
                      className="p-6 flex justify-between items-center cursor-pointer"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-4 rounded-2xl ${isOpen ? 'bg-primary text-white' : 'bg-primary/10 text-primary'}`}>
                          <FaBuilding size={18} />
                        </div>
                        <h3 className="font-black text-lg uppercase">{supplierName}</h3>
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
                        <table className="table w-full text-sm">
                          <thead>
                            <tr className="text-xs opacity-60">
                              <th>Nom</th>
                              <th>Type</th>
                              <th>Lits</th>
                              <th>Capacité</th>
                              <th>Équipements</th>
                              <th>Prix / Nuit</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {rooms.map((room) => (
                              <tr key={room.id} className="hover">
                                <td className="font-bold uppercase">{room.name}</td>
                                <td>
                                  {room.type
                                    ? <span className="badge badge-outline text-xs">{room.type}</span>
                                    : '—'}
                                </td>
                                <td>
                                  <div className="flex flex-wrap gap-1">
                                    {room.bedTypes.length > 0
                                      ? room.bedTypes.map((bed, i) => (
                                          <span key={i} className="badge badge-ghost text-xs">{bed}</span>
                                        ))
                                      : <span className="opacity-40 text-xs">—</span>}
                                  </div>
                                </td>
                                <td>{room.capacity != null ? `${room.capacity} pers.` : '—'}</td>
                                <td>
                                  <div className="flex flex-wrap gap-1 max-w-[160px]">
                                    {room.equipments.length > 0
                                      ? room.equipments.slice(0, 3).map((eq, i) => (
                                          <span key={i} className="badge badge-ghost text-xs">{eq}</span>
                                        ))
                                      : <span className="opacity-40">—</span>}
                                    {room.equipments.length > 3 && (
                                      <span className="badge badge-ghost text-xs">
                                        +{room.equipments.length - 3}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td>
                                  {room.price != null ? (
                                    <span className="font-black text-primary">
                                      {room.price.toLocaleString()} {room.currency ?? 'TND'}
                                    </span>
                                  ) : (
                                    <span className="opacity-30 italic text-xs">Non renseigné</span>
                                  )}
                                </td>
                                <td>
                                  <button
                                    onClick={() => handleReserve(supplierName)}
                                    className="btn btn-primary btn-xs"
                                  >
                                    Réserver
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </main>

      <Footer />
      <AuthPromptModal open={showAuth} onClose={() => setShowAuth(false)} />
    </div>
  );
}