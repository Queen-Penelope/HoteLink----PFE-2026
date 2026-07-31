import React, { useEffect, useState } from 'react'
import Sidebar from '../components/SidebarAgence'
import Navbar from '../components/Navbar'
import {
  Building2, BedDouble, CalendarDays, Banknote, X,
  TrendingUp, TrendingDown, Sparkles, PercentCircle,
  ArrowUpRight, ChevronRight, CheckCircle2
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import api from '../api/api'

const PIE_COLORS = ['#8C0327', '#D85251', '#D2691E', '#A0522D', '#8B4513', '#C49A6C', '#6B3A2A']
const HOTEL_COLORS = ['#8C0327', '#D85251', '#D2691E', '#A0522D', '#C49A6C', '#6B3A2A', '#8B4513']

// ─── Skeleton primitives ──────────────────────────────────────────────────────
function Skeleton({ className = '', style = {} }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-base-300/60 ${className}`}
      style={style}
    />
  )
}

function KpiSkeleton() {
  return (
    <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm flex flex-col" style={{ padding: 28 }}>
      <div className="flex items-center justify-between mb-5">
        <Skeleton className="w-11 h-11 rounded-2xl" />
        <Skeleton className="w-4 h-4 rounded" />
      </div>
      <Skeleton className="w-24 h-3 mb-3" />
      <Skeleton className="w-32 h-9 mb-3" />
      <div className="flex items-center justify-between mt-1">
        <Skeleton className="w-20 h-3" />
        <Skeleton className="w-12 h-5 rounded-full" />
      </div>
    </div>
  )
}

function ChartSkeleton({ height = 280 }) {
  return (
    <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm" style={{ padding: '28px 32px' }}>
      <div className="flex items-start justify-between mb-6">
        <div className="space-y-2">
          <Skeleton className="w-48 h-4" />
          <Skeleton className="w-32 h-3" />
        </div>
        <div className="flex gap-4">
          {[80, 64, 96].map((w, i) => <Skeleton key={i} style={{ width: w }} className="h-3" />)}
        </div>
      </div>
      <Skeleton className="w-full rounded-2xl" style={{ height }} />
    </div>
  )
}

function PieSkeleton() {
  return (
    <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm" style={{ padding: 28 }}>
      <div className="space-y-2 mb-6">
        <Skeleton className="w-48 h-4" />
        <Skeleton className="w-32 h-3" />
      </div>
      <div className="flex items-center gap-8">
        <Skeleton className="w-44 h-44 rounded-full shrink-0" />
        <div className="flex-1 space-y-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="w-full h-4" />)}
        </div>
      </div>
    </div>
  )
}

// ─── Overlay ──────────────────────────────────────────────────────────────────
function Overlay({ onClose, children }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-base-100 relative flex flex-col w-full max-w-2xl rounded-3xl border border-base-300 shadow-2xl"
        style={{ padding: 40, maxHeight: '85vh' }}
      >
        <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost absolute top-4 right-4">
          <X size={14} />
        </button>
        {children}
      </div>
    </div>
  )
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────
function AreaTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-base-100 border border-base-300 rounded-2xl shadow-xl p-3 text-xs min-w-[150px]">
      <p className="font-bold mb-2 opacity-50 text-[11px]">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
          <span className="opacity-60 truncate max-w-[80px]">{p.name}</span>
          <span className="font-black ml-auto">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, delta, iconBg, iconColor, icon, onClick, children }) {
  return (
    <div
      onClick={onClick}
      className="bg-base-100 rounded-3xl border border-base-300 shadow-sm cursor-pointer hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-150 flex flex-col"
      style={{ padding: 28 }}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="p-3 rounded-2xl" style={{ background: iconBg, color: iconColor }}>
          {icon}
        </div>
        <ArrowUpRight size={16} className="opacity-20" />
      </div>
      <p className="text-sm opacity-50 font-medium mb-1">{label}</p>
      <p className="text-4xl font-black leading-none tracking-tight" style={{ color: iconColor }}>
        {value ?? '—'}
      </p>
      <div className="flex items-center justify-between mt-3">
        <p className="text-xs opacity-40">{sub}</p>
        {delta != null && (
          <span className={`text-xs font-bold flex items-center gap-1 px-2 py-0.5 rounded-full ${delta >= 0 ? 'bg-success/10 text-success' : 'bg-error/10 text-error'}`}>
            {delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {delta >= 0 ? '+' : ''}{delta}%
          </span>
        )}
      </div>
      {children}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function DashboardAgence() {
  const [summary, setSummary]         = useState(null)
  const [hotels, setHotels]           = useState(null)
  const [rooms, setRooms]             = useState(null)
  const [reservations, setReservations] = useState(null)
  const [revenue, setRevenue]         = useState(null)
  const [overlay, setOverlay]         = useState(null)
  const [generating, setGenerating]   = useState(false)
  const [generateError, setGenerateError]     = useState(null)
  const [generateSuccess, setGenerateSuccess] = useState(false)

  // ── Date modal state ──────────────────────────────────────────────────────
  const [showDateModal, setShowDateModal] = useState(false)
  const [dateRange, setDateRange]         = useState({ start: '', end: '' })
  const [minDate, setMinDate]             = useState('')

  useEffect(() => {
    api.get('/agency-dashboard/summary').then(r => {
      setSummary(r.data)
      if (r.data?.account_created_at) {
        setMinDate(r.data.account_created_at.split('T')[0])
      }
    }).catch(() => setSummary({}))
    api.get('/agency-dashboard/hotels').then(r => setHotels(r.data)).catch(() => setHotels([]))
    api.get('/agency-dashboard/rooms').then(r => setRooms(r.data)).catch(() => setRooms({}))
    api.get('/agency-dashboard/reservations').then(r => setReservations(r.data)).catch(() => setReservations({}))
    api.get('/agency-dashboard/revenue').then(r => setRevenue(r.data)).catch(() => setRevenue([]))
  }, [])

  // ── Derived values ────────────────────────────────────────────────────────
  const occupationRate = rooms?.total > 0
    ? Math.round((rooms.reserved / rooms.total) * 100) : 0

  const revenueArr = revenue ?? []
  const revenueThisMonth = revenueArr[0]?.net_revenue ?? summary?.revenue_this_month ?? null
  const revenuePrev = revenueArr[1]?.net_revenue ?? null
  const revenueDelta = revenueThisMonth != null && revenuePrev != null
    ? Math.round(((revenueThisMonth - revenuePrev) / (revenuePrev || 1)) * 100) : null

  const perHotelTrend = reservations?.per_hotel_trend ?? []
  const hotelNames = perHotelTrend.length > 0
    ? Object.keys(perHotelTrend[0]).filter(k => k !== 'month' && k !== 'label') : []
  const roomTypeBreakdown = reservations?.room_type_breakdown ?? []

  const today = new Date().toISOString().split('T')[0]

  // ── Open date modal ───────────────────────────────────────────────────────
  const handleGenerateReport = () => {
    setGenerateError(null)
    setGenerateSuccess(false)
    const todayDate = new Date()
    const before30 = new Date(todayDate)
    before30.setDate(todayDate.getDate() - 30)
    setDateRange({
      start: before30.toISOString().split('T')[0],
      end:   todayDate.toISOString().split('T')[0],
    })
    setShowDateModal(true)
  }

  // ── Generate with date range ──────────────────────────────────────────────
  const handleConfirmGenerate = async (useRange) => {
    setShowDateModal(false)
    setGenerateError(null)
    setGenerateSuccess(false)
    try {
      setGenerating(true)
      let url = '/agency-dashboard/report'
      if (useRange && dateRange.start && dateRange.end) {
        url += `?from=${dateRange.start}&to=${dateRange.end}`
      }
      const res = await api.get(url, { responseType: 'blob' })
      const contentType = res.headers?.['content-type'] ?? ''
      if (!contentType.includes('application/pdf')) {
        const text = await res.data.text()
        let msg = 'Erreur lors de la génération du rapport.'
        try { const p = JSON.parse(text); msg = p.message || p.error || msg } catch {}
        setGenerateError(msg)
        return
      }
      const blobUrl = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `rapport_agence_${new Date().toISOString().slice(0, 10)}.pdf`
      a.click()
      URL.revokeObjectURL(blobUrl)
      setGenerateSuccess(true)
      setTimeout(() => setGenerateSuccess(false), 4000)
    } catch (err) {
      let msg = 'Erreur lors de la génération du rapport.'
      if (err?.response?.data) {
        try {
          const text = await err.response.data.text?.()
          const parsed = JSON.parse(text ?? '{}')
          msg = parsed.message || parsed.error || msg
        } catch {}
      }
      setGenerateError(msg)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />

        <div className="flex-1 ml-64 p-10">
          <div className="max-w-6xl mx-auto pb-24 space-y-6">

            {/* HEADER */}
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-40 mb-2">
                  Tableau de bord
                </p>
                <h1 className="text-4xl font-black uppercase tracking-tighter italic">
                  Vue d'ensemble <span className="text-primary">Agence</span>
                </h1>
              </div>

              <div className="flex flex-col items-end gap-2">
                <button
                  className={`btn gap-2 rounded-2xl font-bold ${generateSuccess ? 'btn-success' : 'btn-primary'}`}
                  disabled={generating}
                  onClick={handleGenerateReport}
                >
                  {generating ? (
                    <><span className="loading loading-spinner loading-xs" />Génération en cours…</>
                  ) : generateSuccess ? (
                    <><CheckCircle2 size={16} />Rapport téléchargé !</>
                  ) : (
                    <><Sparkles size={16} />Générer un rapport</>
                  )}
                </button>
                {generateError && (
                  <div className="flex items-start gap-2 bg-error/10 border border-error/20 rounded-2xl px-3 py-2 max-w-xs">
                    <p className="text-xs text-error font-bold leading-snug">{generateError}</p>
                    <button
                      className="text-error/60 hover:text-error shrink-0 mt-0.5"
                      onClick={() => setGenerateError(null)}
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* KPI ROW */}
            <div className="grid grid-cols-4 gap-4">
              {summary === null ? (
                <>{[0,1,2,3].map(i => <KpiSkeleton key={i} />)}</>
              ) : (
                <>
                  <KpiCard
                    icon={<Building2 size={20} />}
                    iconBg="rgba(140,3,39,0.1)" iconColor="hsl(var(--p))"
                    label="Hôtels" value={summary?.total_hotels ?? 0}
                    sub="Établissements actifs"
                    onClick={() => setOverlay('hotels')}
                  />
                  <KpiCard
                    icon={<BedDouble size={20} />}
                    iconBg="rgba(216,82,81,0.1)" iconColor="#D85251"
                    label="Chambres" value={summary?.total_rooms ?? 0}
                    sub="Toutes propriétés"
                    onClick={() => setOverlay('rooms')}
                  />
                  <KpiCard
                    icon={<CalendarDays size={20} />}
                    iconBg="rgba(210,105,30,0.1)" iconColor="#D2691E"
                    label="Réservations" value={summary?.total_reservations ?? 0}
                    sub="Ce mois"
                    onClick={() => setOverlay('reservations')}
                  />
                  <KpiCard
                    icon={<Banknote size={20} />}
                    iconBg="rgba(160,82,45,0.1)" iconColor="#A0522D"
                    label="Revenus" delta={revenueDelta}
                    value={revenueThisMonth != null
                      ? `${revenueThisMonth.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} TND`
                      : '0 TND'}
                    sub="Mois en cours"
                    onClick={() => setOverlay('revenue')}
                  >
                    {revenue !== null && (
                      <div className="mt-4 flex items-end gap-0.5 h-8">
                        {[...revenueArr].slice(0, 6).reverse().map((m, i, arr) => {
                          const max = Math.max(...arr.map(x => x.net_revenue), 1)
                          const pct = Math.max((m.net_revenue / max) * 100, 5)
                          const isLast = i === arr.length - 1
                          return (
                            <div key={m.month ?? i} className="flex-1 rounded-t-sm transition-all"
                              style={{ height: `${pct}%`, background: isLast ? '#A0522D' : 'rgba(160,82,45,0.2)' }} />
                          )
                        })}
                      </div>
                    )}
                  </KpiCard>
                </>
              )}
            </div>

            {/* ROW 2: Pie + Occupation */}
            <div className="grid gap-4" style={{ gridTemplateColumns: '1.6fr 1fr' }}>
              {reservations === null ? <PieSkeleton /> : (
                <div
                  onClick={() => setOverlay('rooms-pie')}
                  className="bg-base-100 rounded-3xl border border-base-300 shadow-sm cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all group"
                  style={{ padding: 28 }}
                >
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <p className="font-bold text-base">Répartition par type de chambre</p>
                      <p className="text-xs opacity-40 mt-1">Réservations approuvées</p>
                    </div>
                    <ChevronRight size={16} className="opacity-20 group-hover:opacity-60 transition-opacity" />
                  </div>
                  {roomTypeBreakdown.length === 0 ? (
                    <div className="h-44 flex items-center justify-center opacity-20 text-sm italic">Aucune donnée</div>
                  ) : (
                    <div className="flex items-center gap-8">
                      <div style={{ width: 180, height: 180, flexShrink: 0 }}>
                        <ResponsiveContainer width={180} height={180}>
                          <PieChart width={180} height={180}>
                            <Pie data={roomTypeBreakdown} dataKey="count" nameKey="type"
                              cx="50%" cy="50%" innerRadius={50} outerRadius={82}
                              paddingAngle={3} strokeWidth={0}>
                              {roomTypeBreakdown.map((_, i) => (
                                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(v, n) => [`${v} rés.`, n]}
                              contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="flex flex-col gap-3 flex-1">
                        {roomTypeBreakdown.map((item, i) => (
                          <div key={item.type} className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                            <span className="text-xs opacity-60 flex-1 truncate">{item.type}</span>
                            <span className="text-xs font-black"
                              style={{ color: PIE_COLORS[i % PIE_COLORS.length] }}>
                              {item.percentage}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {rooms === null ? (
                <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm flex flex-col" style={{ padding: 28 }}>
                  <div className="flex items-center gap-3 mb-6">
                    <Skeleton className="w-11 h-11 rounded-2xl" />
                    <div className="space-y-2">
                      <Skeleton className="w-32 h-3" />
                      <Skeleton className="w-24 h-3" />
                    </div>
                  </div>
                  <div className="flex flex-col items-center justify-center flex-1 gap-4">
                    <Skeleton className="w-36 h-36 rounded-full" />
                    <Skeleton className="w-40 h-3" />
                  </div>
                </div>
              ) : (
                <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm flex flex-col" style={{ padding: 28 }}>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 rounded-2xl" style={{ background: 'rgba(20,184,166,0.1)', color: '#14b8a6' }}>
                      <PercentCircle size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-sm">Taux d'occupation</p>
                      <p className="text-xs opacity-40">Chambres réservées / total</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-center justify-center flex-1 gap-4">
                    <div style={{ position: 'relative', width: 140, height: 140 }}>
                      <ResponsiveContainer width={140} height={140}>
                        <PieChart width={140} height={140}>
                          <Pie
                            data={[
                              { name: 'Réservées', value: rooms?.reserved ?? 0 },
                              { name: 'Disponibles', value: Math.max(rooms?.available ?? 1, 1) },
                            ]}
                            dataKey="value" cx="50%" cy="50%"
                            innerRadius={46} outerRadius={62}
                            startAngle={90} endAngle={-270} strokeWidth={0}
                          >
                            <Cell fill="#14b8a6" />
                            <Cell fill="rgba(128,128,128,0.1)" />
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex items-center justify-center flex-col">
                        <span className="text-3xl font-black" style={{ color: '#14b8a6' }}>
                          {occupationRate}<span className="text-lg">%</span>
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-5 text-xs opacity-50">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-teal-500" />
                        {rooms?.reserved ?? 0} réservées
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-base-300" />
                        {rooms?.available ?? 0} libres
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* AREA CHART */}
            {reservations === null ? <ChartSkeleton /> : (
              <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm" style={{ padding: '28px 32px' }}>
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <p className="font-bold text-base">Réservations par hôtel</p>
                    <p className="text-xs opacity-40 mt-1">3 derniers mois</p>
                  </div>
                  <div className="flex flex-wrap gap-4 justify-end">
                    {hotelNames.map((name, i) => (
                      <div key={name} className="flex items-center gap-1.5 text-xs opacity-50">
                        <span className="w-3 h-3 rounded-sm"
                          style={{ background: HOTEL_COLORS[i % HOTEL_COLORS.length] }} />
                        {name}
                      </div>
                    ))}
                  </div>
                </div>
                {perHotelTrend.length === 0 ? (
                  <div className="h-48 flex items-center justify-center opacity-20 text-sm italic">
                    Aucune donnée disponible
                  </div>
                ) : (
                  <div style={{ width: '100%', height: 280 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={perHotelTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <defs>
                          {hotelNames.map((name, i) => (
                            <linearGradient key={name} id={`ag-${i}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={HOTEL_COLORS[i % HOTEL_COLORS.length]} stopOpacity={0.25} />
                              <stop offset="95%" stopColor={HOTEL_COLORS[i % HOTEL_COLORS.length]} stopOpacity={0.02} />
                            </linearGradient>
                          ))}
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.08)" />
                        <XAxis dataKey="label" tick={{ fontSize: 12, opacity: 0.45 }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, opacity: 0.45 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<AreaTooltip />} />
                        {hotelNames.map((name, i) => (
                          <Area key={name} type="monotone" dataKey={name} name={name}
                            stroke={HOTEL_COLORS[i % HOTEL_COLORS.length]} strokeWidth={2.5}
                            fill={`url(#ag-${i})`}
                            dot={{ r: 5, fill: HOTEL_COLORS[i % HOTEL_COLORS.length], strokeWidth: 0 }}
                            activeDot={{ r: 7, strokeWidth: 0 }}
                          />
                        ))}
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>

      {/* ── OVERLAYS ── */}

      {overlay === 'hotels' && (
        <Overlay onClose={() => setOverlay(null)}>
          <h2 className="text-xl font-extrabold mb-1">Hôtels récents</h2>
          <p className="text-xs opacity-40 mb-6">Ajoutés au cours du dernier mois</p>
          <div className="flex-1 overflow-y-auto space-y-2" style={{ minHeight: 0 }}>
            {hotels === null ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <Skeleton key={i} className="w-full h-14" />)}
              </div>
            ) : (() => {
              const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 30)
              const recent = (hotels ?? []).filter(h => new Date(h.created_at) >= cutoff)
              if (!recent.length) return (
                <p className="text-center opacity-30 py-12 text-sm italic">Aucun hôtel ajouté ce mois-ci</p>
              )
              return recent.map((h, i) => (
                <div key={h.id ?? i} className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-base-200/60 hover:bg-base-200 transition-colors">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-primary bg-primary/10">
                    <Building2 size={16} />
                  </div>
                  <span className="font-semibold text-sm">{h.name}</span>
                  <span className="text-xs opacity-30 ml-auto">
                    {new Date(h.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              ))
            })()}
          </div>
        </Overlay>
      )}

      {overlay === 'rooms' && (
        <Overlay onClose={() => setOverlay(null)}>
          <h2 className="text-xl font-extrabold mb-1">État des chambres</h2>
          <p className="text-xs opacity-40 mb-6">Toutes propriétés confondues</p>
          <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
            {rooms === null ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-28 rounded-2xl" />
                  <Skeleton className="h-28 rounded-2xl" />
                </div>
                <Skeleton className="h-6 rounded-full" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="rounded-2xl p-6 text-center bg-success/10 border border-success/20">
                    <p className="text-4xl font-black text-success mb-1">{rooms?.available ?? 0}</p>
                    <p className="text-sm opacity-50">Disponibles</p>
                  </div>
                  <div className="rounded-2xl p-6 text-center bg-primary/10 border border-primary/20">
                    <p className="text-4xl font-black text-primary mb-1">{rooms?.reserved ?? 0}</p>
                    <p className="text-sm opacity-50">Réservées</p>
                  </div>
                </div>
                {rooms?.total > 0 && (
                  <div>
                    <div className="flex justify-between text-xs opacity-40 mb-2">
                      <span>Taux d'occupation</span>
                      <span className="font-bold">{occupationRate}%</span>
                    </div>
                    <div className="h-3 rounded-full bg-base-200 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700 bg-primary"
                        style={{ width: `${occupationRate}%` }} />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Overlay>
      )}

      {overlay === 'reservations' && (
        <Overlay onClose={() => setOverlay(null)}>
          <h2 className="text-xl font-extrabold mb-1">Réservations du mois</h2>
          <p className="text-xs opacity-40 mb-6">30 derniers jours</p>
          <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
            {reservations === null ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  {[1,2,3].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
                </div>
                <Skeleton className="h-14 rounded-2xl" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'En attente', value: reservations?.pending, cls: 'text-warning bg-warning/10 border-warning/20' },
                    { label: 'Approuvées', value: reservations?.approved, cls: 'text-success bg-success/10 border-success/20' },
                    { label: 'Annulées',   value: reservations?.canceled, cls: 'text-error bg-error/10 border-error/20' },
                  ].map(({ label, value, cls }) => (
                    <div key={label} className={`rounded-2xl p-6 text-center border ${cls}`}>
                      <p className="text-4xl font-black mb-1">{value ?? '—'}</p>
                      <p className="text-sm opacity-60">{label}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-2xl p-4 bg-base-200/60 text-center">
                  <span className="text-xs opacity-40">Total · </span>
                  <span className="text-sm font-black">
                    {((reservations?.pending ?? 0) + (reservations?.approved ?? 0) + (reservations?.canceled ?? 0))} réservations
                  </span>
                </div>
              </>
            )}
          </div>
        </Overlay>
      )}

      {overlay === 'revenue' && (
        <Overlay onClose={() => setOverlay(null)}>
          <h2 className="text-xl font-extrabold mb-1">Revenus nets par mois</h2>
          <p className="text-xs opacity-40 mb-5">5 derniers mois · réservations approuvées</p>
          <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
            {revenue === null ? (
              <div className="space-y-3">
                {[1,2,3,4,5].map(i => <Skeleton key={i} className="w-full h-12 rounded-xl" />)}
                <Skeleton className="w-full rounded-2xl" style={{ height: 140 }} />
              </div>
            ) : (
              <>
                <table className="w-full text-sm mb-6">
                  <thead className="sticky top-0 bg-base-100 z-10">
                    <tr className="border-b border-base-200">
                      <th className="text-left py-2.5 font-semibold opacity-40 text-xs">Mois</th>
                      <th className="text-right py-2.5 font-semibold opacity-40 text-xs">Revenus nets</th>
                      <th className="text-right py-2.5 font-semibold opacity-40 text-xs">Évolution</th>
                    </tr>
                  </thead>
                  <tbody>
                    {revenueArr.slice(0, 5).map((m, i) => {
                      const prev = revenueArr[i + 1]
                      const delta = prev ? m.net_revenue - prev.net_revenue : null
                      const pct = prev && prev.net_revenue > 0
                        ? Math.round((delta / prev.net_revenue) * 100) : null
                      return (
                        <tr key={m.month ?? i} className="border-b border-base-200/60 hover:bg-base-200/40 transition-colors">
                          <td className="py-3.5 font-medium capitalize">{m.label ?? m.month}</td>
                          <td className="py-3.5 text-right font-black text-success">
                            {m.net_revenue.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            <span className="text-xs font-normal opacity-40 ml-1">TND</span>
                          </td>
                          <td className="py-3.5 text-right">
                            {pct === null
                              ? <span className="text-xs opacity-30">—</span>
                              : <span className={`text-xs font-bold inline-flex items-center gap-1 ${pct >= 0 ? 'text-success' : 'text-error'}`}>
                                {pct >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                {pct >= 0 ? '+' : ''}{pct}%
                              </span>
                            }
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {revenueArr.length > 1 && (
                  <div style={{ width: '100%', height: 140 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={[...revenueArr].slice(0, 5).reverse()} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                        <defs>
                          <linearGradient id="rev-grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#A0522D" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#A0522D" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.08)" />
                        <XAxis dataKey="label" tick={{ fontSize: 10, opacity: 0.45 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, opacity: 0.45 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: 'none', fontSize: 11 }} />
                        <Area type="monotone" dataKey="net_revenue" name="Revenus (TND)"
                          stroke="#A0522D" strokeWidth={2.5} fill="url(#rev-grad)"
                          dot={{ r: 4, fill: '#A0522D', strokeWidth: 0 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </>
            )}
          </div>
        </Overlay>
      )}

      {overlay === 'rooms-pie' && (
        <Overlay onClose={() => setOverlay(null)}>
          <h2 className="text-xl font-extrabold mb-1">Répartition par type de chambre</h2>
          <p className="text-xs opacity-40 mb-6">Réservations approuvées uniquement</p>
          <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
            {reservations === null ? (
              <div className="flex gap-8 items-center">
                <Skeleton className="w-56 h-56 rounded-full shrink-0" />
                <div className="flex-1 space-y-4">
                  {[1,2,3,4].map(i => <Skeleton key={i} className="w-full h-8 rounded-xl" />)}
                </div>
              </div>
            ) : roomTypeBreakdown.length === 0 ? (
              <p className="text-center opacity-30 py-12 text-sm italic">Aucune donnée disponible</p>
            ) : (
              <div className="flex gap-8 items-center">
                <div style={{ width: 220, height: 220, flexShrink: 0 }}>
                  <ResponsiveContainer width={220} height={220}>
                    <PieChart width={220} height={220}>
                      <Pie data={roomTypeBreakdown} dataKey="count" nameKey="type"
                        cx="50%" cy="50%" innerRadius={62} outerRadius={100} paddingAngle={3} strokeWidth={0}>
                        {roomTypeBreakdown.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v, n) => [`${v} rés.`, n]}
                        contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-4">
                  {roomTypeBreakdown.map((item, i) => (
                    <div key={item.type}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                          <span className="text-sm font-semibold">{item.type}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black" style={{ color: PIE_COLORS[i % PIE_COLORS.length] }}>
                            {item.percentage}%
                          </span>
                          <span className="text-xs opacity-40">({item.count})</span>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-base-200 overflow-hidden">
                        <div className="h-full rounded-full"
                          style={{ width: `${item.percentage}%`, background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Overlay>
      )}

      {/* ── DATE RANGE MODAL ─────────────────────────────────────────────────── */}
      {showDateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)' }}
          onClick={(e) => e.target === e.currentTarget && setShowDateModal(false)}
        >
          <div className="bg-base-100 relative flex flex-col w-full max-w-sm rounded-3xl border border-base-300 shadow-2xl" style={{ padding: 36 }}>
            <button
              onClick={() => setShowDateModal(false)}
              className="btn btn-sm btn-circle btn-ghost absolute top-4 right-4"
            >
              <X size={14} />
            </button>

            <p className="text-lg font-extrabold mb-1">Générer un rapport</p>
            <p className="text-xs opacity-40 mb-6">
              Choisissez la période à analyser, ou générez un rapport général sur toutes les données.
            </p>

            {/* Option A — General report */}
            <button
              className="w-full flex items-center gap-3 rounded-2xl border border-base-300 hover:border-primary hover:bg-primary/5 transition-all mb-4 text-left"
              style={{ padding: '14px 18px' }}
              onClick={() => handleConfirmGenerate(false)}
            >
              <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
                <Sparkles size={16} />
              </div>
              <div>
                <p className="text-sm font-bold">Rapport général</p>
                <p className="text-[11px] opacity-40 mt-0.5">Toutes les données depuis le début du contrat</p>
              </div>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-px bg-base-300" />
              <span className="text-[10px] font-bold opacity-30 uppercase tracking-widest">ou</span>
              <div className="flex-1 h-px bg-base-300" />
            </div>

            {/* Option B — Custom period */}
            <p className="text-xs font-semibold opacity-50 mb-3 uppercase tracking-wider">Période personnalisée</p>
            <div className="space-y-3 mb-6">
              <div>
                <label className="text-xs font-semibold opacity-50 block mb-1.5">Date de début</label>
                <input
                  type="date"
                  className="input input-bordered w-full rounded-2xl text-sm"
                  min={minDate || undefined}
                  max={dateRange.end || today}
                  value={dateRange.start}
                  onChange={e => setDateRange(r => ({ ...r, start: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-xs font-semibold opacity-50 block mb-1.5">Date de fin</label>
                <input
                  type="date"
                  className="input input-bordered w-full rounded-2xl text-sm"
                  min={dateRange.start}
                  max={today}
                  value={dateRange.end}
                  onChange={e => setDateRange(r => ({ ...r, end: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button className="btn rounded-2xl flex-1" onClick={() => setShowDateModal(false)}>
                Annuler
              </button>
              <button
                className="btn btn-primary rounded-2xl flex-[2] gap-2"
                disabled={!dateRange.start || !dateRange.end}
                onClick={() => handleConfirmGenerate(true)}
              >
                <CalendarDays size={14} />
                Rapport sur la période
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default DashboardAgence