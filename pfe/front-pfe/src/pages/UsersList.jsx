import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { X, Mail, Phone, MapPin, Calendar, ShieldCheck, User } from 'lucide-react'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import api from '../api/api'

function UserDetailOverlay({ userId, onClose, onToggle }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  useEffect(() => {
    api.get(`/users/profile/${userId}`)
      .then(r => setUser(r.data))
      .catch(() => toast.error('Erreur chargement profil'))
      .finally(() => setLoading(false))
  }, [userId])

  const isActive = user?.status === 'ACTIVE'

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-base-100 w-full relative shadow-2xl overflow-hidden"
        style={{ maxWidth: 560, borderRadius: 32, maxHeight: '88vh', overflowY: 'auto' }}>

        <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost absolute top-4 right-4 z-10">
          <X size={15} />
        </button>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="loading loading-spinner loading-lg text-primary" />
          </div>
        ) : !user ? (
          <div className="p-10 text-center opacity-40 italic">Introuvable</div>
        ) : (
          <>
            {/* Header */}
            <div className="bg-primary/5 px-8 pt-10 pb-6 border-b border-base-200">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary font-black text-xl">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl font-black">{user.name}</h2>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    isActive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                  }`}>
                    {user.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Details */}
            <div className="px-8 py-6 space-y-4">
              <DetailRow icon={<Mail size={15} />} label="Email" value={user.email} />
              <DetailRow icon={<Phone size={15} />} label="Téléphone" value={user.phone || '—'} />
              <DetailRow icon={<MapPin size={15} />} label="Localisation" value={
                [user.city, user.country].filter(Boolean).join(', ') || '—'
              } />
              <DetailRow icon={<Calendar size={15} />} label="Inscrit le" value={
                user.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'
              } />
              <DetailRow icon={<User size={15} />} label="Rôle" value={user.role} />
            </div>

            {/* Reservations */}
            {user.reservations?.length > 0 && (
              <div className="px-8 pb-6">
                <h3 className="text-xs font-black uppercase opacity-40 tracking-widest mb-3">
                  Réservations ({user.reservations.length})
                </h3>
                <div className="space-y-2">
                  {user.reservations.map((res) => (
                    <div key={res.id} className="bg-base-200/50 rounded-2xl px-4 py-3 flex justify-between items-center">
                      <div>
                        <div className="font-bold text-xs">{res.room?.hotel?.name || '—'}</div>
                        <div className="text-[10px] opacity-40">{res.room?.type}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-bold opacity-60">
                          {new Date(res.checkIn).toLocaleDateString('fr-FR')} → {new Date(res.checkOut).toLocaleDateString('fr-FR')}
                        </div>
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                          res.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-600' :
                          res.status === 'PENDING' ? 'bg-amber-100 text-amber-600' : 'bg-red-100 text-red-600'
                        }`}>
                          {res.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="px-8 pb-8">
              <button
                onClick={() => { onToggle(user.id); onClose() }}
                className={`btn btn-sm w-full rounded-2xl font-black ${
                  isActive ? 'btn-error' : 'btn-success'
                }`}
              >
                <ShieldCheck size={14} />
                {isActive ? 'Désactiver ce compte' : 'Réactiver ce compte'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function DetailRow({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="text-primary opacity-60">{icon}</div>
      <span className="text-xs opacity-40 w-24 shrink-0">{label}</span>
      <span className="text-sm font-bold">{value}</span>
    </div>
  )
}

function UsersList() {
  const [users, setUsers] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [selectedUserId, setSelectedUserId] = useState(null)

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const res = await api.get('/users')
      setUsers(res.data)
    } catch {
      toast.error('Erreur chargement utilisateurs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const toggleUser = async (id) => {
    try {
      const res = await api.patch(`/users/${id}/status`)
      setUsers((prev) =>
        prev.map((u) => u.id === id ? { ...u, status: res.data.status } : u)
      )
      toast.success('Statut mis à jour')
    } catch {
      toast.error('Erreur update statut')
    }
  }

  const filteredUsers = users.filter((u) => {
    if (u.role !== 'USER') return false
    if (filter === 'ALL') return true
    return u.status === filter
  })

  return (
    <div className="bg-base-200 min-h-screen overflow-x-hidden">
      <Navbar />

      <div className="flex pt-20">
        <Sidebar />

        <div className="flex-1 ml-64 p-8">
          <div className="max-w-6xl mx-auto">

            <h1 className="text-5xl font-black uppercase italic mb-4">
              Liste des <span className="text-primary">Voyageurs</span>
            </h1>

            <div className="flex gap-2 mb-6">
              <button onClick={() => setFilter('ALL')} className={`btn btn-sm transition ${filter === 'ALL' ? 'btn-primary text-white' : 'btn-ghost'}`}>Tous</button>
              <button onClick={() => setFilter('ACTIVE')} className={`btn btn-sm transition ${filter === 'ACTIVE' ? 'btn-success text-white' : 'btn-ghost'}`}>Actifs</button>
              <button onClick={() => setFilter('DESACTIVATED')} className={`btn btn-sm transition ${filter === 'DESACTIVATED' ? 'btn-error text-white' : 'btn-ghost'}`}>Désactivés</button>
            </div>

            <div className="bg-white rounded-[30px] overflow-x-auto border border-base-300">
              <table className="table w-full min-w-[900px]">
                <thead>
                  <tr className="bg-base-200/40 text-[11px] uppercase opacity-60">
                    <th>nom</th>
                    <th>email</th>
                    <th>pays</th>
                    <th>ville</th>
                    <th>téléphone</th>
                    <th>inscription</th>
                    <th>statut</th>
                    <th className="text-right pr-8">action</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr><td colSpan="8" className="text-center py-16 opacity-40">chargement...</td></tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr><td colSpan="8" className="text-center py-16 opacity-40 italic">Aucun utilisateur</td></tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isActive = u.status === 'ACTIVE'
                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-base-200/30 cursor-pointer"
                          onClick={() => setSelectedUserId(u.id)}
                        >
                          <td className="font-bold">{u.name}</td>
                          <td>{u.email}</td>
                          <td>{u.country || '—'}</td>
                          <td>{u.city || '—'}</td>
                          <td>{u.phone || '—'}</td>
                          <td className="text-xs opacity-60">
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString('fr-FR') : '—'}
                          </td>
                          <td>
                            <span className={`text-xs px-3 py-1 rounded-full font-bold ${
                              isActive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                            }`}>
                              {u.status}
                            </span>
                          </td>
                          <td className="text-right pr-8" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => toggleUser(u.id)}
                              className={`relative w-14 h-7 flex items-center rounded-full p-1 transition-all duration-300 ${
                                isActive ? 'bg-green-400' : 'bg-red-400'
                              }`}
                            >
                              <div className={`h-5 w-5 bg-white rounded-full shadow-md transform transition-all duration-300 ${
                                isActive ? 'translate-x-7' : 'translate-x-0'
                              }`} />
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      </div>

      {selectedUserId && (
        <UserDetailOverlay
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
          onToggle={(id) => { toggleUser(id); setSelectedUserId(null) }}
        />
      )}
    </div>
  )
}

export default UsersList