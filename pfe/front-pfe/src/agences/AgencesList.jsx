import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import api from '../api/api'
import { CheckCircle, Clock, Building2, CalendarDays, XCircle } from 'lucide-react'

// ── Reactivation modal — forces admin to pick a new end date (min: next month)
function ReactivateModal({ agency, onConfirm, onClose }) {
  const minDate = new Date()
  minDate.setMonth(minDate.getMonth() + 1)
  const minDateStr = minDate.toISOString().split('T')[0]

  const [newEndDate, setNewEndDate] = useState('')
  const [loading, setLoading] = useState(false)

  const handle = async () => {
    if (!newEndDate) return toast.error('Veuillez sélectionner une date de fin')
    setLoading(true)
    await onConfirm(newEndDate)
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-base-100 w-full max-w-md rounded-[2rem] shadow-2xl border border-base-300 p-8 relative">
        <button onClick={onClose} className="absolute top-4 right-4 btn btn-xs btn-circle btn-ghost">✕</button>

        <div className="mb-6">
          <div className="w-12 h-12 rounded-2xl bg-success/10 flex items-center justify-center text-success mb-4">
            <CalendarDays size={22} />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tighter italic mb-1">
            Réactiver <span className="text-success">{agency.name}</span>
          </h2>
          <p className="text-xs opacity-50">
            Le contrat de cette agence est résilié. Pour la réactiver, définissez une nouvelle date de fin de contrat (minimum 1 mois à partir d'aujourd'hui).
          </p>
        </div>

        <div className="mb-6">
          <label className="text-[10px] font-black uppercase tracking-widest opacity-50 block mb-2">
            Nouvelle date de fin de contrat
          </label>
          <input
            type="date"
            min={minDateStr}
            value={newEndDate}
            onChange={e => setNewEndDate(e.target.value)}
            className="input input-bordered w-full font-bold"
          />
          {newEndDate && (
            <p className="text-[10px] text-success font-bold mt-1.5">
              Contrat valide jusqu'au {new Date(newEndDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="btn btn-ghost flex-1 font-bold">Annuler</button>
          <button
            onClick={handle}
            disabled={!newEndDate || loading}
            className="btn btn-success text-white flex-1 font-black"
          >
            {loading ? <span className="loading loading-spinner loading-xs" /> : 'Confirmer la réactivation'}
          </button>
        </div>
      </div>
    </div>
  )
}

function AgencesList() {
  const [agencies, setAgencies] = useState([])
  const [pendingAgencies, setPendingAgencies] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [activeTab, setActiveTab] = useState('actives')
  const [approvingId, setApprovingId] = useState(null)
  const [rejectingId, setRejectingId] = useState(null)
  const [reactivateTarget, setReactivateTarget] = useState(null)
  const navigate = useNavigate()

  const fetchAll = async () => {
    try {
      const [activeRes, pendingRes] = await Promise.all([
        api.get('/users/agencies'),
        api.get('/users/agencies/pending'),
      ])
      setAgencies(activeRes.data)
      setPendingAgencies(pendingRes.data)
    } catch {
      toast.error('Erreur de chargement')
    }
  }

  useEffect(() => { fetchAll() }, [])

  const toggleAgency = async (agency) => {
    const isDesactivated = agency.status === 'DESACTIVATED'
    const hasEndedContract = agency.contract?.status === 'ENDED'

    if (isDesactivated && hasEndedContract) {
      setReactivateTarget(agency)
      return
    }

    try {
      await api.patch(`/users/${agency.id}/status`)
      await fetchAll()
      toast.success('Statut mis à jour')
    } catch {
      toast.error('Erreur de mise à jour')
    }
  }

  const handleReactivate = async (newEndDate) => {
    try {
      await api.patch(`/contracts/agency/${reactivateTarget.id}/reactivate`, { newEndDate })
      toast.success(`✅ ${reactivateTarget.name} réactivée avec succès !`)
      setReactivateTarget(null)
      await fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la réactivation')
    }
  }

  const approveAgency = async (id, name) => {
    setApprovingId(id)
    try {
      await api.patch(`/users/${id}/approve`)
      await fetchAll()
      toast.success(`✅ ${name} approuvée avec succès !`)
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur lors de l'approbation")
    } finally {
      setApprovingId(null)
    }
  }

  const rejectAgency = (id, name) => {
    toast((t) => (
      <div className="flex flex-col gap-3">
        <p className="font-bold text-sm">Rejeter <span className="text-error">{name}</span> ?</p>
        <p className="text-xs opacity-60">Cette action est irréversible. L'agence recevra un email de refus.</p>
        <div className="flex gap-2">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="btn btn-xs btn-ghost flex-1"
          >
            Annuler
          </button>
          <button
            onClick={async () => {
              toast.dismiss(t.id)
              setRejectingId(id)
              try {
                await api.delete(`/users/${id}/reject`)
                await fetchAll()
                toast.success(`${name} rejetée.`)
              } catch (err) {
                toast.error(err.response?.data?.message || 'Erreur lors du rejet')
              } finally {
                setRejectingId(null)
              }
            }}
            className="btn btn-xs btn-error text-white flex-1"
          >
            Confirmer
          </button>
        </div>
      </div>
    ), { duration: Infinity })
  }

  const filteredAgencies = agencies.filter(a => filter === 'ALL' || a.status === filter)

  return (
    <div className="bg-base-200 min-h-screen overflow-x-hidden">
      <Navbar />

      <div className="flex pt-20">
        <Sidebar />

        <div className="flex-1 ml-64 p-8">
          <div className="max-w-6xl mx-auto">

            <h1 className="text-5xl font-black uppercase italic mb-8">
              Gestion des <span className="text-primary">Agences de voyage</span>
            </h1>

            {/* Tabs */}
            <div className="tabs tabs-boxed bg-base-100 mb-8 w-fit">
              <button className={`tab gap-2 font-bold ${activeTab === 'actives' ? 'tab-active' : ''}`} onClick={() => setActiveTab('actives')}>
                <Building2 size={15} /> Toutes les agences
                <span className="badge badge-sm ml-1">{agencies.length}</span>
              </button>
              <button className={`tab gap-2 font-bold ${activeTab === 'pending' ? 'tab-active' : ''}`} onClick={() => setActiveTab('pending')}>
                <Clock size={15} /> En attente
                {pendingAgencies.length > 0 && <span className="badge badge-warning badge-sm ml-1">{pendingAgencies.length}</span>}
              </button>
            </div>

            {/* ── Pending tab ── */}
            {activeTab === 'pending' && (
              pendingAgencies.length === 0 ? (
                <div className="bg-base-100 rounded-[30px] border border-base-300 p-16 text-center">
                  <CheckCircle size={48} className="text-success mx-auto mb-4 opacity-30" />
                  <p className="text-base-content/40 font-bold text-lg">Aucune agence en attente d'approbation</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {pendingAgencies.map(a => (
                    <div key={a.id} className="bg-base-100 rounded-2xl border border-warning/30 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                            <Building2 size={20} className="text-primary" />
                          </div>
                          <div>
                            <p className="font-black text-lg leading-tight">{a.name}</p>
                            <p className="text-sm text-base-content/50">{a.email}</p>
                          </div>
                          <span className="badge badge-warning font-bold">En attente</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <div>
                            <p className="text-[10px] text-base-content/40 uppercase font-black tracking-wider">Patente</p>
                            <p className="font-mono font-bold text-sm tracking-widest text-primary mt-0.5">{a.contract?.patente || '—'}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-base-content/40 uppercase font-black tracking-wider">Pays</p>
                            <p className="font-medium mt-0.5">{a.country || '—'}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-base-content/40 uppercase font-black tracking-wider">Ville</p>
                            <p className="font-medium mt-0.5">{a.city || '—'}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-base-content/40 uppercase font-black tracking-wider">Téléphone</p>
                            <p className="font-medium mt-0.5">{a.phone || '—'}</p>
                          </div>
                        </div>
                        <p className="text-xs text-base-content/30 mt-3">
                          Soumis le {new Date(a.contract?.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => rejectAgency(a.id, a.name)}
                          disabled={rejectingId === a.id}
                          className="btn btn-error btn-outline font-black gap-2"
                        >
                          {rejectingId === a.id
                            ? <span className="loading loading-spinner loading-xs" />
                            : <><XCircle size={18} /> Rejeter</>
                          }
                        </button>
                        <button
                          onClick={() => approveAgency(a.id, a.name)}
                          disabled={approvingId === a.id}
                          className="btn btn-success font-black gap-2"
                        >
                          {approvingId === a.id
                            ? <span className="loading loading-spinner loading-xs" />
                            : <><CheckCircle size={18} /> Approuver</>
                          }
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* ── Actives tab ── */}
            {activeTab === 'actives' && (
              <>
                <div className="flex gap-2 mb-6">
                  {[
                    { val: 'ALL',          label: 'Tous',        cls: 'btn-primary' },
                    { val: 'ACTIVE',       label: 'Actifs',      cls: 'btn-success' },
                    { val: 'DESACTIVATED', label: 'Désactivés',  cls: 'btn-error'   },
                  ].map(({ val, label, cls }) => (
                    <button key={val} onClick={() => setFilter(val)} className={`btn btn-sm ${filter === val ? `${cls} text-white` : 'btn-ghost'}`}>
                      {label}
                    </button>
                  ))}
                </div>

                <div className="bg-white rounded-[30px] overflow-x-auto border border-base-300">
                  <table className="table w-full min-w-[900px]">
                    <thead>
                      <tr className="bg-base-200/40 text-[11px] uppercase opacity-60">
                        <th>Nom</th>
                        <th>Email</th>
                        <th>Pays</th>
                        <th>Téléphone</th>
                        <th>Hôtels</th>
                        <th>Chambres</th>
                        <th>Contrat</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAgencies.map(a => {
                        const hotelsCount = a.hotels?.length || 0
                        const roomsCount  = a.hotels?.reduce((sum, h) => sum + (h._count?.rooms || 0), 0) || 0
                        const isActive        = a.status === 'ACTIVE'
                        const hasEndedContract = a.contract?.status === 'ENDED'

                        return (
                          <tr key={a.id} onClick={() => navigate(`/admin/agencies/details/${a.id}`)} className="hover:bg-base-200/30 cursor-pointer">
                            <td className="font-bold">{a.name}</td>
                            <td>{a.email}</td>
                            <td>{a.country || '—'}</td>
                            <td>{a.phone || '—'}</td>
                            <td>{hotelsCount}</td>
                            <td>{roomsCount}</td>
                            <td>
                              {a.contract ? (
                                <span className={`badge badge-sm font-bold ${
                                  a.contract.status === 'ACTIVE'  ? 'badge-success' :
                                  a.contract.status === 'PENDING' ? 'badge-warning' : 'badge-ghost'
                                }`}>
                                  {a.contract.status}
                                </span>
                              ) : (
                                <span className="text-base-content/30 text-xs">—</span>
                              )}
                            </td>
                            <td>
                              <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                                <button
                                  onClick={() => toggleAgency(a)}
                                  className={`relative w-14 h-7 flex items-center rounded-full p-1 transition-all duration-300 ${isActive ? 'bg-green-400' : 'bg-red-400'}`}
                                >
                                  <div className={`h-5 w-5 bg-white rounded-full shadow-md transform transition-all duration-300 ${isActive ? 'translate-x-7' : 'translate-x-0'}`} />
                                </button>
                                {!isActive && hasEndedContract && (
                                  <span className="text-[9px] font-bold text-warning uppercase tracking-wide">contrat résilié</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

          </div>
        </div>
      </div>

      {/* Reactivation modal */}
      {reactivateTarget && (
        <ReactivateModal
          agency={reactivateTarget}
          onConfirm={handleReactivate}
          onClose={() => setReactivateTarget(null)}
        />
      )}
    </div>
  )
}

export default AgencesList