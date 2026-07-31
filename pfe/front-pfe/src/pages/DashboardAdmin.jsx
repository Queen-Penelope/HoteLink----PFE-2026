import React, { useEffect, useState } from 'react'
import Sidebar from '../components/Sidebar'
import Navbar from '../components/Navbar'
import {
  CalendarDays, Banknote, Hourglass, X,
  TrendingUp, TrendingDown, Award, Building2,
  Sparkles, ArrowUpRight, ChevronRight, CheckCircle2,
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import api from '../api/api'

const PIE_COLORS = ['#6366f1', '#f59e0b', '#22c55e', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6']

// ─── Skeletons ────────────────────────────────────────────────────────────────
function Skeleton({ className = '', style = {} }) {
  return <div className={`animate-pulse rounded-xl bg-base-300/60 ${className}`} style={style} />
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
      <div className="bg-base-100 relative flex flex-col w-full max-w-2xl rounded-3xl border border-base-300 shadow-2xl" style={{ padding: 40, maxHeight: '85vh' }}>
        <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost absolute top-4 right-4"><X size={14} /></button>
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
        <div className="p-3 rounded-2xl" style={{ background: iconBg, color: iconColor }}>{icon}</div>
        <ArrowUpRight size={16} className="opacity-20" />
      </div>
      <p className="text-sm opacity-50 font-medium mb-1">{label}</p>
      <p className="text-4xl font-black leading-none tracking-tight" style={{ color: iconColor }}>{value ?? '—'}</p>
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
function DashboardAdmin() {
  const [summary, setSummary]               = useState(null)
  const [trend, setTrend]                   = useState(null)
  const [breakdown, setBreakdown]           = useState(null)
  const [monthlyRevenue, setMonthlyRevenue] = useState(null)
  const [agencies, setAgencies]             = useState(null)
  const [overlay, setOverlay]               = useState(null)
  const [generating, setGenerating]         = useState(false)
  const [generateError, setGenerateError]   = useState(null)
  const [generateSuccess, setGenerateSuccess] = useState(false)

  // ── Date modal state ──────────────────────────────────────────────────────
  const [showDateModal, setShowDateModal] = useState(false)
  const [dateRange, setDateRange]         = useState({ start: '', end: '' })
  const [minDate, setMinDate]             = useState('')

  useEffect(() => {
    api.get('/dashboard/summary').then(r => setSummary(r.data)).catch(() => setSummary({}))
    api.get('/dashboard/reservations-trend').then(r => setTrend(r.data)).catch(() => setTrend([]))
    api.get('/dashboard/rooms-breakdown').then(r => setBreakdown(r.data)).catch(() => setBreakdown([]))
    api.get('/dashboard/monthly-revenue').then(r => setMonthlyRevenue(r.data)).catch(() => setMonthlyRevenue([]))
    api.get('/dashboard/agencies-performance').then(r => setAgencies(r.data)).catch(() => setAgencies([]))
    api.get('/dashboard/report-date-bounds').then(r => setMinDate(r.data.minDate)).catch(() => setMinDate(''))
  }, [])

  // ── Derived ──────────────────────────────────────────────────────────────
  const revArr   = monthlyRevenue ?? []
  const revThis  = revArr[0]?.net_revenue ?? null
  const revPrev  = revArr[1]?.net_revenue ?? null
  const revDelta = revThis != null && revPrev != null
    ? Math.round(((revThis - revPrev) / (revPrev || 1)) * 100) : null

  const trendDelta = trend?.length >= 2
    ? (trend[trend.length - 1]?.total ?? 0) - (trend[trend.length - 2]?.total ?? 0)
    : null

  // ── Open date modal ───────────────────────────────────────────────────────
  const handleGenerateReport = () => {
    setGenerateError(null)
    setGenerateSuccess(false)
    // Default dates: last 30 days → today
    const today = new Date()
    const before30 = new Date(today)
    before30.setDate(today.getDate() - 30)
    setDateRange({
      start: before30.toISOString().split('T')[0],
      end:   today.toISOString().split('T')[0],
    })
    setShowDateModal(true)
  }

  // ── Generate with specific date range ────────────────────────────────────
  const handleConfirmGenerate = async (useRange) => {
    setShowDateModal(false)
    setGenerateError(null)
    setGenerateSuccess(false)
    try {
      setGenerating(true)

      // Build query string only when the admin picked a specific period
      let queryString = ''
      if (useRange && dateRange.start && dateRange.end) {
        const params = new URLSearchParams()
        params.append('startDate', dateRange.start)
        params.append('endDate', dateRange.end)
        queryString = `?${params.toString()}`
      }

      const res = await api.get(`/dashboard/report-data${queryString}`, { responseType: 'blob' })

      const contentType = res.headers?.['content-type'] ?? ''
      if (!contentType.includes('application/pdf')) {
        const text = await res.data.text()
        let msg = 'Erreur lors de la génération du rapport.'
        try {
          const parsed = JSON.parse(text)
          msg = parsed.message || parsed.error || msg
        } catch {}
        setGenerateError(msg)
        return
      }

      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `rapport_admin_${new Date().toISOString().slice(0, 10)}.pdf`
      a.click()
      URL.revokeObjectURL(url)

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

  const today = new Date().toISOString().split('T')[0]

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
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-40 mb-2">Administration</p>
                <h1 className="text-4xl font-black uppercase tracking-tighter italic">
                  Tableau de <span className="text-primary">Bord</span>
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
                <>{[0, 1, 2, 3].map(i => <KpiSkeleton key={i} />)}</>
              ) : (
                <>
                  <KpiCard icon={<CalendarDays size={20} />} iconBg="rgba(99,102,241,0.1)" iconColor="#6366f1"
                    label="Réservations" value={summary?.reservations_last_30_days ?? 0} sub="30 derniers jours" onClick={() => setOverlay('trend')} />
                  <KpiCard icon={<Hourglass size={20} />} iconBg="rgba(245,158,11,0.1)" iconColor="#f59e0b"
                    label="En attente" value={summary?.pending_reservations ?? 0} sub="Approbation requise" />
                  <KpiCard icon={<Building2 size={20} />} iconBg="rgba(20,184,166,0.1)" iconColor="#14b8a6"
                    label="Hôtels" value={summary?.total_hotels ?? 0} sub="Sur la plateforme" onClick={() => setOverlay('agencies')} />
                  <KpiCard icon={<Banknote size={20} />} iconBg="rgba(34,197,94,0.1)" iconColor="#22c55e"
                    label="Revenus nets" delta={revDelta}
                    value={revThis != null
                      ? `${revThis.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} TND`
                      : `${(summary?.net_revenue_last_30_days ?? 0).toLocaleString('fr-FR')} TND`}
                    sub="Mois en cours" onClick={() => setOverlay('revenue')}
                  >
                    {monthlyRevenue !== null && (
                      <div className="mt-4 flex items-end gap-0.5 h-8">
                        {[...revArr].slice(0, 6).reverse().map((m, i, arr) => {
                          const max = Math.max(...arr.map(x => x.net_revenue), 1)
                          const pct = Math.max((m.net_revenue / max) * 100, 5)
                          return <div key={m.month ?? i} className="flex-1 rounded-t-sm transition-all"
                            style={{ height: `${pct}%`, background: i === arr.length - 1 ? '#22c55e' : 'rgba(34,197,94,0.2)' }} />
                        })}
                      </div>
                    )}
                  </KpiCard>
                </>
              )}
            </div>

            {/* ROW 2: Pie + Agency performance */}
            <div className="grid gap-4" style={{ gridTemplateColumns: '1.6fr 1fr' }}>
              {breakdown === null ? <PieSkeleton /> : (
                <div onClick={() => setOverlay('rooms')} className="bg-base-100 rounded-3xl border border-base-300 shadow-sm cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all group" style={{ padding: 28 }}>
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <p className="font-bold text-base">Répartition des types de chambres</p>
                      <p className="text-xs opacity-40 mt-1">Réservations approuvées</p>
                    </div>
                    <ChevronRight size={16} className="opacity-20 group-hover:opacity-60 transition-opacity" />
                  </div>
                  {breakdown.length === 0 ? (
                    <div className="h-44 flex items-center justify-center opacity-20 text-sm italic">Aucune donnée</div>
                  ) : (
                    <div className="flex items-center gap-8">
                      <div style={{ width: 180, height: 180, flexShrink: 0 }}>
                        <ResponsiveContainer width={180} height={180}>
                          <PieChart width={180} height={180}>
                            <Pie data={breakdown} dataKey="count" nameKey="type" cx="50%" cy="50%" innerRadius={50} outerRadius={82} paddingAngle={3} strokeWidth={0}>
                              {breakdown.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                            </Pie>
                            <Tooltip formatter={(v, n) => [`${v} rés.`, n]} contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="flex flex-col gap-3 flex-1">
                        {breakdown.map((item, i) => (
                          <div key={item.type} className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                            <span className="text-xs opacity-60 flex-1 truncate">{item.type}</span>
                            <span className="text-xs font-black" style={{ color: PIE_COLORS[i % PIE_COLORS.length] }}>{item.percentage}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {agencies === null ? (
                <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm flex flex-col" style={{ padding: 28 }}>
                  <div className="flex items-center justify-between mb-8"><Skeleton className="w-32 h-5" /><Skeleton className="w-6 h-6 rounded" /></div>
                  <div className="space-y-5 flex-1">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-between"><Skeleton className="w-28 h-3" /><Skeleton className="w-14 h-3" /></div>
                        <Skeleton className="w-full h-1.5 rounded-full" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div onClick={() => setOverlay('agencies')} className="bg-base-100 rounded-3xl border border-base-300 shadow-sm cursor-pointer hover:shadow-xl transition-all flex flex-col group" style={{ padding: 28 }}>
                  <div className="flex items-center justify-between mb-8">
                    <p className="font-black text-xl italic uppercase tracking-tighter">Top Agences</p>
                    <Award size={20} className="text-indigo-500 group-hover:scale-125 transition-transform" />
                  </div>
                  <div className="space-y-5 flex-1">
                    {agencies.slice(0, 5).map((agency, i) => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-between text-[10px] font-black uppercase italic">
                          <span className="truncate max-w-[130px] opacity-60">{i + 1}. {agency.name}</span>
                          <span className="text-indigo-500">{agency.count} rés.</span>
                        </div>
                        <div className="h-1.5 bg-base-200 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500 transition-all duration-700" style={{ width: `${agency.percentage}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 text-[9px] font-black uppercase text-center opacity-30 italic group-hover:opacity-100 transition-opacity">Voir tous les partenaires →</p>
                </div>
              )}
            </div>

            {/* AREA CHART */}
            {trend === null ? <ChartSkeleton /> : (
              <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm" style={{ padding: '28px 32px' }}>
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <p className="font-bold text-base">Flux d'activité hebdomadaire</p>
                    <p className="text-xs opacity-40 mt-1">4 dernières semaines</p>
                  </div>
                  <div className="flex items-center gap-4">
                    {[['#6366f1', 'Total'], ['#22c55e', 'Approuvées'], ['#f59e0b', 'En attente'], ['#ef4444', 'Annulées']].map(([c, l]) => (
                      <div key={l} className="flex items-center gap-1.5 text-[10px] font-black uppercase opacity-40 italic">
                        <span className="w-2 h-2 rounded-full" style={{ background: c }} />{l}
                      </div>
                    ))}
                    {trendDelta !== null && (
                      <span className={`text-[10px] font-black px-3 py-1.5 rounded-full flex items-center gap-1 ${trendDelta >= 0 ? 'text-success bg-success/10' : 'text-error bg-error/10'}`}>
                        {trendDelta >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {Math.abs(trendDelta)} cette sem.
                      </span>
                    )}
                  </div>
                </div>
                {trend.length === 0 ? (
                  <div className="h-48 flex items-center justify-center opacity-20 text-sm italic">Aucune donnée disponible</div>
                ) : (
                  <div style={{ width: '100%', height: 280 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="g-total" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.06} />
                        <XAxis dataKey="week" tick={{ fontSize: 10, fontWeight: 'bold', opacity: 0.4 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fontWeight: 'bold', opacity: 0.4 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<AreaTooltip />} />
                        <Area type="monotone" dataKey="total" name="Total" stroke="#6366f1" strokeWidth={3} fill="url(#g-total)" dot={{ r: 4, fill: '#6366f1', strokeWidth: 0 }} />
                        <Area type="monotone" dataKey="approved" name="Approuvées" stroke="#22c55e" strokeWidth={2} fill="transparent" dot={{ r: 3, fill: '#22c55e', strokeWidth: 0 }} />
                        <Area type="monotone" dataKey="pending" name="En attente" stroke="#f59e0b" strokeWidth={2} fill="transparent" strokeDasharray="4 4" />
                        <Area type="monotone" dataKey="canceled" name="Annulées" stroke="#ef4444" strokeWidth={2} fill="transparent" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>

      {/* ── DASHBOARD OVERLAYS ───────────────────────────────────────────────── */}
      {overlay === 'rooms' && (
        <Overlay onClose={() => setOverlay(null)}>
          <h2 className="text-xl font-extrabold mb-1">Répartition par type de chambre</h2>
          <p className="text-xs opacity-40 mb-6">Réservations approuvées uniquement</p>
          <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
            {breakdown?.length === 0
              ? <p className="text-center opacity-30 py-12 text-sm italic">Aucune donnée disponible</p>
              : (
                <div className="flex gap-8 items-center">
                  <div style={{ width: 220, height: 220, flexShrink: 0 }}>
                    <ResponsiveContainer width={220} height={220}>
                      <PieChart width={220} height={220}>
                        <Pie data={breakdown} dataKey="count" nameKey="type" cx="50%" cy="50%" innerRadius={62} outerRadius={100} paddingAngle={3} strokeWidth={0}>
                          {breakdown?.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v, n) => [`${v} rés.`, n]} contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-4">
                    {breakdown?.map((item, i) => (
                      <div key={item.type}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                            <span className="text-sm font-semibold">{item.type}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black" style={{ color: PIE_COLORS[i % PIE_COLORS.length] }}>{item.percentage}%</span>
                            <span className="text-xs opacity-40">({item.count})</span>
                          </div>
                        </div>
                        <div className="h-2 rounded-full bg-base-200 overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${item.percentage}%`, background: PIE_COLORS[i % PIE_COLORS.length] }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            }
          </div>
        </Overlay>
      )}

      {overlay === 'revenue' && (
        <Overlay onClose={() => setOverlay(null)}>
          <h2 className="text-xl font-extrabold mb-1">Revenus nets par mois</h2>
          <p className="text-xs opacity-40 mb-5">Réservations approuvées · plateforme complète</p>
          <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
            <table className="w-full text-sm mb-6">
              <thead className="sticky top-0 bg-base-100 z-10">
                <tr className="border-b border-base-200">
                  <th className="text-left py-2.5 font-semibold opacity-40 text-xs">Mois</th>
                  <th className="text-right py-2.5 font-semibold opacity-40 text-xs">Revenus nets</th>
                  <th className="text-right py-2.5 font-semibold opacity-40 text-xs">Évolution</th>
                </tr>
              </thead>
              <tbody>
                {revArr.map((m, i) => {
                  const prev = revArr[i + 1]
                  const delta = prev ? m.net_revenue - prev.net_revenue : null
                  const pct = prev && prev.net_revenue > 0 ? Math.round((delta / prev.net_revenue) * 100) : null
                  return (
                    <tr key={m.month ?? i} className="border-b border-base-200/60 hover:bg-base-200/40 transition-colors">
                      <td className="py-3.5 font-medium capitalize">{m.label ?? m.month}</td>
                      <td className="py-3.5 text-right font-black text-emerald-500">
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
            {revArr.length > 1 && (
              <div style={{ width: '100%', height: 140 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={[...revArr].slice(0, 6).reverse()} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rev-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.08)" />
                    <XAxis dataKey="label" tick={{ fontSize: 10, opacity: 0.45 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, opacity: 0.45 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: 'none', fontSize: 11 }} />
                    <Area type="monotone" dataKey="net_revenue" name="Revenus (TND)" stroke="#22c55e" strokeWidth={2.5} fill="url(#rev-grad)" dot={{ r: 4, fill: '#22c55e', strokeWidth: 0 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Overlay>
      )}

      {overlay === 'agencies' && (
        <Overlay onClose={() => setOverlay(null)}>
          <h2 className="text-xl font-extrabold mb-1">Performance partenaires</h2>
          <p className="text-xs opacity-40 mb-6">Réservations approuvées ce mois</p>
          <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
            {agencies?.length === 0
              ? <p className="text-center opacity-30 py-12 text-sm italic">Aucune donnée disponible</p>
              : (
                <table className="w-full">
                  <thead className="border-b border-base-200">
                    <tr className="text-[10px] font-black uppercase opacity-30">
                      <th className="text-left py-4">Agence</th>
                      <th className="text-center py-4">Volume</th>
                      <th className="text-right py-4">Impact (%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agencies?.map((agency, i) => (
                      <tr key={i} className="border-b border-base-200/50 hover:bg-base-200/30 transition-colors">
                        <td className="py-4 font-black uppercase italic text-xs">{i + 1}. {agency.name}</td>
                        <td className="py-4 text-center font-black text-indigo-500 text-sm">{agency.count} rés.</td>
                        <td className="py-4 text-right font-black text-xs opacity-60">{agency.percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            }
          </div>
        </Overlay>
      )}

      {overlay === 'trend' && (
        <Overlay onClose={() => setOverlay(null)}>
          <h2 className="text-xl font-extrabold mb-1">Détail des réservations</h2>
          <p className="text-xs opacity-40 mb-6">4 dernières semaines</p>
          <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
            <table className="w-full">
              <thead className="border-b border-base-200">
                <tr className="text-[10px] font-black uppercase opacity-30">
                  <th className="text-left py-4">Semaine</th>
                  <th className="text-center py-4">Total</th>
                  <th className="text-center py-4">Approuvées</th>
                  <th className="text-center py-4">En attente</th>
                  <th className="text-right py-4">Annulées</th>
                </tr>
              </thead>
              <tbody>
                {trend?.map((w, i) => (
                  <tr key={i} className="border-b border-base-200/50 hover:bg-base-200/30 transition-colors">
                    <td className="py-4 text-xs font-bold italic">
                      {w.week}
                      <span className="block text-[10px] opacity-40 font-normal not-italic">{w.week_start} – {w.week_end}</span>
                    </td>
                    <td className="py-4 text-center font-black text-indigo-500">{w.total}</td>
                    <td className="py-4 text-center font-black text-success">{w.approved}</td>
                    <td className="py-4 text-center font-black text-warning">{w.pending}</td>
                    <td className="py-4 text-right font-black text-error">{w.canceled}</td>
                  </tr>
                ))}
              </tbody>
            </table>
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
              className="w-full flex items-center gap-3 rounded-2xl border border-base-300 hover:border-indigo-400 hover:bg-indigo-50/30 transition-all mb-4 text-left"
              style={{ padding: '14px 18px' }}
              onClick={() => handleConfirmGenerate(false)}
            >
              <div className="p-2 rounded-xl bg-indigo-100/60 text-indigo-500 shrink-0">
                <Sparkles size={16} />
              </div>
              <div>
                <p className="text-sm font-bold">Rapport général</p>
                <p className="text-[11px] opacity-40 mt-0.5">Toutes les données disponibles, sans filtre de date</p>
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

export default DashboardAdmin