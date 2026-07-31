import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Save, Loader2, ChevronLeft, Plus, Minus, Bath, LayoutDashboard, Wallet, X } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Sidebar from '../../components/Sidebar'
import api from '../../api/api'
import toast from 'react-hot-toast'

const ROOM_TYPES = ["Double", "Simple", "Triple", "Twin", "Suite", "Studio", "Appartement", "Chambre Familiale"]

const VIEWS_LIST = [
  { id: 'MER',     label: 'Vue sur la mer' },
  { id: 'PISCINE', label: 'Vue sur la piscine' },
  { id: 'JARDIN',  label: 'Vue sur le jardin' },
  { id: 'VILLE',   label: 'Vue sur la ville' },
]

const PENSION_OPTIONS = [
  { id: 'LPD',     label: 'Petit-déjeuner (LPD)' },
  { id: 'DP',      label: 'Demi-pension (DP)' },
  { id: 'PC',      label: 'Pension complète (PC)' },
  { id: 'ALL_IN',  label: 'All Inclusive' },
  { id: 'AI_SOFT', label: 'All Inclusive Soft' },
]

const BATHROOM_DEFAULTS = ["Papier toilette", "Douche", "Toilettes", "Sèche-cheveux", "Baignoire", "Bidet", "Peignoir"]

const EQUIPMENT_CATS = [
  { t: "essentiels",      items: ['portant', 'télévision à écran plat', 'climatisation', 'linge de maison', 'bureau', 'coffre-fort'] },
  { t: "boissons & snack", items: ['minibar', 'machine à café', 'bouilloire électrique'] },
]

function parseBedTypes(bedTypes = []) {
  return bedTypes.reduce((acc, b) => {
    acc[b] = (acc[b] || 0) + 1
    return acc
  }, { simple: 0, double: 0, king: 0, grandKing: 0 })
}

function serializeBedTypes(beds = {}) {
  const arr = []
  Object.entries(beds).forEach(([type, count]) => {
    for (let i = 0; i < count; i++) arr.push(type)
  })
  return arr
}

function calcCapacity(beds) {
  return Math.max(1,
    (beds.simple    || 0) * 1 +
    (beds.double    || 0) * 2 +
    (beds.king      || 0) * 2 +
    (beds.grandKing || 0) * 2,
  )
}

