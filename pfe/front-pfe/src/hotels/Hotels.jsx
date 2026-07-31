import { useEffect, useState, useRef } from 'react'
import { Plus, ChevronLeft, ChevronRight, Link as LinkIcon, ArchiveRestore, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import api from '../api/api'

function HotelsPage() {
  const [hotels, setHotels] = useState([])
  const [archivedHotels, setArchivedHotels] = useState([])
  const [showArchived, setShowArchived] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const [currentPage, setCurrentPage] = useState(1)
  const hotelsPerPage = 10

  const [showAddModal, setShowAddModal] = useState(false)
  const [linkMode, setLinkMode] = useState(false)
  const [availableHotels, setAvailableHotels] = useState([])
  const [selectedHotelId, setSelectedHotelId] = useState('')
  const [selectedHotelLabel, setSelectedHotelLabel] = useState('')
  const [hotelSearch, setHotelSearch] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  const fetchHotels = async () => {
    try {
      const res = await api.get('hotels/my-hotels')
      setHotels(res.data)
    } catch (err) {
      toast.error(err?.response?.data?.message ?? 'erreur de chargement')
    }
  }

  const fetchArchivedHotels = async () => {
    try {
      const res = await api.get('/hotels/archived/all')
      setArchivedHotels(res.data)
    } catch (err) {
      toast.error(err?.response?.data?.message ?? 'erreur chargement archives')
    }
  }

  const openAddModal = async () => {
    setShowAddModal(true)
    setLinkMode(false)
    try {
      const res = await api.get('/hotels/available')
      setAvailableHotels(res.data)
    } catch (err) {
      toast.error(err?.response?.data?.message ?? 'erreur chargement hôtels disponibles')
    }
  }

  const handleLink = async () => {
    if (!selectedHotelId) return toast.error('sélectionnez un hôtel')
    const loading = toast.loading('liaison...')
    try {
      await api.post(`/hotels/link/${selectedHotelId}`)
      toast.success('hôtel lié !', { id: loading })
      setShowAddModal(false)
      fetchHotels()
    } catch (err) {
      toast.error(err?.response?.data?.message ?? 'erreur lors de la liaison', { id: loading })
    }
  }

  const handleArchive = (id) => {
    toast((t) => (
      <div className="flex flex-col gap-2 p-1 text-sm">
        <span className="font-semibold lowercase">déplacer vers les archives ?</span>
        <div className="flex justify-end gap-2">
          <button
            className="btn btn-xs btn-error text-white lowercase px-4"
            onClick={async () => {
              toast.dismiss(t.id)
              try {
                await api.patch(`/hotels/${id}/archive`)
                toast.success('hôtel archivé')
                fetchHotels()
                fetchArchivedHotels()
              } catch (err) {
                toast.error(err?.response?.data?.message ?? 'erreur lors de l\'archivage')
              }
            }}
          >confirmer</button>
          <button className="btn btn-xs lowercase px-4" onClick={() => toast.dismiss(t.id)}>annuler</button>
        </div>
      </div>
    ))
  }

  const handleUnarchive = (id) => {
    toast((t) => (
      <div className="flex flex-col gap-2 p-1 text-sm">
        <span className="font-semibold lowercase">restaurer cet hôtel ?</span>
        <div className="flex justify-end gap-2">
          <button
            className="btn btn-xs btn-success text-white lowercase px-4"
            onClick={async () => {
              toast.dismiss(t.id)
              try {
                await api.patch(`/hotels/${id}/archive`)
                toast.success('hôtel restauré')
                fetchHotels()
                fetchArchivedHotels()
              } catch (err) {
                toast.error(err?.response?.data?.message ?? 'erreur lors de la restauration')
              }
            }}
          >confirmer</button>
          <button className="btn btn-xs lowercase px-4" onClick={() => toast.dismiss(t.id)}>annuler</button>
        </div>
      </div>
    ))
  }

  const handleDelete = (id) => {
    toast((t) => (
      <div className="flex flex-col gap-2 p-1 text-sm">
        <span className="font-semibold lowercase text-error">supprimer définitivement ?</span>
        <p className="text-xs opacity-60">cette action est irréversible</p>
        <div className="flex justify-end gap-2">
          <button
            className="btn btn-xs btn-error text-white lowercase px-4"
            onClick={async () => {
              toast.dismiss(t.id)
              try {
                await api.delete(`/hotels/${id}`)
                toast.success('hôtel supprimé')
                fetchHotels()
                fetchArchivedHotels()
              } catch (err) {
                toast.error(err?.response?.data?.message ?? 'erreur lors de la suppression')
              }
            }}
          >supprimer</button>
          <button className="btn btn-xs lowercase px-4" onClick={() => toast.dismiss(t.id)}>annuler</button>
        </div>
      </div>
    ))
  }

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    fetchHotels()
    fetchArchivedHotels()
  }, [])

  const activeList = showArchived ? archivedHotels : hotels
  const filtered = activeList.filter(h =>
    !search || h.name.toLowerCase().includes(search.toLowerCase())
  )
  const indexOfLastHotel = currentPage * hotelsPerPage
  const indexOfFirstHotel = indexOfLastHotel - hotelsPerPage
  const currentHotels = filtered.slice(indexOfFirstHotel, indexOfLastHotel)
  const totalPages = Math.ceil(filtered.length / hotelsPerPage)

  const filteredAvailable = availableHotels.filter(h =>
    !hotelSearch || h.name.toLowerCase().includes(hotelSearch.toLowerCase()) || h.city?.toLowerCase().includes(hotelSearch.toLowerCase())
  )

  const envColor = (env) => {
    const map = {
      CITY: 'bg-blue-50 text-blue-500',
      BEACH: 'bg-cyan-50 text-cyan-500',
      MOUNTAIN: 'bg-slate-100 text-slate-500',
      DESERT: 'bg-amber-50 text-amber-500',
      RURAL: 'bg-green-50 text-green-500',
    }
    return map[env] ?? 'bg-base-200 text-base-content/40'
  }

  return (
    <div className="bg-base-200 min-h-screen lowercase">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 p-8">
          <div className="max-w-6xl mx-auto">

            {/* HEADER */}
            <div className="flex justify-between items-end mb-8">
              <div>
                <h1 className="text-6xl font-black uppercase tracking-tighter italic">
                  gestion des <span className="text-primary">hôtels</span>
                </h1>
                <p className="text-[10px] opacity-40 uppercase tracking-[0.3em] mt-1 font-bold">espace des hotels et inventaire</p>
              </div>

              <div className="flex gap-3">
                {/* SEARCH BAR */}
                <div className="relative">
                  <Search size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/30 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="rechercher un hôtel..."
                    className="input input-sm bg-base-100 border border-base-200 pl-9 pr-8 w-64 text-sm font-medium rounded-xl focus:outline-none focus:border-primary/40 transition-all"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setCurrentPage(1) }}
                  />
                  {search && (
                    <button
                      onClick={() => { setSearch(''); setCurrentPage(1) }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/30 hover:text-base-content/70 transition-colors"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <button
                  onClick={() => { setShowArchived(v => !v); setCurrentPage(1) }}
                  className={`btn btn-sm px-5 rounded-xl font-bold ${showArchived ? 'btn-warning text-white' : 'btn-ghost border border-base-300'}`}
                >
                  {showArchived ? 'voir actifs' : `archives (${archivedHotels.length})`}
                </button>
                <button
                  onClick={openAddModal}
                  className="btn btn-sm btn-success text-white flex items-center gap-1.5 px-6 rounded-xl shadow-md shadow-success/20 font-bold"
                >
                  <Plus size={16} /> ajouter
                </button>
              </div>
            </div>

            {/* TABLE */}
            <div className="bg-white rounded-3xl shadow-sm border border-base-200 overflow-hidden">
              <div className="overflow-x-auto">
                <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                  <table className="table table-sm w-full">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-base-100 text-[10px] uppercase tracking-widest text-base-content/40 border-b border-base-200">
                        <th className="py-4 pl-8 text-primary font-bold">hôtel</th>
                        <th className="font-bold">étoiles</th>
                        <th className="font-bold">ville</th>
                        <th className="font-bold">environnement</th>
                        <th className="font-bold">capacité</th>
                        <th className="font-bold">statut</th>
                        <th className="text-right pr-8 font-bold">actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base-100">
                      {currentHotels.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="text-center py-24 opacity-25 italic text-sm font-medium">
                            {showArchived ? 'aucun hôtel archivé' : 'aucun hôtel actif dans la base'}
                          </td>
                        </tr>
                      ) : (
                        currentHotels.map((hotel) => (
                          <tr
                            key={hotel.id}
                            onClick={() => navigate(`/hotels/${hotel.id}`)}
                            className="hover:bg-base-50 transition-colors cursor-pointer"
                          >
                            <td className="pl-8 py-4">
                              <span className="font-semibold text-sm block">{hotel.name}</span>
                              <span className="text-[10px] opacity-30 uppercase font-medium tracking-tight">#{hotel.id}</span>
                            </td>
                            <td>
                              <span className="text-primary text-sm">
                                {hotel.stars ? '★'.repeat(hotel.stars) : <span className="opacity-20 text-base-content">—</span>}
                              </span>
                            </td>
                            <td>
                              <span className="font-medium text-sm">{hotel.city}</span>
                              <span className="block text-[10px] opacity-30 font-medium">{hotel.country}</span>
                            </td>
                            <td>
                              {hotel.environment ? (
                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${envColor(hotel.environment)}`}>
                                  {hotel.environment}
                                </span>
                              ) : (
                                <span className="opacity-20 text-sm">—</span>
                              )}
                            </td>
                            <td>
                              <span className="text-sm font-semibold">
                                {hotel.capacity} <span className="text-[9px] opacity-30 font-normal">pax</span>
                              </span>
                            </td>
                            <td>
                              {hotel.hotelStatus === 'UNARCHIVED' ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-50 text-green-600">
                                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
                                  actif
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-base-200 text-base-content/30">
                                  archivé
                                </span>
                              )}
                            </td>
                            <td className="pr-8" onClick={e => e.stopPropagation()}>
                              <div className="flex gap-1.5 justify-end">
                                <button onClick={() => navigate(`/hotels/${hotel.id}`)} className="btn btn-xs btn-ghost hover:btn-info hover:text-white rounded-lg font-medium">voir</button>
                                <button onClick={() => navigate(`/update-hotel/${hotel.id}`)} className="btn btn-xs btn-ghost hover:btn-warning hover:text-white rounded-lg font-medium">éditer</button>
                                {hotel.hotelStatus === 'ARCHIVED' ? (
                                  <button onClick={() => handleUnarchive(hotel.id)} className="btn btn-xs btn-ghost hover:btn-success hover:text-white rounded-lg font-medium text-success flex items-center gap-1">
                                    <ArchiveRestore size={11} /> restaurer
                                  </button>
                                ) : (
                                  <button onClick={() => handleArchive(hotel.id)} className="btn btn-xs btn-ghost hover:btn-error hover:text-white rounded-lg font-medium text-error">archiver</button>
                                )}
                                <button onClick={() => handleDelete(hotel.id)} className="btn btn-xs btn-ghost hover:btn-error hover:text-white rounded-lg font-medium text-error">supprimer</button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* PAGINATION */}
              <div className="px-6 py-4 border-t border-base-100 flex justify-between items-center bg-base-50">
                <span className="text-[10px] font-bold opacity-30 uppercase tracking-[0.2em] pl-2">
                  {indexOfFirstHotel + 1}–{Math.min(indexOfLastHotel, filtered.length)} / {filtered.length}
                </span>
                <div className="flex items-center gap-2 pr-2">
                  <span className="text-[10px] opacity-30 font-bold">{currentPage}/{totalPages || 1}</span>
                  <div className="join">
                    <button className="join-item btn btn-sm btn-ghost border-base-200 px-4 rounded-l-xl" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}><ChevronLeft size={16} /></button>
                    <button className="join-item btn btn-sm btn-ghost border-base-200 px-4 rounded-r-xl" disabled={currentPage === totalPages || totalPages === 0} onClick={() => setCurrentPage(p => p + 1)}><ChevronRight size={16} /></button>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-base-100 w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden border border-base-300 relative animate-in zoom-in duration-200">
            <button onClick={() => setShowAddModal(false)} className="absolute top-6 right-8 btn btn-sm btn-circle btn-ghost">✕</button>
            <div className="p-12">
              {!linkMode ? (
                <>
                  <div className="mb-10">
                    <h2 className="text-4xl font-black italic tracking-tighter uppercase">ajouter un <span className="text-primary">hôtel</span></h2>
                    <p className="text-[10px] opacity-40 font-bold uppercase tracking-widest mt-1">choisissez votre méthode</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div onClick={() => setLinkMode(true)} className="group p-8 rounded-[2rem] border-2 border-dashed border-base-300 hover:border-primary hover:bg-primary/5 cursor-pointer transition-all">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white mb-4"><LinkIcon size={24} /></div>
                      <h3 className="font-black text-lg">utiliser des hôtels existants</h3>
                      <p className="text-xs opacity-50 mt-2">ajouter un hôtel déjà présent sur la plateforme</p>
                    </div>
                    <div onClick={() => navigate('/admin/add')} className="group p-8 rounded-[2rem] border-2 border-dashed border-base-300 hover:border-success hover:bg-success/5 cursor-pointer transition-all">
                      <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center text-success group-hover:bg-success group-hover:text-white mb-4"><Plus size={24} /></div>
                      <h3 className="font-black text-lg">créer nouveau</h3>
                      <p className="text-xs opacity-50 mt-2">enregistrer un tout nouvel établissement</p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-8">
                    <button onClick={() => setLinkMode(false)} className="text-[10px] font-black uppercase opacity-40 hover:opacity-100 mb-2">← retour</button>
                    <h2 className="text-4xl font-black italic tracking-tighter uppercase">lier un <span className="text-primary">hôtel</span></h2>
                  </div>

                  {/* SEARCHABLE DROPDOWN */}
                  <div className="relative mb-6" ref={dropdownRef}>
                    <div
                      className={`flex items-center gap-2 w-full rounded-2xl bg-base-200 border-2 px-4 py-3 cursor-text transition-all ${dropdownOpen ? 'border-primary/40' : 'border-transparent'}`}
                      onClick={() => setDropdownOpen(true)}
                    >
                      <Search size={14} className="text-base-content/30 shrink-0" />
                      <input
                        type="text"
                        placeholder={selectedHotelLabel || 'rechercher un établissement...'}
                        className="flex-1 bg-transparent outline-none text-sm font-medium placeholder:text-base-content/30 lowercase"
                        value={hotelSearch}
                        onChange={(e) => { setHotelSearch(e.target.value); setDropdownOpen(true) }}
                        onFocus={() => setDropdownOpen(true)}
                      />
                      {(hotelSearch || selectedHotelId) && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setHotelSearch(''); setSelectedHotelId(''); setSelectedHotelLabel('') }}
                          className="text-base-content/30 hover:text-base-content/70 transition-colors"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    {dropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-base-100 rounded-2xl shadow-xl border border-base-200 overflow-hidden z-50 max-h-56 overflow-y-auto">
                        {filteredAvailable.length === 0 ? (
                          <div className="px-5 py-6 text-center text-sm opacity-30 italic">aucun hôtel trouvé</div>
                        ) : (
                          filteredAvailable.map(h => (
                            <div
                              key={h.id}
                              onClick={() => {
                                setSelectedHotelId(h.id)
                                setSelectedHotelLabel(`${h.name} — ${h.city}`)
                                setHotelSearch('')
                                setDropdownOpen(false)
                              }}
                              className={`flex items-center justify-between px-5 py-3 cursor-pointer hover:bg-primary/5 transition-colors ${selectedHotelId === h.id ? 'bg-primary/8 text-primary' : ''}`}
                            >
                              <div>
                                <span className="font-semibold text-sm block">{h.name}</span>
                                <span className="text-[10px] opacity-40 font-medium uppercase tracking-wide">{h.city}</span>
                              </div>
                              {selectedHotelId === h.id && (
                                <span className="text-primary text-xs font-black">✓</span>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  {selectedHotelLabel && (
                    <div className="mb-6 px-4 py-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-2">
                      <span className="text-primary text-xs font-black">✓</span>
                      <span className="text-sm font-semibold text-primary">{selectedHotelLabel}</span>
                    </div>
                  )}

                  <button onClick={handleLink} disabled={!selectedHotelId} className="btn btn-primary w-full rounded-2xl font-black uppercase italic">confirmer la liaison</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default HotelsPage