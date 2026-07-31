import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import Sidebar from '../../components/Sidebar'
import {
  ChevronLeft, Pencil, Loader2,
  BedDouble, Bath,
  LayoutDashboard, ShieldCheck,
  Image as ImageIcon,
  CheckCircle, Users, Hash,
  CircleDollarSign
} from 'lucide-react'
import api from '../../api/api'
import toast from 'react-hot-toast'

const VIEW_LABELS = {
  MER: 'Vue sur la mer',
  PISCINE: 'Vue sur la piscine',
  JARDIN: 'Vue sur le jardin',
  VILLE: 'Vue sur la ville',
}

const PENSION_LABELS = {
  LPD: 'Petit-déjeuner',
  DP: 'Demi-pension',
  PC: 'Pension complète',
  ALL_IN: 'All Inclusive',
  AI_SOFT: 'All Inclusive Soft',
}

function parseBedTypes(bedTypes = []) {
  return bedTypes.reduce((acc, b) => {
    acc[b] = (acc[b] || 0) + 1
    return acc
  }, {})
}

const BED_LABELS = {
  simple: 'Simple',
  double: 'Double',
  king: 'King',
  grandKing: 'Grand King',
}

// Safe 2-decimal formatter
const fmt = (n) => parseFloat(n || 0).toFixed(2)

