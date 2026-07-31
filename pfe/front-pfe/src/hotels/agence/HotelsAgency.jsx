import React, { useEffect, useState, useRef } from 'react'
import Navbar from '../../components/Navbar'
import SidebarAgence from '../../components/SidebarAgence'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  MapPin,
  Settings,
  ShieldCheck,
  Clock,
  Languages,
  LayoutList,
  CalendarCheck,
  CalendarCheck2,
  TrendingUp,
  Banknote,
  Hourglass
} from 'lucide-react'
import api from '../../api/api'
import toast from 'react-hot-toast'

function HotelsAgency() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const scrollRef = useRef(null)
  const [stats, setStats] = useState(null)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [hotelRes, statsRes] = await Promise.all([
          api.get(`/hotels/${id}`),
          api.get(`/hotels/${id}/stats`),
        ])
        setData(hotelRes.data)
        setStats(statsRes.data)
      } catch (err) {
        toast.error('Erreur chargement')
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [id])

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current
      scrollRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth,
        behavior: 'smooth',
      })
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-base-200">
      <span className="loading loading-spinner loading-lg text-primary"></span>
    </div>
  )

  if (!data) return (
    <div className="text-center mt-20 opacity-50 font-bold">Hôtel non trouvé</div>
  )

  const starCount = parseInt(data.stars) || 0

  const statCards = [
    { label: 'Réservations totales', value: stats?.totalReservations ?? '—', icon: <CalendarCheck size={20} />, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Approuvées', value: stats?.approvedReservations ?? '—', icon: <CalendarCheck2 size={20} />, color: 'text-green-500', bg: 'bg-green-500/10' },
    { label: 'En attente', value: stats?.pendingReservations ?? 0, icon: <Hourglass size={20} />, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
    { label: "Taux d'occupation", value: stats ? `${stats.occupancyRate}%` : '—', icon: <TrendingUp size={20} />, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { label: 'Vos Revenus', value: stats ? `${stats.totalRevenue.toLocaleString()} TND` : '—', icon: <Banknote size={20} />, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  ]

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <SidebarAgence />
        <div className="flex-1 ml-64 p-10">
          <div className="max-w-6xl mx-auto space-y-10 pb-24">

            {/* BACK BUTTON */}
            <button 
              onClick={() => navigate(-1)} 
              className="flex items-center gap-2 text-sm opacity-50 hover:opacity-100 transition-all font-medium"
            >
              <ArrowLeft size={16} /> Retour
            </button>

            {/* HERO - Clean & Minimalist */}
            <div className="relative rounded-[40px] p-12 bg-gradient-to-br from-primary to-primary/70 text-white shadow-2xl overflow-hidden">
              <div className="absolute inset-0 bg-black/10 backdrop-blur-[2px]" />
              <div className="relative z-10 flex justify-between items-start">
                <div>
                  <h1 className="text-5xl font-extrabold tracking-tight">{data.name}</h1>
                  <p className="mt-3 flex items-center gap-2 text-white/80">
                    <MapPin size={16} /> {data.address}, {data.city}
                  </p>
                  <div className="flex gap-4 mt-8">
                    <button
                      onClick={() => navigate(`/agency/hotels/${id}/rooms`)}
                      className="btn bg-white text-primary hover:bg-white/90 rounded-xl px-6 shadow-lg border-none font-bold"
                    >
                      <LayoutList size={18} /> Gérer les Chambres
                    </button>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-xl px-8 py-5 rounded-3xl border border-white/20 text-center">
                  <p className="text-3xl font-bold">{starCount}</p>
                  <div className="text-yellow-400 text-sm">{"★".repeat(starCount) || "—"}</div>
                </div>
              </div>
            </div>

            {/* STATS GRID - 5 columns */}
            <div className="grid grid-cols-5 gap-4">
              {statCards.map(({ label, value, icon, color, bg }) => (
                <div key={label} className="bg-base-100 rounded-3xl p-5 border border-base-300 shadow-sm flex flex-col items-center justify-center gap-2 text-center cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all duration-150">
                  <div className={`${bg} ${color} p-3 rounded-2xl`}>{icon}</div>
                  <p className={`text-2xl font-black ${color}`}>{value}</p>
                  <p className="text-[10px] uppercase font-bold opacity-40 leading-tight tracking-wider">{label}</p>
                </div>
              ))}
            </div>

            {/* INFO GRID */}
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Informations Block */}
              <div className="bg-base-100 p-8 rounded-3xl shadow-md border border-base-300">
                <h2 className="font-bold text-lg mb-6 flex items-center gap-2 text-primary">
                  <Settings size={18} /> Informations
                </h2>
                <div className="space-y-4 text-sm">
                  <div className="flex justify-between border-b border-base-200 pb-2">
                    <span className="opacity-50">Environnement</span>
                    <span className="font-semibold">{data.environment}</span>
                  </div>
                  <div className="flex justify-between border-b border-base-200 pb-2">
                    <span className="opacity-50">Ville</span>
                    <span className="font-semibold">{data.city}</span>
                  </div>
                  <div className="flex justify-between border-b border-base-200 pb-2">
                    <span className="opacity-50">Capacité Totale</span>
                    <span className="font-semibold">{data.capacity} Voyageurs</span>
                  </div>
                </div>
              </div>

              {/* Règles Block */}
              <div className="bg-base-100 p-8 rounded-3xl shadow-md border border-base-300">
                <h2 className="font-bold text-lg mb-6 flex items-center gap-2 text-primary">
                  <Clock size={18} /> Règles & Horaires
                </h2>
                <div className="grid grid-cols-2 gap-6 text-sm">
                  <div>
                    <p className="opacity-50">Check-in</p>
                    <p className="font-semibold">{data.checkInFrom} → {data.checkInTo}</p>
                  </div>
                  <div>
                    <p className="opacity-50">Check-out</p>
                    <p className="font-semibold">{data.checkOutTo}</p>
                  </div>
                  <div>
                    <p className="opacity-50">Parking</p>
                    <p className={data.hasParking ? 'text-green-500 font-semibold' : 'text-red-500 font-semibold'}>
                      {data.hasParking ? 'Disponible' : 'Non Inclus'}
                    </p>
                  </div>
                  <div>
                    <p className="opacity-50">Petit-déjeuner</p>
                    <p className={data.hasBreakfast ? 'text-green-500 font-semibold' : 'text-red-500 font-semibold'}>
                      {data.hasBreakfast ? 'Inclus' : 'Non Inclus'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* SERVICES Block */}
            <div className="bg-base-100 p-8 rounded-3xl shadow-md border border-base-300">
              <h2 className="font-bold text-lg mb-6 flex items-center gap-2 text-primary">
                <ShieldCheck size={18} /> Services & Équipements
              </h2>
              <div className="mb-8">
                <p className="text-xs font-bold opacity-30 uppercase tracking-widest mb-3">Langues parlées</p>
                <div className="flex flex-wrap gap-2">
                  {data.languages?.map(lang => (
                    <span key={lang} className="px-3 py-1.5 text-xs bg-primary/10 text-primary rounded-lg font-bold">{lang}</span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold opacity-30 uppercase tracking-widest mb-3">Équipements de l'établissement</p>
                <div className="flex flex-wrap gap-3">
                  {data.amenities?.map(a => (
                    <span key={a} className="px-4 py-2 bg-base-200 rounded-xl flex items-center gap-2 text-sm font-medium">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary" /> {a}
                    </span>
                  ))}
                </div>
              </div>
            </div>

           

          </div>
        </div>
      </div>
    </div>
  )
}

export default HotelsAgency