import React, { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar'
import Navbar from '../../components/Navbar'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Banknote } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from 'recharts'
import api from '../../api/api'

const COLORS = ['#8b5cf6', '#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#22c55e', '#f97316']

function Revenue() {
  const navigate = useNavigate()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/monthly-revenue')
      .then(res => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  const totalRevenue = data.reduce((s, d) => s + d.net_revenue, 0)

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

            <div className="flex items-end justify-between">
              <div>
                <h1 className="text-4xl font-extrabold">Revenus nets</h1>
                <p className="text-sm opacity-40 mt-1">Historique mensuel (part agence)</p>
              </div>
              <div className="bg-purple-500/10 rounded-3xl px-6 py-4 text-right">
                <p className="text-xs opacity-50 mb-1">Total cumulé</p>
                <p className="text-3xl font-black text-purple-500">
                  {totalRevenue.toFixed(2)} <span className="text-sm">TND</span>
                </p>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-20">
                <div className="loading loading-spinner loading-lg text-primary" />
              </div>
            ) : data.length === 0 ? (
              <div className="text-center opacity-30 py-20 text-sm">Aucune donnée disponible</div>
            ) : (
              <>
                {/* BAR CHART */}
                <div className="bg-base-100 rounded-3xl p-8 border border-base-300 shadow-sm">
                  <h2 className="font-bold text-lg mb-6">Revenus par mois</h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(value) => [`${value} TND`, 'Revenu net']}
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                      />
                      <Bar dataKey="net_revenue" name="Revenu net" radius={[10, 10, 0, 0]}>
                        {data.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* TABLE */}
                <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-base-200 bg-base-200/50">
                        <th className="text-left px-8 py-4 font-black text-[10px] uppercase tracking-widest opacity-40">Mois</th>
                        <th className="text-left px-8 py-4 font-black text-[10px] uppercase tracking-widest opacity-40">Période</th>
                        <th className="text-right px-8 py-4 font-black text-[10px] uppercase tracking-widest opacity-40">Revenu net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((row, i) => (
                        <tr key={row.month} className="border-b border-base-100 hover:bg-base-200/30 transition">
                          <td className="px-8 py-4 font-bold">{row.month}</td>
                          <td className="px-8 py-4 opacity-50 text-xs">
                            {row.month_start} → {row.month_end}
                          </td>
                          <td className="px-8 py-4 text-right">
                            <span
                              className="font-black text-base"
                              style={{ color: COLORS[i % COLORS.length] }}
                            >
                              {row.net_revenue.toFixed(2)} TND
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-base-200/50 border-t-2 border-base-300">
                        <td className="px-8 py-4 font-black" colSpan={2}>Total</td>
                        <td className="px-8 py-4 text-right font-black text-purple-500 text-lg">
                          {totalRevenue.toFixed(2)} TND
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}

export default Revenue