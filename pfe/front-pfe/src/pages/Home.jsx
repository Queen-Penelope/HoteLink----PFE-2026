import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { MapPin, Star, Search, X, ChevronDown, ChevronUp, Building2, Layers, SlidersHorizontal, DollarSign, Trophy, Trees, Waves, Mountain, Landmark, Wheat, Sparkles } from "lucide-react";

import bg1 from "../assets/bg-home1.png";
import bg2 from "../assets/bg-home2.png";
import bg3 from "../assets/bg-home3.png";
import bg4 from "../assets/bg-home4.png";

const ENVIRONMENTS = ["CITY", "BEACH", "MOUNTAIN", "DESERT", "RURAL"];
const ENV_LABELS = { CITY: "Ville", BEACH: "Plage", MOUNTAIN: "Montagne", DESERT: "Désert", RURAL: "Rural" };
const STARS_LIST = [5, 4, 3, 2, 1];

const ENV_META = {
  CITY:     { icon: Landmark, color: "text-blue-400",    bg: "bg-blue-400/10"    },
  BEACH:    { icon: Waves,    color: "text-cyan-400",    bg: "bg-cyan-400/10"    },
  MOUNTAIN: { icon: Mountain, color: "text-emerald-400", bg: "bg-emerald-400/10" },
  DESERT:   { icon: Trees,    color: "text-amber-400",   bg: "bg-amber-400/10"   },
  RURAL:    { icon: Wheat,    color: "text-lime-400",    bg: "bg-lime-400/10"    },
};

const TABS = [
  { key: "platform", label: "Nos Hôtels", icon: Building2 },
  { key: "supplier", label: "Hôtels internationaux", icon: Layers },
];