export default function UpdateRoom() {
  // Support both :id and :hotelId route param names
  const params   = useParams()
  const hotelId  = params.id ?? params.hotelId
  const { roomId } = params
  const navigate = useNavigate()

  const [data, setData]         = useState(null)
  const [beds, setBeds]         = useState({ simple: 0, double: 0, king: 0, grandKing: 0 })
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [customEq, setCustomEq] = useState('')

  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const res  = await api.get(`/hotels/${hotelId}/rooms/${roomId}`)
        const room = res.data
        setData({
          type:              room.type              || 'Double',
          count:             room.count             ?? 1,
          capacity:          room.capacity          ?? 1,
          bedTypes:          room.bedTypes          || [],
          isBathroomPrivate: room.isBathroomPrivate ?? true,
          bathroomAmenities: room.bathroomAmenities || [],
          equipments:        room.equipments        || [],
          pricePerNight:     room.pricePerNight      ?? 0,
          currency:          room.currency          || 'TND',
          agencyPercentage:  room.agencyPercentage  ?? 0,
          discountPrice:     room.discountPrice      ?? '',
          discountExpires:   room.discountExpires    || null,
          status:            room.status            || 'Available',
          linenStatus:       room.linenStatus       ?? true,
          view:              room.view              || null,
          formule:           room.formule           || 'LPD',
        })
        setBeds(parseBedTypes(room.bedTypes || []))
      } catch {
        toast.error('Erreur de chargement')
      } finally {
        setLoading(false)
      }
    }
    fetchRoom()
  }, [hotelId, roomId])

  const update = (patch) => setData(prev => ({ ...prev, ...patch }))

  const updateBeds = (type, inc) => {
    const newBeds = { ...beds, [type]: Math.max(0, (beds[type] || 0) + inc) }
    setBeds(newBeds)
    update({ bedTypes: serializeBedTypes(newBeds), capacity: calcCapacity(newBeds) })
  }

  const toggleArrayItem = (key, val) => {
    const current = data[key] || []
    update({ [key]: current.includes(val) ? current.filter(i => i !== val) : [...current, val] })
  }

  const addCustomEquipment = () => {
    if (!customEq.trim()) return
    update({ equipments: [...data.equipments, customEq.trim()] })
    setCustomEq('')
  }

  const save = async () => {
    setSaving(true)
    try {
      // Only send real Prisma columns — no images / virtual fields
      const payload = {
        type:              data.type,
        count:             Number(data.count),
        capacity:          Number(data.capacity),
        bedTypes:          data.bedTypes,
        isBathroomPrivate: data.isBathroomPrivate,
        bathroomAmenities: data.bathroomAmenities,
        equipments:        data.equipments,
        pricePerNight:     parseFloat(data.pricePerNight),
        currency:          data.currency,
        agencyPercentage:  parseFloat(data.agencyPercentage),
        discountPrice:     data.discountPrice ? parseFloat(data.discountPrice) : null,
        discountExpires:   data.discountExpires ? new Date(data.discountExpires).toISOString() : null,
        status:            data.status,
        linenStatus:       data.linenStatus,
        view:              data.view,
        formule:           data.formule,
      }
      await api.patch(`/hotels/${hotelId}/rooms/${roomId}`, payload)
      toast.success('Chambre mise à jour')
      navigate(-1)
    } catch {
      toast.error('Erreur de sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !data) return (
    <div className="h-screen flex items-center justify-center bg-base-200">
      <Loader2 className="animate-spin text-primary" size={32} />
    </div>
  )

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 p-8 text-black">
          <div className="max-w-6xl mx-auto space-y-6">

            {/* HEADER */}
            <div className="flex justify-between items-center bg-white p-6 rounded-[35px] border border-base-200 shadow-sm">
              <div className="flex items-center gap-5">
                <button onClick={() => navigate(-1)} className="btn btn-circle btn-ghost border border-base-200">
                  <ChevronLeft size={20} className="text-primary" />
                </button>
                <div>
                  <h1 className="text-2xl font-black uppercase italic tracking-tighter text-primary leading-none">Modifier la fiche</h1>
                  <p className="text-[10px] opacity-40 font-black uppercase tracking-[0.2em] mt-1">ID: {roomId}</p>
                </div>
              </div>
              <button onClick={save} disabled={saving} className="btn btn-primary h-14 rounded-2xl font-black uppercase tracking-widest text-[10px] gap-2 px-10">
                {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} Sauvegarder
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">

                {/* CONFIGURATION */}
                <div className="bg-white rounded-[35px] border border-base-200 p-8 shadow-sm">
                  <h3 className="text-[11px] font-black uppercase tracking-[0.2em] mb-8 italic flex items-center gap-2 border-b border-base-100 pb-4 text-primary">
                    <LayoutDashboard size={16} /> configuration technique
                  </h3>

                  <div className="grid grid-cols-2 gap-6">
                    <Field label="Type de chambre">
                      <select
                        className="select select-bordered border-base-200 rounded-2xl font-black uppercase text-xs w-full bg-base-50 text-black"
                        value={data.type}
                        onChange={e => update({ type: e.target.value })}
                      >
                        {ROOM_TYPES.map(t => <option key={t}>{t}</option>)}
                      </select>
                    </Field>
                    <Field label="Inventaire (nb de chambres)">
                      <input
                        type="number" min={1}
                        className="input input-bordered border-base-200 rounded-2xl font-black text-black w-full bg-base-50"
                        value={data.count}
                        onChange={e => update({ count: e.target.value })}
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 gap-6 mt-6">
                    <Field label={`Lits & Capacité (Total: ${data.capacity} pers.)`}>
                      <div className="space-y-2 bg-base-200/20 p-4 rounded-[25px]">
                        {[
                          { key: 'simple',    label: 'Lit simple (1p)' },
                          { key: 'double',    label: 'Lit double (2p)' },
                          { key: 'king',      label: 'King size (2p)' },
                          { key: 'grandKing', label: 'Grand King (2p)' },
                        ].map(({ key, label }) => (
                          <div key={key} className="flex justify-between items-center bg-white p-3 rounded-xl border border-base-200">
                            <span className="text-[9px] font-black uppercase opacity-60">{label}</span>
                            <div className="flex items-center gap-3">
                              <button onClick={() => updateBeds(key, -1)} className="btn btn-xs btn-circle btn-ghost border border-base-200 text-black"><Minus size={12} /></button>
                              <span className="font-black text-xs text-primary w-4 text-center">{beds[key]}</span>
                              <button onClick={() => updateBeds(key, 1)} className="btn btn-xs btn-circle btn-primary"><Plus size={12} /></button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Field>

                    <Field label="Vue (choix unique)">
                      <div className="grid grid-cols-1 gap-2">
                        {VIEWS_LIST.map(({ id, label }) => (
                          <button
                            key={id}
                            onClick={() => update({ view: data.view === id ? null : id })}
                            className={`text-left px-4 py-3 rounded-xl text-[9px] font-black uppercase border-2 transition-all ${
                              data.view === id
                                ? 'bg-primary text-white border-primary shadow-md shadow-primary/20'
                                : 'bg-white border-base-100 opacity-60 hover:opacity-100'
                            }`}
                          >{label}</button>
                        ))}
                      </div>
                    </Field>
                  </div>
                </div>

                {/* EQUIPEMENTS */}
                <div className="bg-white rounded-[35px] border border-base-200 p-8 shadow-sm">
                  <h3 className="text-[11px] font-black uppercase tracking-widest mb-6 italic opacity-40 text-primary">Equipements & Services</h3>
                  {EQUIPMENT_CATS.map(cat => (
                    <div key={cat.t} className="mb-6 last:mb-0">
                      <p className="text-[8px] font-black uppercase opacity-40 mb-3 tracking-widest">{cat.t}</p>
                      <div className="flex flex-wrap gap-2">
                        {cat.items.map(i => (
                          <button
                            key={i}
                            onClick={() => toggleArrayItem('equipments', i)}
                            className={`px-4 py-2.5 rounded-xl text-[9px] font-black uppercase border transition-all ${
                              data.equipments.includes(i)
                                ? 'bg-neutral text-white border-neutral shadow-sm'
                                : 'bg-base-50 border-base-200 opacity-50 hover:opacity-100'
                            }`}
                          >{i}</button>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="mt-8 pt-6 border-t border-base-100">
                    <p className="text-[8px] font-black uppercase opacity-40 mb-3 tracking-widest">Manuel</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="TAPPEZ ICI..."
                        className="input input-bordered border-base-200 flex-1 rounded-xl bg-base-50 font-black text-[10px] uppercase text-black"
                        value={customEq}
                        onChange={e => setCustomEq(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addCustomEquipment()}
                      />
                      <button onClick={addCustomEquipment} className="btn btn-primary rounded-xl px-6 font-black uppercase text-[10px]">Ajouter</button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-4">
                      {data.equipments
                        .filter(e => !EQUIPMENT_CATS.flatMap(c => c.items).includes(e))
                        .map(e => (
                          <div key={e} className="flex items-center gap-2 bg-primary text-white px-3 py-1.5 rounded-lg text-[9px] font-black uppercase">
                            {e}
                            <button onClick={() => toggleArrayItem('equipments', e)}><X size={10} /></button>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT SIDEBAR */}
              <div className="space-y-6">
                {/* PRIX */}
                <div className="bg-white rounded-[40px] border border-base-200 p-8 shadow-sm">
                  <h3 className="text-[11px] font-black uppercase tracking-widest mb-6 italic flex items-center gap-2 text-primary">
                    <Wallet size={16} /> Prix & Pension
                  </h3>
                  <div className="space-y-4">
                    <Field label="Prix Public / Nuit (TND)">
                      <input type="number" min={0} step="0.01"
                        className="input input-bordered border-base-200 rounded-2xl font-black w-full bg-base-50 text-black"
                        value={data.pricePerNight}
                        onChange={e => update({ pricePerNight: e.target.value })}
                      />
                    </Field>
                    <Field label="Commission Agence %">
                      <input type="number" min={0} max={100} step="0.1"
                        className="input input-bordered border-base-200 rounded-2xl font-black w-full bg-base-50 text-black"
                        value={data.agencyPercentage}
                        onChange={e => update({ agencyPercentage: e.target.value })}
                      />
                    </Field>
                    <Field label="Prix Remisé (optionnel)">
                      <input type="number" min={0} step="0.01"
                        className="input input-bordered border-base-200 rounded-2xl font-black w-full bg-base-50 text-black"
                        value={data.discountPrice}
                        onChange={e => update({ discountPrice: e.target.value })}
                      />
                    </Field>
                    <Field label="Expiration remise">
                      <input type="datetime-local"
                        className="input input-bordered border-base-200 rounded-2xl font-black w-full bg-base-50 text-black text-xs"
                        value={data.discountExpires ? new Date(data.discountExpires).toISOString().slice(0, 16) : ''}
                        onChange={e => update({ discountExpires: e.target.value || null })}
                      />
                    </Field>
                    <Field label="Pension">
                      <select
                        className="select select-bordered border-base-200 rounded-2xl font-black uppercase text-[10px] w-full bg-base-50 text-black"
                        value={data.formule}
                        onChange={e => update({ formule: e.target.value })}
                      >
                        {PENSION_OPTIONS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                      </select>
                    </Field>
                  </div>
                </div>

                {/* SANITAIRE */}
                <div className="bg-white rounded-[40px] border border-base-200 p-8 shadow-sm">
                  <h3 className="text-[11px] font-black uppercase tracking-[0.2em] mb-4 opacity-40 italic flex items-center gap-2 text-primary">
                    <Bath size={18} /> sanitaire
                  </h3>
                  <div className="flex items-center justify-between mb-4 p-3 bg-base-50 rounded-xl border border-base-200">
                    <span className="text-[9px] font-black uppercase opacity-60">Salle de bain privée</span>
                    <input type="checkbox" className="toggle toggle-primary toggle-sm"
                      checked={data.isBathroomPrivate}
                      onChange={e => update({ isBathroomPrivate: e.target.checked })}
                    />
                  </div>
                  <div className="space-y-2">
                    {BATHROOM_DEFAULTS.map(b => (
                      <button key={b}
                        onClick={() => toggleArrayItem('bathroomAmenities', b)}
                        className={`w-full text-left px-4 py-2.5 rounded-xl text-[9px] font-black uppercase border-2 transition-all ${
                          data.bathroomAmenities.includes(b)
                            ? 'bg-primary text-white border-primary shadow-md shadow-primary/20'
                            : 'bg-white border-base-100 opacity-40 hover:opacity-100'
                        }`}
                      >{b}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div className="space-y-2">
      <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-1">{label}</label>
      {children}
    </div>
  )
}