import React, { useState, useEffect, useMemo } from 'react'
import { Search, TrendingUp, Hotel, Wallet, Clock, Percent } from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis,
  Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import Navbar from '../components/Navbar'
import SidebarAgence from '../components/SidebarAgence'
import api from '../api/api'
import toast from 'react-hot-toast'

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-neutral text-neutral-content text-xs font-bold rounded-2xl px-5 py-3 shadow-2xl border border-white/10 backdrop-blur-xl">
      <p className="opacity-40 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-black">
          {p.value?.toLocaleString()} TND
        </p>
      ))}
    </div>
  )
}

function StatCard({ title, value, sub, icon, delay = 0, variant = "default" }) {
  const bgClass = variant === "primary" ? "bg-primary text-white" : "bg-white text-base-content"
  const iconClass = variant === "primary" ? "bg-white/20 text-white" : "bg-primary/10 text-primary"
  const opacityClass = variant === "primary" ? "opacity-70" : "opacity-40"
  return (
    <div
      className={`group rounded-3xl border border-base-100 p-6 flex flex-col gap-4 hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 relative overflow-hidden ${bgClass}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between">
        <div className={`p-3 rounded-2xl group-hover:scale-110 transition-transform duration-300 ${iconClass}`}>
          {icon}
        </div>
      </div>
      <div>
        <p className={`text-[10px] font-black uppercase tracking-[0.5em] ${opacityClass}`}>{title}</p>
        <h4 className="text-3xl font-black mt-1 tracking-tighter">{value}</h4>
        {sub && <p className="text-sm mt-2 opacity-60 font-medium">{sub}</p>}
      </div>
    </div>
  )
}

const StatusBadge = ({ status }) => {
  const map = {
    PENDING:  { label: 'En attente', cls: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
    APPROVED: { label: 'Approuvée',  cls: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
    CANCELED: { label: 'Annulée',    cls: 'bg-red-500/10 text-red-600 border-red-500/20' },
  }
  const { label, cls } = map[status] || { label: status, cls: 'bg-base-200 text-base-content' }
  return (
    <span className={`text-[10px] font-black uppercase tracking-widest border px-4 py-1.5 rounded-2xl ${cls}`}>
      {label}
    </span>
  )
}

// ─── Commission Math ──────────────────────────────────────────
// room price = 150 TND, agencyPct = 15%, platformPct = 20%
//   agencyGross = 150 × 15%    = 22.50  (agency earns this from the room price)
//   platformCut = 22.50 × 20%  =  4.50  (admin takes this from the agency gross)
//   agencyNet   = 22.50 - 4.50 = 18.00  ← what agency actually pockets
//   hotelShare  = 150 - 22.50  = 127.50 ← hotel's money, never the agency's
function calcCommission(reservation, platformFeePercent) {
  const totalPrice  = reservation.totalPrice || 0
  const agencyPct   = reservation.room?.agencyPercentage ?? 0
  const platformPct = platformFeePercent ?? 0
  const agencyGross = totalPrice * (agencyPct / 100)
  const platformCut = agencyGross * (platformPct / 100)
  const agencyNet   = agencyGross - platformCut
  const hotelShare  = totalPrice - agencyGross
  return { agencyGross, platformCut, agencyNet, hotelShare }
}

export default function ReservationAgence() {
  const [reservations, setReservations]             = useState([])
  const [platformFeePercent, setPlatformFeePercent] = useState(0)
  const [loading, setLoading]                       = useState(true)
  const [filter, setFilter]                         = useState('PENDING')
  const [search, setSearch]                         = useState('')

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [resRes, contractRes] = await Promise.all([
        api.get('/reservations/agency'),
        api.get('/contracts/mine'),
      ])
      setReservations(resRes.data)
      setPlatformFeePercent(contractRes.data?.platformFeePercent ?? 0)
    } catch {
      toast.error("Impossible de récupérer les données")
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (id, status) => {
    try {
      await api.patch(`/reservations/${id}/status`, { status })
      toast.success(status === 'APPROVED' ? 'Réservation acceptée ✓' : 'Réservation annulée')
      fetchData()
    } catch {
      toast.error("Échec de l'opération")
    }
  }

  const summaryStats = useMemo(() => {
    const approved = reservations.filter(r => r.status === 'APPROVED')
    let totalAgencyNet = 0, totalPlatformCut = 0, totalClientPaid = 0
    approved.forEach(r => {
      const { agencyNet, platformCut } = calcCommission(r, platformFeePercent)
      totalAgencyNet   += agencyNet
      totalPlatformCut += platformCut
      totalClientPaid  += r.totalPrice || 0
    })
    return {
      totalAgencyNet,
      totalPlatformCut,
      totalClientPaid,
      pendingCount: reservations.filter(r => r.status === 'PENDING').length,
    }
  }, [reservations, platformFeePercent])

  const revenueByDay = useMemo(() => {
    const map = {}
    reservations
      .filter(r => r.status === 'APPROVED')
      .forEach(r => {
        const day = new Date(r.checkIn).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
        const { agencyNet } = calcCommission(r, platformFeePercent)
        map[day] = (map[day] || 0) + agencyNet
      })
    return Object.entries(map).slice(-14).map(([date, rev]) => ({ date, rev }))
  }, [reservations, platformFeePercent])

  const filteredReservations = reservations.filter(r =>
    r.status === filter &&
    (r.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
     r.room?.hotel?.name?.toLowerCase().includes(search.toLowerCase()))
  )

  if (loading) {
    return (
      <div className="bg-base-200 min-h-screen flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    )
  }

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <SidebarAgence />
        <div className="flex-1 ml-64 p-8 lg:p-10 space-y-10">

          {/* Header */}
          <div className="flex justify-between items-end">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-40">Finance & Agence</p>
              <h1 className="text-5xl font-black tracking-tighter">Tableau de Bord</h1>
            </div>
            <div className="flex gap-2 bg-white p-2 rounded-2xl border border-base-100 shadow-sm">
              <div className="px-4 py-2 text-center">
                <p className="text-[9px] font-black uppercase opacity-40">Total Réservations</p>
                <p className="font-bold">{reservations.length}</p>
              </div>
              <div className="px-4 py-2 text-center border-l border-base-100">
                <p className="text-[9px] font-black uppercase opacity-40">Commission Plateforme</p>
                <p className="font-bold text-primary">{platformFeePercent}%</p>
              </div>
            </div>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            <StatCard
              variant="primary"
              title="Mes Gains Net"
              value={`${summaryStats.totalAgencyNet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TND`}
              sub={`Après commission plateforme (${platformFeePercent}%)`}
              icon={<Wallet size={22} />}
            />
            <StatCard
              title="Commission Plateforme"
              value={`${summaryStats.totalPlatformCut.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TND`}
              sub={`${platformFeePercent}% de mon brut agence`}
              icon={<Percent size={22} />}
            />
            <StatCard
              title="Chiffre d'Affaire"
              value={`${summaryStats.totalClientPaid.toLocaleString()} TND`}
              sub="Total payé par clients"
              icon={<TrendingUp size={22} />}
            />
            <StatCard
              title="Actions Requises"
              value={summaryStats.pendingCount}
              sub="Demandes en attente"
              icon={<Clock size={22} />}
            />
          </div>

          {/* Reservations Table */}
          <div className="bg-white rounded-3xl border border-base-100 overflow-hidden shadow-sm">
            <div className="px-8 py-6 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-lg font-black">Historique des Ventes</p>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-base-content/40" size={18} />
                  <input
                    type="text"
                    placeholder="Rechercher..."
                    className="input input-bordered w-64 pl-11 bg-base-50 rounded-2xl"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="join">
                  {['PENDING', 'APPROVED', 'CANCELED'].map(s => (
                    <button key={s} onClick={() => setFilter(s)} className={`join-item btn btn-sm px-4 font-black ${filter === s ? 'btn-primary' : 'btn-ghost'}`}>
                      {s === 'PENDING' ? 'Attente' : s === 'APPROVED' ? 'Payées' : 'Annulées'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                  <tr className="text-xs uppercase tracking-widest font-black opacity-40 border-b">
                    <th className="pl-8 py-5">Client & Hôtel</th>
                    <th>Check-in</th>
                    <th>Total Client</th>
                    <th>% Contrat</th>
                    <th>Brut Agence</th>
                    <th>- Plateforme ({platformFeePercent}%)</th>
                    <th className="text-success">= Net Agence</th>
                    <th className="pr-8 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReservations.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-16 opacity-40 text-sm font-bold">
                        Aucune réservation trouvée
                      </td>
                    </tr>
                  )}
                  {filteredReservations.map(res => {
                    const agencyPct = res.room?.agencyPercentage ?? 0
                    const { agencyGross, platformCut, agencyNet } = calcCommission(res, platformFeePercent)
                    return (
                      <tr key={res.id} className="group hover:bg-base-50/70 border-b last:border-none transition-all">
                        <td className="pl-8 py-5">
                          <div className="flex flex-col">
                            <span className="font-bold">{res.user?.name}</span>
                            <span className="text-[11px] opacity-50 flex items-center gap-1">
                              <Hotel size={12} /> {res.room?.hotel?.name}
                            </span>
                          </div>
                        </td>
                        <td className="text-xs font-medium">{new Date(res.checkIn).toLocaleDateString()}</td>
                        <td className="font-bold">
                          {res.totalPrice?.toLocaleString()} <span className="text-[10px] opacity-40">TND</span>
                        </td>
                        <td>
                          <div className="badge badge-outline gap-1 font-black text-[10px] px-3 py-3 border-primary/30 text-primary">
                            <Percent size={10} /> {agencyPct}
                          </div>
                        </td>
                        <td className="text-xs font-bold opacity-50">
                          {agencyGross.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TND
                        </td>
                        <td className="text-xs font-bold text-error opacity-70">
                          -{platformCut.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TND
                        </td>
                        <td>
                          <span className="font-black text-success text-lg">
                            +{agencyNet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="pr-8 text-right">
                          {res.status === 'PENDING' ? (
                            <div className="flex justify-end gap-2">
                              <button onClick={() => handleAction(res.id, 'CANCELED')} className="btn btn-ghost btn-xs text-error">Refuser</button>
                              <button onClick={() => handleAction(res.id, 'APPROVED')} className="btn btn-primary btn-xs px-4 rounded-lg">Approuver</button>
                            </div>
                          ) : <StatusBadge status={res.status} />}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Revenue Chart */}
          <div className="bg-white rounded-3xl border border-base-100 p-8 shadow-sm">
            <h3 className="text-xl font-black mb-6 tracking-tight flex items-center gap-2">
              <TrendingUp className="text-primary" /> Croissance de mes revenus nets
            </h3>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueByDay}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#570df8" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#570df8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="rev" stroke="#570df8" strokeWidth={4} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}