function FilterSection({ title, icon: Icon, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-3 w-full text-left py-3 px-4 rounded-xl hover:bg-white/5 transition-colors group"
      >
        {Icon && (
          <div className="w-7 h-7 rounded-lg bg-white/8 flex items-center justify-center shrink-0 group-hover:bg-white/12 transition-colors">
            <Icon size={14} className="text-primary" />
          </div>
        )}
        <span className="font-bold text-xs uppercase tracking-widest text-white/90 flex-1">{title}</span>
        {open
          ? <ChevronUp size={13} className="text-white/50" />
          : <ChevronDown size={13} className="text-white/50" />}
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

// Handles both URL strings (from recommendations) and object with id (from platform hotels)
function getImageSrc(img) {
  if (!img) return null;
  if (typeof img === "string") {
    if (img.startsWith("http")) return img;
    return `http://localhost:3000/uploads/${img}`;
  }
  if (typeof img === "object" && img.id)
    return `http://localhost:3000/api/hotels/images/${img.id}`;
  return null;
}

function getSupplierImageSrc(photo) {
  if (!photo) return null;
  const first = photo.split(',')[0].trim().replace(/\\/g, '/');
  if (!first.startsWith('http')) return null;
  return `http://localhost:3000/api/hotels/proxy-image?url=${encodeURIComponent(first)}`;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState("platform");

  const [hotels, setHotels] = useState([]);
  const [recommendedHotels, setRecommendedHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recLoading, setRecLoading] = useState(true);

  const [supplierHotels, setSupplierHotels] = useState([]);
  const [supplierLoading, setSupplierLoading] = useState(true);
  const [supplierError, setSupplierError] = useState(null);

  const [bgIndex, setBgIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);

  const [search, setSearch] = useState("");
  const [selectedStars, setSelectedStars] = useState([]);
  const [selectedEnvs, setSelectedEnvs] = useState([]);
  const [priceMax, setPriceMax] = useState(5000);
  const [sortBy, setSortBy] = useState("default");

  const [checkIn, setCheckIn] = useState(sessionStorage.getItem("checkIn") || "");
  const [checkOut, setCheckOut] = useState(sessionStorage.getItem("checkOut") || "");
  const [dateError, setDateError] = useState("");

  // ── Smart search (AI / weather-aware) ──
  const [smartQuery, setSmartQuery] = useState("");
  const [smartResults, setSmartResults] = useState(null);
  const [smartLoading, setSmartLoading] = useState(false);
  const [smartError, setSmartError] = useState(null);

  const navigate = useNavigate();
  const backgrounds = [bg1, bg2, bg3, bg4, bg1];
  const today = new Date().toISOString().split("T")[0];

  const token = sessionStorage.getItem("token");
  const isLoggedIn = !!token;

  useEffect(() => {
    const interval = setInterval(() => { setBgIndex(p => p + 1); setIsTransitioning(true); }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (bgIndex === backgrounds.length - 1) {
      setTimeout(() => { setIsTransitioning(false); setBgIndex(0); }, 1000);
    }
  }, [bgIndex]);

  useEffect(() => {
    api.get("/hotels")
      .then(res => setHotels(res.data))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setSupplierLoading(true);
    setSupplierError(null);
    api.get("/hotels/supplier-hotels", { params: { limit: 100 } })
      .then(res => {
        const all = res.data.hotels || [];
        setSupplierHotels(all.filter(h => h.rooms?.length > 0));
      })
      .catch(err => {
        const msg = err?.response?.data?.message || err?.response?.statusText || err.message || "Erreur inconnue";
        setSupplierError(`${err?.response?.status ? `[${err.response.status}] ` : ""}${msg}`);
        setSupplierHotels([]);
      })
      .finally(() => setSupplierLoading(false));
  }, []);

  useEffect(() => {
    if (!isLoggedIn) { setRecLoading(false); return; }
    api.get("/recommendations")
      .then(res => setRecommendedHotels(res.data))
      .catch(err => console.error("REC ERROR:", err))
      .finally(() => setRecLoading(false));
  }, [isLoggedIn]);

  const getPlatformMinPrice = (hotel) =>
    hotel.rooms?.length ? Math.min(...hotel.rooms.map(r => r.pricePerNight)) : null;

  const getSupplierMinPrice = (hotel) =>
    hotel.rooms?.length ? Math.min(...hotel.rooms.map(r => r.price).filter(Boolean)) : null;

  const maxPossiblePrice = useMemo(() => {
    const prices = hotels.map(h => getPlatformMinPrice(h)).filter(Boolean);
    return prices.length ? Math.ceil(Math.max(...prices) / 100) * 100 : 5000;
  }, [hotels]);

  useEffect(() => { if (maxPossiblePrice) setPriceMax(maxPossiblePrice); }, [maxPossiblePrice]);

  const filteredHotels = useMemo(() => {
    let result = hotels.filter(hotel => {
      const q = search.toLowerCase();
      const matchSearch = !q ||
        (hotel.name || "").toLowerCase().includes(q) ||
        (hotel.city || "").toLowerCase().includes(q) ||
        (hotel.country || "").toLowerCase().includes(q);
      const matchStars = selectedStars.length === 0 || selectedStars.includes(hotel.stars);
      const matchEnv = selectedEnvs.length === 0 || selectedEnvs.includes(hotel.environment);
      const minPrice = getPlatformMinPrice(hotel);
      const matchPrice = !minPrice || minPrice <= priceMax;
      return matchSearch && matchStars && matchEnv && matchPrice;
    });
    if (sortBy === "price-asc") result = [...result].sort((a, b) => (getPlatformMinPrice(a) ?? 0) - (getPlatformMinPrice(b) ?? 0));
    if (sortBy === "price-desc") result = [...result].sort((a, b) => (getPlatformMinPrice(b) ?? 0) - (getPlatformMinPrice(a) ?? 0));
    if (sortBy === "stars-desc") result = [...result].sort((a, b) => b.stars - a.stars);
    return result;
  }, [hotels, search, selectedStars, selectedEnvs, priceMax, sortBy]);

  const filteredSupplierHotels = useMemo(() => {
    let result = supplierHotels.filter(hotel => {
      const q = search.toLowerCase();
      const matchSearch = !q ||
        hotel.name.toLowerCase().includes(q) ||
        (hotel.city || "").toLowerCase().includes(q) ||
        (hotel.country || "").toLowerCase().includes(q);
      const matchStars = selectedStars.length === 0 || selectedStars.includes(hotel.stars);
      const matchEnv = selectedEnvs.length === 0 || selectedEnvs.includes(hotel.environment);
      const minPrice = getSupplierMinPrice(hotel);
      const matchPrice = !minPrice || minPrice <= priceMax;
      return matchSearch && matchStars && matchEnv && matchPrice;
    });
    if (sortBy === "price-asc") result = [...result].sort((a, b) => (getSupplierMinPrice(a) ?? 0) - (getSupplierMinPrice(b) ?? 0));
    if (sortBy === "price-desc") result = [...result].sort((a, b) => (getSupplierMinPrice(b) ?? 0) - (getSupplierMinPrice(a) ?? 0));
    if (sortBy === "stars-desc") result = [...result].sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0));
    return result;
  }, [supplierHotels, search, selectedStars, selectedEnvs, priceMax, sortBy]);

  // ✅ FIXED: moved AFTER both useMemo declarations so filteredHotels/filteredSupplierHotels are defined
  useEffect(() => {
    if (!search) return;
    if (activeTab === "platform" && filteredHotels.length === 0 && filteredSupplierHotels.length > 0) {
      setActiveTab("supplier");
    } else if (activeTab === "supplier" && filteredSupplierHotels.length === 0 && filteredHotels.length > 0) {
      setActiveTab("platform");
    }
  }, [search, filteredHotels.length, filteredSupplierHotels.length]);

  const currentList = activeTab === "platform" ? filteredHotels : filteredSupplierHotels;
  const currentLoading = activeTab === "platform" ? loading : supplierLoading;

  const hasActiveFilters = selectedStars.length || selectedEnvs.length || priceMax !== maxPossiblePrice || search;
  const clearFilters = () => { setSelectedStars([]); setSelectedEnvs([]); setPriceMax(maxPossiblePrice); setSearch(""); };
  const toggleStar = (s) => setSelectedStars(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  const toggleEnv = (e) => setSelectedEnvs(prev => prev.includes(e) ? prev.filter(x => x !== e) : [...prev, e]);

  const handleCheckIn = (value) => {
    if (value < today) { setDateError("La date d'arrivée ne peut pas être dans le passé"); return; }
    setCheckIn(value);
    if (checkOut && value > checkOut) { setCheckOut(""); setDateError("La date de départ doit être après l'arrivée"); }
    else setDateError("");
  };
  const handleCheckOut = (value) => {
    if (checkIn && value < checkIn) { setDateError("La date de départ doit être après l'arrivée"); return; }
    setCheckOut(value); setDateError("");
  };
  const saveDates = () => {
    if (checkIn && checkIn < today) { setDateError("Date invalide"); return; }
    if (checkIn && checkOut && checkOut < checkIn) { setDateError("Plage de dates invalide"); return; }
    sessionStorage.setItem("checkIn", checkIn);
    sessionStorage.setItem("checkOut", checkOut);
    setDateError("");
  };

  // ── Smart search handler ──
  const handleSmartSearch = () => {
    if (!smartQuery.trim()) return;

    if (!checkIn || !checkOut) {
      setSmartError("Veuillez sélectionner et appliquer vos dates de séjour avant de lancer la recherche intelligente.");
      setSmartResults(null);
      return;
    }

    if (checkOut <= checkIn) {
      setSmartError("Plage de dates invalide.");
      setSmartResults(null);
      return;
    }

    setSmartLoading(true);
    setSmartError(null);
    setSmartResults(null);

    const allHotels = [
      ...hotels.map(h => ({
        id: h.id,
        name: h.name,
        city: h.city,
        country: h.country,
        environment: h.environment,
        _source: "platform",
      })),
      ...supplierHotels.map(h => ({
        id: h.id,
        name: h.name,
        city: h.city,
        country: h.country,
        environment: h.environment,
        _source: "supplier",
      })),
    ];

    api.post("/hotels/smart-search", {
      query: smartQuery,
      checkIn,
      checkOut,
      hotels: allHotels.map(({ _source, ...rest }) => rest),
    })
      .then(res => {
        if (res.data?.error) {
          setSmartError(res.data.error);
          setSmartResults([]);
          return;
        }
        const idMap = new Map(allHotels.map(h => [h.id, h]));
        const enriched = (res.data?.results || [])
          .map(r => ({ ...r, hotel: idMap.get(r.hotelId) }))
          .filter(r => r.hotel);
        setSmartResults(enriched);
      })
      .catch(() => {
        setSmartError("Recherche intelligente indisponible pour le moment.");
        setSmartResults([]);
      })
      .finally(() => setSmartLoading(false));
  };

  return (
    <div className="flex flex-col min-h-screen bg-base-200/40">
      <Navbar />

      {/* ── HERO ── */}
      <div className="relative h-[580px] w-full overflow-hidden bg-black">
        <div className="flex h-full w-full"
          style={{
            transform: `translateX(-${bgIndex * 100}%)`,
            transition: isTransitioning ? "transform 1000ms ease-in-out" : "none",
          }}>
          {backgrounds.map((bg, i) => (
            <div key={i} className="w-full h-full flex-shrink-0">
              <img src={bg} className="w-full h-full object-cover opacity-60 scale-110" alt="" />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/50" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white px-4 gap-5">
          <h1 className="text-5xl md:text-7xl font-black text-center uppercase leading-tight drop-shadow-lg">
            TROUVEZ LES MEILLEURS HÔTELS
          </h1>
          <p className="text-sm opacity-50 uppercase tracking-[0.3em]">Le luxe n'attend que vous</p>
          <div data-tutorial="home-search" className="flex items-center bg-white rounded-2xl shadow-2xl px-5 py-3.5 w-full max-w-2xl gap-3 mt-2">
            <Search size={18} className="text-primary shrink-0" />
            <input
              className="flex-1 outline-none text-sm font-medium text-gray-800 bg-transparent placeholder:text-gray-400"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Hôtel, ville ou pays..."
            />
            {search && (
              <button onClick={() => setSearch("")}>
                <X size={15} className="text-gray-400 hover:text-gray-600" />
              </button>
            )}
          </div>
          {search && (
            <p className="text-white/50 text-xs -mt-2">
              {currentList.length} résultat{currentList.length !== 1 ? 's' : ''} pour "{search}"
            </p>
          )}
        </div>
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">
          {[0,1,2,3].map(i => (
            <div key={i} onClick={() => { setBgIndex(i); setIsTransitioning(true); }}
              className={`h-2 rounded-full cursor-pointer transition-all duration-300 ${bgIndex === i ? 'bg-white w-6' : 'bg-white/40 w-2'}`} />
          ))}
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="flex flex-1 w-full">

        {/* ── DARK SIDEBAR ── */}
        <div
          className="w-72 shrink-0 sticky top-0 self-start flex flex-col z-40"
          style={{
            minHeight: 'calc(100vh - 80px)',
            background: 'linear-gradient(180deg, oklch(20% 0.04 265) 0%, oklch(18% 0.03 265) 100%)'
          }}
        >
          <div className="px-5 pt-6 pb-4 border-b border-white/8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center">
                  <SlidersHorizontal size={15} className="text-primary" />
                </div>
                <div>
                  <p className="text-sm font-black text-white tracking-tight">Filtrer</p>
                  <p className="text-[10px] text-white/60 font-medium">{currentList.length} résultats</p>
                </div>
              </div>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-primary/80 hover:text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-1.5 rounded-lg transition-all"
                >
                  <X size={10} /> Reset
                </button>
              )}
            </div>
          </div>

          <nav className="flex-1 py-3 overflow-y-auto">
            <FilterSection title="Prix / nuit (TND)" icon={DollarSign}>
              <div className="bg-white/5 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-white/8 rounded-xl px-3 py-1.5 text-center">
                    <p className="text-[9px] text-white/70 uppercase tracking-widest font-bold mb-0.5">Min</p>
                    <p className="text-sm font-black text-white">0</p>
                  </div>
                  <div className="flex-1 mx-3 h-px bg-white/10" />
                  <div className="bg-primary/20 border border-primary/30 rounded-xl px-3 py-1.5 text-center">
                    <p className="text-[9px] text-primary uppercase tracking-widest font-bold mb-0.5">Max</p>
                    <p className="text-sm font-black text-primary">{priceMax.toLocaleString()} TND</p>
                  </div>
                </div>
                <input
                  type="range" min={0} max={maxPossiblePrice} step={50}
                  value={priceMax}
                  onChange={e => setPriceMax(Number(e.target.value))}
                  className="range range-primary range-xs w-full"
                />
                <div className="flex justify-between text-[9px] text-white/50 mt-2 font-bold">
                  <span>0</span>
                  <span>{maxPossiblePrice.toLocaleString()}</span>
                </div>
              </div>
            </FilterSection>

            <FilterSection title="Classement" icon={Trophy}>
              <div className="flex flex-col gap-1.5">
                {STARS_LIST.map(s => {
                  const active = selectedStars.includes(s);
                  return (
                    <button
                      key={s}
                      onClick={() => toggleStar(s)}
                      className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl transition-all duration-200 ${
                        active ? 'bg-white/15 shadow-inner' : 'hover:bg-white/6'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                        active ? 'bg-primary border-primary' : 'border-white/50'
                      }`}>
                        {active && <div className="w-1.5 h-1.5 rounded-sm bg-white" />}
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: s }).map((_, i) => (
                          <Star key={i} size={13} className="fill-yellow-400 text-yellow-400" />
                        ))}
                        {Array.from({ length: 5 - s }).map((_, i) => (
                          <Star key={`e-${i}`} size={13} className="text-white/35" />
                        ))}
                      </div>
                      <span className={`text-xs font-bold ml-auto ${active ? 'text-white' : 'text-white/70'}`}>
                        {s} {s === 1 ? 'étoile' : 'étoiles'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </FilterSection>

            <FilterSection title="Environnement" icon={Trees}>
              <div className="flex flex-col gap-1.5">
                {ENVIRONMENTS.map(env => {
                  const meta = ENV_META[env] || { icon: MapPin, color: "text-white/50", bg: "bg-white/8" };
                  const EnvIcon = meta.icon;
                  const active = selectedEnvs.includes(env);
                  return (
                    <button
                      key={env}
                      onClick={() => toggleEnv(env)}
                      className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl transition-all duration-200 ${
                        active ? 'bg-white/15' : 'hover:bg-white/6'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                        active ? meta.bg : 'bg-white/6'
                      }`}>
                        <EnvIcon size={14} className={active ? meta.color : 'text-white/60'} />
                      </div>
                      <span className={`text-sm font-semibold transition-colors ${active ? 'text-white' : 'text-white/80'}`}>
                        {ENV_LABELS[env]}
                      </span>
                      {active && <div className="ml-auto w-1.5 h-4 rounded-full bg-primary opacity-80" />}
                    </button>
                  );
                })}
              </div>
            </FilterSection>
          </nav>

          <div className="p-4 border-t border-white/8">
            <div className="bg-white/6 px-4 py-3 rounded-2xl flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="text-[10px] font-black uppercase text-white/60 tracking-widest">
                {currentList.length} résultats actifs
              </span>
            </div>
          </div>
        </div>

        {/* ── MAIN ── */}
        <div className="flex-1 min-w-0 p-8">

          {/* Date bar */}
          <div className="bg-white rounded-2xl border border-base-200 shadow-sm p-5 flex flex-col md:flex-row gap-4 items-end mb-4">
            <div className="flex-1">
              <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1 block">Arrivée</label>
              <input type="date" className="input input-bordered w-full"
                min={today} value={checkIn} onChange={e => handleCheckIn(e.target.value)} />
            </div>
            <div className="flex-1">
              <label className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1 block">Départ</label>
              <input type="date" className="input input-bordered w-full"
                min={checkIn || today} value={checkOut} onChange={e => handleCheckOut(e.target.value)} />
            </div>
            <button className="btn btn-primary px-10" onClick={saveDates}>Appliquer</button>
          </div>
          {dateError && <p className="text-error text-xs mb-4 font-medium">{dateError}</p>}

          {/* ── SMART SEARCH (AI / weather-aware) ── */}
          <div className="bg-white rounded-2xl border border-base-200 shadow-sm p-5 mb-8">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <Sparkles size={14} className="text-primary" />
              </div>
              <h3 className="font-black text-sm uppercase tracking-tight">Recherche intelligente</h3>
            </div>
            <p className="text-xs opacity-50 mb-3">
              Décrivez l'ambiance ou la météo souhaitée pour vos dates sélectionnées
              (ex: "hôtel ensoleillé en bord de mer", "destination chaude et sans pluie").
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                className="input input-bordered flex-1"
                placeholder='Ex: je veux un hôtel avec du soleil et pas de pluie...'
                value={smartQuery}
                onChange={e => setSmartQuery(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSmartSearch()}
              />
              <button
                className="btn btn-primary px-8"
                onClick={handleSmartSearch}
                disabled={smartLoading}
              >
                {smartLoading ? <span className="loading loading-spinner loading-sm" /> : "Rechercher"}
              </button>
            </div>

            {smartError && <p className="text-error text-xs mt-3 font-medium">{smartError}</p>}

            {smartResults && smartResults.length > 0 && (
              <div className="mt-5">
                <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-3">Résultats IA</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {smartResults.map(({ hotel, reason }) => (
                    <div
                      key={`${hotel._source}-${hotel.id}`}
                      onClick={() => navigate(hotel._source === "platform" ? `/hotels/users/${hotel.id}` : `/hotels/supplier/${hotel.id}`)}
                      className="bg-base-100 rounded-2xl border border-primary/20 p-4 cursor-pointer hover:shadow-md hover:border-primary transition-all"
                    >
                      <p className="font-bold text-sm">{hotel.name}</p>
                      <p className="text-xs opacity-50 flex items-center gap-1 mt-0.5">
                        <MapPin size={11} /> {hotel.city}, {hotel.country}
                      </p>
                      <p className="text-primary text-xs font-bold mt-2">{reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {smartResults && smartResults.length === 0 && !smartError && (
              <p className="text-xs opacity-40 mt-3">Aucun résultat correspondant trouvé.</p>
            )}
          </div>

          {/* Recommendations section */}
          {activeTab === "platform" && isLoggedIn && !recLoading && recommendedHotels.length > 0 && (
            <div className="mb-10">
              <h3 className="text-lg font-black uppercase mb-4">Recommandé pour vous</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {recommendedHotels.map(item => {
                  const hotel = item.hotel;
                  const firstImage = Array.isArray(hotel.images) ? hotel.images[0] : null;
                  return (
                    <div key={hotel.id} onClick={() => navigate(`/hotels/users/${hotel.id}`)}
                      className="bg-white rounded-2xl border border-base-200 shadow-sm cursor-pointer hover:shadow-md transition-all group overflow-hidden">
                      <div className="h-36 overflow-hidden bg-base-200">
                        {firstImage ? (
                          <img
                            src={getImageSrc(firstImage)}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            alt={hotel.name}
                            onError={e => { e.currentTarget.style.display = 'none'; }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-xs opacity-30">Pas d'image</span>
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <p className="font-bold text-sm">{hotel.name}</p>
                        <p className="text-xs opacity-50 flex items-center gap-1 mt-0.5">
                          <MapPin size={11} /> {hotel.city}, {hotel.country}
                        </p>
                        <p className="text-primary text-xs font-bold mt-1">{item.reason}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tabs + Sort */}
          <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
            <div className="flex items-center bg-base-200 rounded-2xl p-1 gap-1">
              {TABS.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                const count = tab.key === "platform" ? hotels.length : supplierHotels.length;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black uppercase tracking-tight transition-all duration-200
                      ${isActive ? "bg-white shadow-sm text-primary" : "text-base-content/50 hover:text-base-content"}`}
                  >
                    <Icon size={15} />
                    {tab.label}
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full
                      ${isActive ? "bg-primary/10 text-primary" : "bg-base-300 text-base-content/40"}`}>
                      {tab.key === "supplier" && supplierLoading ? "…" : count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs opacity-40 font-medium">Trier par</span>
              <select className="select select-bordered select-sm font-bold text-sm"
                value={sortBy} onChange={e => setSortBy(e.target.value)}>
                <option value="default">Par défaut</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
                <option value="stars-desc">Étoiles</option>
              </select>
            </div>
          </div>

          {/* Grid */}
          {currentLoading ? (
            <div className="flex justify-center py-32">
              <span className="loading loading-spinner loading-lg text-primary" />
            </div>

          ) : activeTab === "supplier" && supplierError ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <div className="bg-error/10 border border-error/20 rounded-2xl p-6 max-w-lg w-full">
                <p className="font-black text-error text-sm mb-2">Erreur — hôtels fournisseurs inaccessibles</p>
                <p className="text-xs font-mono bg-base-200 rounded-lg p-3 break-all">{supplierError}</p>
              </div>
            </div>

          ) : currentList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 opacity-30 gap-3 text-center">
              <Search size={40} />
              <p className="font-bold text-lg">Aucun hôtel trouvé</p>
              <button onClick={clearFilters} className="text-xs underline">Réinitialiser les filtres</button>
            </div>

          ) : activeTab === "platform" ? (
            <div data-tutorial="home-hotels" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredHotels.map(hotel => {
                const minPrice = getPlatformMinPrice(hotel);
                return (
                  <div key={hotel.id} onClick={() => navigate(`/hotels/users/${hotel.id}`)}
                    className="bg-white rounded-2xl border border-base-200 shadow-sm hover:shadow-lg cursor-pointer transition-all group overflow-hidden hover:-translate-y-0.5">
                    <div className="relative h-52 overflow-hidden">
                      {hotel.images?.[0] ? (
                        <img src={getImageSrc(hotel.images[0])}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          alt={hotel.name} />
                      ) : (
                        <div className="w-full h-full bg-base-200 flex items-center justify-center">
                          <span className="text-xs opacity-30">Pas d'image</span>
                        </div>
                      )}
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
                        <Star size={12} className="fill-yellow-400 text-yellow-400" />
                        <span className="text-xs font-black">{hotel.stars}</span>
                      </div>
                      {hotel.environment && (
                        <div className="absolute top-3 left-3 bg-primary text-primary-content text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg">
                          {ENV_LABELS[hotel.environment] ?? hotel.environment}
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <h3 className="font-black text-base leading-tight group-hover:text-primary transition-colors">{hotel.name}</h3>
                      <p className="text-xs opacity-50 flex items-center gap-1 mt-1">
                        <MapPin size={11} /> {hotel.city}, {hotel.country}
                      </p>
                      <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-200">
                        {minPrice ? (
                          <div>
                            <span className="text-primary font-black text-xl leading-none">{minPrice.toLocaleString()}</span>
                            <span className="text-xs opacity-40 ml-1">TND / nuit</span>
                          </div>
                        ) : (
                          <span className="text-xs opacity-30 italic">Prix non renseigné</span>
                        )}
                        <button className="btn btn-primary btn-sm rounded-xl px-5">Voir</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredSupplierHotels.map(hotel => {
                const minPrice = getSupplierMinPrice(hotel);
                const photoSrc = getSupplierImageSrc(hotel.photo);
                return (
                  <div key={hotel.id} onClick={() => navigate(`/hotels/supplier/${hotel.id}`)}
                    className="bg-white rounded-2xl border border-base-200 shadow-sm hover:shadow-lg cursor-pointer transition-all group overflow-hidden hover:-translate-y-0.5">
                    <div className="relative h-52 overflow-hidden">
                      {photoSrc ? (
                        <img src={photoSrc}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          alt={hotel.name} />
                      ) : (
                        <div className="w-full h-full bg-base-200 flex items-center justify-center">
                          <span className="text-xs opacity-30">Pas d'image</span>
                        </div>
                      )}
                      <div className="absolute top-3 left-3 bg-secondary text-secondary-content text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg flex items-center gap-1">
                        <Layers size={9} /> Fournisseur
                      </div>
                      {hotel.stars != null && hotel.stars > 0 && (
                        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
                          <Star size={12} className="fill-yellow-400 text-yellow-400" />
                          <span className="text-xs font-black">{hotel.stars}</span>
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <h3 className="font-black text-base leading-tight group-hover:text-primary transition-colors">{hotel.name}</h3>
                      {(hotel.city || hotel.country) && (
                        <p className="text-xs opacity-50 flex items-center gap-1 mt-1">
                          <MapPin size={11} /> {[hotel.city, hotel.country].filter(Boolean).join(", ")}
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-200">
                        {minPrice ? (
                          <div>
                            <span className="text-primary font-black text-xl leading-none">{minPrice.toLocaleString()}</span>
                            <span className="text-xs opacity-40 ml-1">TND / nuit</span>
                          </div>
                        ) : (
                          <span className="text-xs opacity-30 italic">Prix non renseigné</span>
                        )}
                        <button className="btn btn-primary btn-sm rounded-xl px-5">Voir</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}