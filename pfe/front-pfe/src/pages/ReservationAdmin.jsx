import React, { useEffect, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Navbar from '../components/Navbar'
import {
  X, TrendingUp, Clock, ShieldCheck, BarChart3,
} from 'lucide-react'
import api from '../api/api'
import toast from 'react-hot-toast'
import { Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

function Overlay({ onClose, children }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-base-100 w-full relative overflow-hidden shadow-2xl"
        style={{ maxWidth: 760, borderRadius: 32, padding: '40px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
      >
        <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost absolute top-4 right-4">
          <X size={15} />
        </button>
        {children}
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

const calcAdminShare = (reservation) => {
  const total        = reservation.totalPrice ?? 0
  const agencyPct    = reservation.room?.agencyPercentage ?? 0
  const platformPct  = reservation.room?.agency?.contract?.platformFeePercent ?? 0
  const isAdminRoom  = !reservation.room?.agencyId || reservation.room?.agency?.role === 'ADMIN'

  if (isAdminRoom) {
    return total * (agencyPct / 100)
  } else {
    const agencyGross = total * (agencyPct / 100)
    return agencyGross * (platformPct / 100)
  }
}

// ─── Reservation Stats Popup ──────────────────────────────────────────────────
function ReservationStatsPopup({ stats, onClose }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const agencyBookings = stats?.agencyBookings ?? 0
  const directBookings = stats?.directBookings ?? 0
  const total = agencyBookings + directBookings || 1

  const chartData = {
    labels: ['Agences', 'Plateforme (admin)'],
    datasets: [
      {
        data: [agencyBookings, directBookings],
        backgroundColor: ['#a78bfa', '#34d399'],
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 12 } } },
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: Math.max(1, Math.ceil(Math.max(agencyBookings, directBookings) / 5)),
          font: { size: 11 },
        },
        grid: { color: 'rgba(128,128,128,0.1)' },
      },
    },
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-base-100 rounded-3xl border border-base-300 p-6 w-full max-w-md shadow-2xl">

        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] opacity-40 mb-1">
              Répartition des réservations
            </p>
            <h2 className="text-lg font-black uppercase tracking-tight italic">
              Agences <span className="text-primary">vs</span> Plateforme
            </h2>
          </div>
          <button
            className="btn btn-sm btn-ghost btn-circle text-base-content/50 hover:bg-base-200"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="bg-base-200 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: '#a78bfa' }} />
              <p className="text-xs font-bold opacity-50">Agences</p>
            </div>
            <p className="text-3xl font-black">{agencyBookings}</p>
            <p className="text-[11px] opacity-40 mt-0.5">
              {Math.round((agencyBookings / total) * 100)}% du total
            </p>
          </div>
          <div className="bg-base-200 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: '#34d399' }} />
              <p className="text-xs font-bold opacity-50">Plateforme (admin)</p>
            </div>
            <p className="text-3xl font-black">{directBookings}</p>
            <p className="text-[11px] opacity-40 mt-0.5">
              {Math.round((directBookings / total) * 100)}% du total
            </p>
          </div>
        </div>

        {/* Bar chart */}
        <div style={{ position: 'relative', width: '100%', height: 180 }}>
          <Bar data={chartData} options={chartOptions} />
        </div>

        <p className="text-[11px] opacity-30 text-center mt-4 font-bold">
          Réservations non annulées · toutes périodes
        </p>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
function ReservationAdmin() {
  const [data, setData]           = useState({ reservations: [], stats: null })
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [filter, setFilter]       = useState('PENDING')
  const [overlay, setOverlay]     = useState(null)
  const [showStats, setShowStats] = useState(false)

  const fetchData = async () => {
    try {
      const res = await api.get('/reservations/admin/manage')
      console.log('SAMPLE RESERVATION:', res.data.reservations?.[0])
      setData(res.data)
    } catch (err) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleAction = async (id, action) => {
    try {
      await api.patch(`/reservations/${id}/${action}`)
      toast.success(`Réservation ${action === 'approve' ? 'approuvée' : 'annulée'}`)
      fetchData()
    } catch (err) {
      toast.error("L'action a échoué")
    }
  }

  const filtered = data.reservations.filter(r =>
    r.status === filter &&
    (r.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
     r.room?.hotel?.name?.toLowerCase().includes(search.toLowerCase()))
  )

  const totalAdminProfit = data.reservations
    .filter(r => r.status !== 'CANCELED')
    .reduce((sum, r) => sum + calcAdminShare(r), 0)

  if (loading) return (
    <div className="bg-base-200 min-h-screen flex items-center justify-center">
      <div className="loading loading-spinner loading-lg text-primary" />
    </div>
  )

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />

        <div className="flex-1 ml-64 p-10">
          <div className="max-w-6xl mx-auto pb-24 space-y-8">

            {/* HEADER */}
            <div className="flex justify-between items-end">
              <div>
                <h1 className="text-5xl font-black uppercase tracking-tighter italic">
                  Gestion des <span className="text-primary">Réservations</span>
                </h1>
                <p className="text-sm opacity-40 mt-1">Espace opérationnel · Contrôle des stocks</p>
              </div>

              <button
                className="btn btn-primary btn-sm gap-2 rounded-xl"
                onClick={() => setShowStats(true)}
                title="Voir la répartition agences vs plateforme"
              >
                <BarChart3 size={16} />
                <span className="text-xs font-bold">Taux de competition</span>
              </button>
            </div>

            {/* STAT CARDS */}
            <div className="grid grid-cols-4 gap-5">
              <div className="bg-base-100 rounded-3xl p-7 border border-base-300 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="bg-amber-500/10 text-amber-500 p-3 rounded-2xl"><Clock size={22} /></div>
                  <span className="text-xs font-black uppercase opacity-40 tracking-widest">En Attente</span>
                </div>
                <p className="text-5xl font-black text-amber-500">{data.stats?.pendingCount ?? 0}</p>
              </div>

              <div className="bg-base-100 rounded-3xl p-7 border border-base-300 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="bg-emerald-500/10 text-emerald-500 p-3 rounded-2xl"><ShieldCheck size={22} /></div>
                  <span className="text-xs font-black uppercase opacity-40 tracking-widest">Confirmées</span>
                </div>
                <p className="text-5xl font-black text-emerald-500">{data.stats?.approvedCount ?? 0}</p>
              </div>

              <div className="bg-base-100 rounded-3xl p-7 border border-base-300 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="bg-indigo-500/10 text-indigo-500 p-3 rounded-2xl"><TrendingUp size={22} /></div>
                  <span className="text-xs font-black uppercase opacity-40 tracking-widest">Volume Total</span>
                </div>
                <p className="text-5xl font-black text-indigo-500">{data.reservations.length}</p>
              </div>

              <div className="bg-base-100 rounded-3xl p-7 border border-base-300 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="bg-green-500/10 text-green-500 p-3 rounded-2xl">
                    <span className="text-lg font-black">TND</span>
                  </div>
                  <span className="text-xs font-black uppercase opacity-40 tracking-widest">Profit Net</span>
                </div>
                <p className="text-3xl font-black text-green-500">
                  {totalAdminProfit.toFixed(2)}
                </p>
                <p className="text-xs opacity-40 mt-1">Toutes réservations actives</p>
              </div>
            </div>

            {/* TABLE */}
            <div className="bg-base-100 rounded-[2.5rem] border border-base-300 shadow-sm overflow-hidden">
              <div className="px-8 py-6 border-b border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-base-100/50">
                <h3 className="font-black italic uppercase tracking-tight text-xl text-primary">
                  Flux des demandes
                </h3>

                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="Rechercher client ou hôtel..."
                    className="input input-sm bg-base-200 border-none rounded-xl pl-4 w-56"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <div className="join">
                    {['PENDING', 'APPROVED', 'CANCELED'].map(s => (
                      <button
                        key={s}
                        onClick={() => setFilter(s)}
                        className={`join-item btn btn-sm px-4 font-black ${filter === s ? 'btn-primary' : 'btn-ghost'}`}
                      >
                        {s === 'PENDING' ? 'Attente' : s === 'APPROVED' ? 'Confirmées' : 'Annulées'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="table w-full">
                  <thead>
                    <tr className="text-[10px] font-black uppercase tracking-[0.2em] opacity-30 border-b">
                      <th className="pl-8 py-5">Client</th>
                      <th>Hôtel</th>
                      <th>Dates</th>
                      <th>Status</th>
                      <th>Prix total</th>
                      <th>% Admin</th>
                      <th>Profit Admin</th>
                      <th>Source</th>
                      <th className="pr-8 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={9} className="text-center py-16 opacity-40 text-sm font-bold">
                          Aucune réservation trouvée
                        </td>
                      </tr>
                    )}

                    {filtered.map((res) => {
                      const isAdminRoom = !res.room?.agencyId || res.room?.agency?.role === 'ADMIN'
                      const agencyPct   = res.room?.agencyPercentage ?? 0
                      const platformPct = res.room?.agency?.contract?.platformFeePercent ?? 0
                      const profit      = calcAdminShare(res)

                      return (
                        <tr key={res.id} className="group hover:bg-base-50/70 border-b">
                          <td className="pl-8 py-5">
                            <div className="font-black text-sm">{res.user?.name}</div>
                            <div className="text-xs opacity-40">{res.user?.email}</div>
                          </td>

                          <td>
                            <div className="font-bold text-xs uppercase">{res.room?.hotel?.name}</div>
                          </td>

                          <td className="text-xs font-medium">
                            {new Date(res.checkIn).toLocaleDateString()} →{' '}
                            {new Date(res.checkOut).toLocaleDateString()}
                          </td>

                          <td><StatusBadge status={res.status} /></td>

                          <td className="text-sm font-bold">
                            {res.totalPrice?.toFixed(2)} TND
                          </td>

                          <td className="text-xs font-bold opacity-60">
                            {isAdminRoom
                              ? `${agencyPct}% (direct)`
                              : `${platformPct}% sur ${agencyPct}% agence`
                            }
                          </td>

                          <td className="text-sm font-black text-primary">
                            {profit.toFixed(2)} TND
                          </td>

                          <td>
                            <span className={`text-[10px] font-black uppercase tracking-widest border px-3 py-1 rounded-2xl ${
                              isAdminRoom
                                ? 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20'
                                : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                            }`}>
                              {isAdminRoom ? 'Direct' : 'Agence'}
                            </span>
                          </td>

                          <td className="pr-8 text-right">
                            {res.status === 'PENDING' ? (
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => handleAction(res.id, 'cancel')}
                                  className="btn btn-ghost btn-xs text-error"
                                >
                                  Refuser
                                </button>
                                <button
                                  onClick={() => handleAction(res.id, 'approve')}
                                  className="btn btn-primary btn-xs"
                                >
                                  Approuver
                                </button>
                              </div>
                            ) : (
                              <StatusBadge status={res.status} />
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>

                  {filtered.length > 0 && (
                    <tfoot>
                      <tr className="border-t-2 border-base-300 bg-base-200/50">
                        <td colSpan={4} className="pl-8 py-4 text-xs font-black uppercase opacity-40">
                          Totaux ({filtered.length} réservations)
                        </td>
                        <td className="py-4 text-sm font-black">
                          {filtered.reduce((s, r) => s + (r.totalPrice ?? 0), 0).toFixed(2)} TND
                        </td>
                        <td />
                        <td className="py-4 text-sm font-black text-primary">
                          {filtered.reduce((s, r) => s + calcAdminShare(r), 0).toFixed(2)} TND
                        </td>
                        <td colSpan={2} />
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Reservation Stats Popup */}
      {showStats && (
        <ReservationStatsPopup
          stats={data.stats}
          onClose={() => setShowStats(false)}
        />
      )}
    </div>
  )
}

export default ReservationAdmin