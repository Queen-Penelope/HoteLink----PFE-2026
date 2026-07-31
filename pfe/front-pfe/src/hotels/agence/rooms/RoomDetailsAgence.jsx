import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../../../components/Navbar'
import SidebarAgence from '../../../components/SidebarAgence'
import {
  ChevronLeft, BedDouble, Bath, LayoutDashboard,
  ShieldCheck, CheckCircle, Users, CircleDollarSign,
  Pencil
} from 'lucide-react'
import api from '../../../api/api'
import toast from 'react-hot-toast'

const VIEW_LABELS = {
  MER: 'Vue sur la mer',
  PISCINE: 'Vue sur la piscine',
  JARDIN: 'Vue sur le jardin',
  VILLE: 'Vue sur la ville'
}

// Safe 2-decimal formatter
const fmt = (n) => parseFloat(n || 0).toFixed(2)

function RoomDetailsAgence() {
  const { id: hotelId, roomId } = useParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/hotels/${hotelId}/rooms/${roomId}`)
      .then(res => setRoom(res.data))
      .catch(() => toast.error('Erreur de chargement'))
      .finally(() => setLoading(false))
  }, [hotelId, roomId])

  if (loading || !room) return (
    <div className="h-screen flex items-center justify-center bg-base-200">
      <span className="loading loading-spinner loading-lg text-primary" />
    </div>
  )

  const price        = parseFloat(room.pricePerNight   || 0)
  const agencyRate   = parseFloat(room.agencyPercentage || 0)
  const agencyFee    = price * (agencyRate / 100)
  const hotelRevenue = price - agencyFee

  return (
    <div className="min-h-screen bg-base-200 lowercase">
      <Navbar />
      <div className="flex pt-20">
        <SidebarAgence />
        <div className="flex-1 ml-64 p-10">
          <div className="max-w-5xl mx-auto space-y-6">

            {/* 01. HERO HEADER */}
            <div className="bg-primary text-primary-content rounded-[3rem] p-12 shadow-2xl shadow-primary/20 relative overflow-hidden">
              <div className="relative z-10 flex justify-between items-start">
                <div className="flex gap-8">
                  <button
                    onClick={() => navigate(-1)}
                    className="btn btn-circle bg-white/10 hover:bg-white/20 border-none text-white backdrop-blur-md"
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="px-3 py-1 bg-white/20 rounded-full text-[9px] font-black uppercase tracking-widest backdrop-blur-sm">
                        id: {room.id}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                        room.status === 'Available' ? 'bg-success/20 text-success-content' : 'bg-error/20 text-error-content'
                      }`}>
                        {room.status}
                      </span>
                    </div>
                    <h1 className="text-5xl font-black italic tracking-tighter uppercase leading-none mb-4">
                      {room.type}
                    </h1>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2 bg-black/10 px-4 py-2 rounded-2xl border border-white/5">
                        <Users size={14} className="text-white/60" />
                        <span className="text-xs font-black">{room.capacity} pers.</span>
                      </div>
                      <div className="flex items-center gap-2 bg-black/10 px-4 py-2 rounded-2xl border border-white/5">
                        <BedDouble size={14} className="text-white/60" />
                        <span className="text-xs font-black">{room.count} unités</span>
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => navigate(`/agency/hotels/${hotelId}/rooms/edit/${room.id}`)}
                  className="btn btn-lg rounded-[20px] bg-white text-primary hover:bg-base-100 border-none font-black px-8 shadow-xl"
                >
                  <Pencil size={18} className="mr-2" /> modifier
                </button>
              </div>
              <div className="absolute -bottom-10 -right-10 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
            </div>

            {/* 02. FINANCE */}
            <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-base-300">
              <div className="flex items-center justify-between mb-8">
                <h2 className="font-black text-xl flex items-center gap-3 uppercase italic">
                  <CircleDollarSign size={24} className="text-primary" />
                  tarification & revenus
                </h2>
                <div className="badge badge-outline border-base-300 text-[10px] font-black uppercase px-4 py-3 opacity-40">
                  devise: {room.currency || 'TND'}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { label: 'prix public / nuit',  val: fmt(price),        sub: room.currency || 'TND', color: 'text-base-content' },
                  { label: 'commission agence',    val: `${agencyRate}%`,  sub: `= ${fmt(agencyFee)} ${room.currency || 'TND'}`, color: 'text-error' },
                  { label: 'revenu net hôtel',     val: fmt(hotelRevenue), sub: room.currency || 'TND', color: 'text-primary' },
                ].map((stat, i) => (
                  <div key={i} className="bg-base-200/50 border border-base-200 rounded-[2rem] p-6 hover:bg-base-200 transition-colors">
                    <p className="text-[10px] font-black opacity-40 uppercase tracking-[0.2em] mb-4">{stat.label}</p>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-3xl font-black tracking-tighter ${stat.color}`}>{stat.val}</span>
                      <span className="text-[10px] font-bold opacity-40 uppercase">{stat.sub}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* PROMOTION */}
              {room.discountPrice && (
                <div className="mt-6 bg-primary/5 border border-primary/10 rounded-[1.5rem] p-6">
                  <p className="text-[10px] font-black uppercase opacity-40 mb-2 tracking-widest">offre spéciale active</p>
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-black text-primary">{fmt(room.discountPrice)}</span>
                    <span className="text-[10px] font-bold opacity-40 uppercase">{room.currency || 'TND'} / nuit</span>
                    {room.discountExpires && (
                      <span className="text-[10px] opacity-40 ml-auto">
                        expire le {new Date(room.discountExpires).toLocaleDateString('fr-FR')}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 03. TECHNICAL & AMENITIES */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              <div className="bg-white rounded-[2.5rem] p-10 border border-base-300 shadow-sm">
                <h3 className="font-black text-lg flex items-center gap-3 mb-8 uppercase italic">
                  <LayoutDashboard size={20} className="text-primary" /> fiche technique
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center bg-base-50 p-4 rounded-2xl border border-base-200">
                    <span className="text-[10px] font-black uppercase opacity-40">vue de la chambre</span>
                    <span className="font-black text-xs">{VIEW_LABELS[room.view] || 'vue standard'}</span>
                  </div>
                  <div className="flex justify-between items-center bg-base-50 p-4 rounded-2xl border border-base-200">
                    <span className="text-[10px] font-black uppercase opacity-40">formule pension</span>
                    <span className="font-black text-xs text-primary">{room.formule || 'LPD'}</span>
                  </div>
                  <div className="flex justify-between items-center bg-base-50 p-4 rounded-2xl border border-base-200">
                    <span className="text-[10px] font-black uppercase opacity-40">salle de bain</span>
                    <span className="font-black text-xs italic">
                      {room.isBathroomPrivate ? 'privée' : 'partagée'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-[2.5rem] p-10 border border-base-300 shadow-sm">
                <h3 className="font-black text-lg flex items-center gap-3 mb-8 uppercase italic">
                  <ShieldCheck size={20} className="text-primary" /> équipements inclus
                </h3>
                <div className="flex flex-wrap gap-2">
                  {room.equipments?.length > 0 ? (
                    room.equipments.map((e, i) => (
                      <div key={i} className="flex items-center gap-2 px-4 py-2 bg-primary/5 text-primary rounded-xl text-[10px] font-black uppercase border border-primary/10">
                        <CheckCircle size={12} /> {e}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs opacity-30 italic">aucun équipement listé</p>
                  )}
                </div>
              </div>

            </div>

            {/* 04. SANITAIRES */}
            <div className="bg-white rounded-[2.5rem] p-10 border border-base-300 shadow-sm">
              <h3 className="font-black text-lg flex items-center gap-3 mb-8 uppercase italic text-black/40">
                <Bath size={20} className="text-primary" /> équipements sanitaires
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {room.bathroomAmenities?.map((item, i) => (
                  <div key={i} className="flex items-center gap-2 p-3 bg-base-200/50 rounded-xl">
                    <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                    <span className="text-[10px] font-black uppercase opacity-60">{item}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

export default RoomDetailsAgence