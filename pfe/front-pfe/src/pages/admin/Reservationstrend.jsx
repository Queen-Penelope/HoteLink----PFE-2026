import React, { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar'
import Navbar from '../../components/Navbar'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import api from '../../api/api'

function ReservationsTrend() {
  const navigate = useNavigate()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/reservations-trend')
      .then(res => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />

        <div className="flex-1 ml-64 p-10">
          <div className="max-w-5xl mx-auto space-y-8 pb-24">

            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-sm opacity-50 hover:opacity-100 transition"
            >
              <ArrowLeft size={16} /> Retour
            </button>

            <div>
              <h1 className="text-4xl font-extrabold">Tendance des réservations</h1>
              <p className="text-sm opacity-40 mt-1">Les 3 derniers jours</p>
            </div>

            {/* SUMMARY ROW */}
            {!loading && data.length > 0 && (
              <div className="grid grid-cols-4 gap-4">
                {[
                  { label: 'Total', value: data.reduce((s, d) => s + d.total, 0), color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                  { label: 'Approuvées', value: data.reduce((s, d) => s + d.approved, 0), color: 'text-green-500', bg: 'bg-green-500/10' },
                  { label: 'En attente', value: data.reduce((s, d) => s + d.pending, 0), color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
                  { label: 'Annulées', value: data.reduce((s, d) => s + d.canceled, 0), color: 'text-red-500', bg: 'bg-red-500/10' },
                ].map(({ label, value, color, bg }) => (
                  <div key={label} className={`${bg} rounded-3xl p-5 text-center`}>
                    <p className={`text-3xl font-black ${color}`}>{value}</p>
                    <p className="text-xs opacity-60 mt-1">{label}</p>
                  </div>
                ))}
              </div>
            )}

            {/* CHART */}
            <div className="bg-base-100 rounded-3xl p-8 border border-base-300 shadow-sm">
              <h2 className="font-bold text-lg mb-6">Évolution sur 3 jours</h2>

              {loading ? (
                <div className="flex justify-center py-20">
                  <div className="loading loading-spinner loading-lg text-primary" />
                </div>
              ) : data.length === 0 ? (
                <div className="text-center opacity-30 py-20 text-sm">Aucune donnée disponible</div>
              ) : (
                <ResponsiveContainer width="100%" height={350}>
                  <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="approvedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="pendingGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="canceledGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                    />
                    <Legend />
                    <Area type="monotone" dataKey="total" name="Total" stroke="#6366f1" fill="url(#totalGrad)" strokeWidth={2} dot={{ r: 5 }} />
                    <Area type="monotone" dataKey="approved" name="Approuvées" stroke="#22c55e" fill="url(#approvedGrad)" strokeWidth={2} dot={{ r: 5 }} />
                    <Area type="monotone" dataKey="pending" name="En attente" stroke="#f59e0b" fill="url(#pendingGrad)" strokeWidth={2} dot={{ r: 5 }} />
                    <Area type="monotone" dataKey="canceled" name="Annulées" stroke="#ef4444" fill="url(#canceledGrad)" strokeWidth={2} dot={{ r: 5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

export default ReservationsTrend