function RoomDetails() {
  const { id: hotelId, roomId } = useParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!roomId || roomId === 'undefined') return
    api.get(`/hotels/${hotelId}/rooms/${roomId}`)
      .then(res => setRoom(res.data))
      .catch(() => toast.error('Erreur de chargement'))
      .finally(() => setLoading(false))
  }, [hotelId, roomId])

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-base">
      <Loader2 className="animate-spin text-primary" size={32} />
    </div>
  )

  if (!room) return (
    <div className="h-screen flex items-center justify-center bg-base text-white/20 font-black uppercase text-2xl tracking-tighter">
      Chambre introuvable
    </div>
  )

  const price        = parseFloat(room.pricePerNight   || 0)
  const agencyRate   = parseFloat(room.agencyPercentage || 0)
  const agencyFee    = price * (agencyRate / 100)
  const hotelRevenue = price - agencyFee
  const totalValue   = price * (room.count || 1)

  const beds       = parseBedTypes(room.bedTypes || [])
  const totalBeds  = Object.values(beds).reduce((a, b) => a + b, 0)
  const viewLabel  = room.view    ? (VIEW_LABELS[room.view]       || room.view)    : null
  const pensionLabel = room.formule ? (PENSION_LABELS[room.formule] || room.formule) : null

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />

        <div style={{ marginLeft: '256px', padding: '32px', flex: 1 }}>
          <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

            {/* HEADER */}
            <div className="bg-primary text-primary-content rounded-2xl p-10 mb-5">
              <div className="flex justify-between items-start">
                <div className="flex gap-6">
                  <button onClick={() => navigate(-1)} className="btn btn-circle btn-sm">
                    <ChevronLeft size={18} />
                  </button>
                  <div>
                    <p className="text-xs opacity-70 mb-2">
                      CHAMBRE #{String(room.id).padStart(4, '0')} — {room.status}
                    </p>
                    <h1 className="text-4xl font-bold">{room.type}</h1>
                    <div className="flex gap-3 mt-4">
                      <div className="badge gap-2 p-4"><Users size={14} />{room.capacity} voyageurs</div>
                      <div className="badge gap-2 p-4"><BedDouble size={14} />{totalBeds} lits</div>
                      <div className="badge gap-2 p-4"><Hash size={14} />{room.count} unités</div>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => navigate(`/hotels/${hotelId}/rooms/edit/${room.id}`)}
                  className="btn bg-white"
                >
                  <Pencil size={14} /> Modifier
                </button>
              </div>
            </div>

            {/* FINANCE */}
            <div className="bg-white rounded-2xl p-6 mb-5 text-black">
              <h2 className="font-bold mb-4 flex items-center gap-2">
                <CircleDollarSign /> Finance
              </h2>

              <div className="flex gap-4 overflow-x-auto pb-2">
                <div className="min-w-[180px] bg-base-200 rounded-xl p-4">
                  <p className="text-xs opacity-50">Prix / nuit</p>
                  <p className="text-2xl font-bold">{fmt(price)}</p>
                  <p className="text-[10px] opacity-40">{room.currency || 'TND'}</p>
                </div>
                <div className="min-w-[180px] bg-base-200 rounded-xl p-4">
                  <p className="text-xs opacity-50">Commission ({agencyRate}%)</p>
                  <p className="text-xl text-error font-bold">{fmt(agencyFee)}</p>
                  <p className="text-[10px] opacity-40">{room.currency || 'TND'}</p>
                </div>
                <div className="min-w-[180px] bg-base-200 rounded-xl p-4">
                  <p className="text-xs opacity-50">Net hôtel</p>
                  <p className="text-2xl text-primary font-bold">{fmt(hotelRevenue)}</p>
                  <p className="text-[10px] opacity-40">{room.currency || 'TND'}</p>
                </div>
                <div className="min-w-[180px] bg-base-200 rounded-xl p-4">
                  <p className="text-xs opacity-50">Valeur totale ({room.count} unités)</p>
                  <p className="text-xl font-bold">{fmt(totalValue)}</p>
                  <p className="text-[10px] opacity-40">{room.currency || 'TND'}</p>
                </div>
              </div>

              {/* PROMOTION */}
              <div className="mt-6">
                <div className="flex items-center justify-between bg-base-200 rounded-xl p-4">
                  <span className="font-medium">Promotion active</span>
                  <span className={`badge ${room.discountPrice ? 'badge-success' : 'badge-error'}`}>
                    {room.discountPrice ? 'Oui' : 'Non'}
                  </span>
                </div>
                {room.discountPrice && (
                  <div className="mt-4 bg-primary text-primary-content rounded-xl p-4">
                    <p className="text-sm opacity-80">Prix promotionnel</p>
                    <p className="text-3xl font-bold">{fmt(room.discountPrice)}</p>
                    {room.discountExpires && (
                      <p className="text-xs mt-2 opacity-70">
                        Expire le {new Date(room.discountExpires).toLocaleDateString('fr-FR')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* GRID */}
            <div className="grid grid-cols-[1fr_340px] gap-5">
              <div className="flex flex-col gap-5">

                <div className="bg-white rounded-2xl p-8 text-black">
                  <h2 className="mb-4 font-bold flex items-center gap-2">
                    <LayoutDashboard size={16} /> Configuration
                  </h2>
                  <div className="mb-6">
                    <p className="text-sm opacity-50">Lits</p>
                    <div className="flex gap-2 flex-wrap mt-2">
                      {Object.entries(beds).map(([type, count]) => (
                        <span key={type} className="badge badge-outline">
                          {count}× {BED_LABELS[type] || type}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm opacity-50">Vue</p>
                      <p>{viewLabel || '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm opacity-50">Pension</p>
                      <p>{pensionLabel || '—'}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-8 text-black">
                  <h2 className="mb-4 font-bold flex items-center gap-2">
                    <ShieldCheck size={16} /> Équipements
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {(room.equipments || []).map((e, i) => (
                      <span key={i} className="badge badge-primary gap-1">
                        <CheckCircle size={12} /> {e}
                      </span>
                    ))}
                  </div>
                </div>

              </div>

              <div className="flex flex-col gap-5">
                <div className="bg-white rounded-2xl p-6 text-black">
                  <h2 className="mb-4 font-bold flex items-center gap-2">
                    <Bath size={16} /> Salle de bain
                  </h2>
                  <p className="mb-2">{room.isBathroomPrivate ? 'Privée' : 'Commune'}</p>
                  {(room.bathroomAmenities || []).map((a, i) => (
                    <div key={i} className="text-sm opacity-70">• {a}</div>
                  ))}
                </div>
              </div>
            </div>

            {/* IMAGES */}
            {(room.images || []).length > 0 && (
              <div className="bg-white rounded-2xl p-8 mt-5 text-black">
                <h2 className="mb-4 font-bold flex items-center gap-2">
                  <ImageIcon size={16} /> Galerie
                </h2>
                <div className="grid grid-cols-6 gap-3">
                  {room.images.map((url, i) => (
                    <img key={i} src={url} className="rounded-xl object-cover w-full aspect-square" />
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}

export default RoomDetails