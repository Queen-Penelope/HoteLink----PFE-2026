import React, { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import SidebarAgence from '../../components/SidebarAgence'
import { useParams, useNavigate } from 'react-router-dom'
import { Save, Plus, MapPin, Clock, ShieldCheck, Globe } from 'lucide-react'
import api from '../../api/api'
import toast from 'react-hot-toast'

const AMENITY_LIST = [
  "Restaurant", "Service d'étage", "Bar", "Réception ouverte 24h/24", "Sauna",
  "Centre de remise en forme", "Jardin", "Terrasse", "Chambres non-fumeurs",
  "Navette aéroport", "Chambres familiales", "Spa et centre de bien-être",
  "Bain à remous/jacuzzi", "Connexion Wi-Fi gratuite", "Climatisation",
  "Parc aquatique", "Borne de recharge pour les véhicules électriques",
  "Piscine", "Plage"
];

const LANGUAGE_LIST = ["Français", "Anglais", "Arabe", "Allemand", "Italien", "Espagnol", "Russe"];

const TIME_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const hour = i < 10 ? `0${i}:00` : `${i}:00`;
  return hour;
});

// CRITICAL: Move FieldRow OUTSIDE the main component 
// This prevents losing input focus on every keystroke.
const FieldRow = ({ label, children }) => (
  <div className="flex items-center justify-between py-4 border-b border-base-200 last:border-0">
    <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 w-1/3">{label}</span>
    <div className="w-2/3 flex justify-end">
      {children}
    </div>
  </div>
)

function UpdateHotel() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [formData, setFormData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [customAmenity, setCustomAmenity] = useState("")

  useEffect(() => {
    const fetchHotel = async () => {
      try {
        const res = await api.get(`/hotels/${id}`)
        setFormData(res.data)
      } catch (err) { 
        toast.error('erreur chargement') 
      } finally { 
        setLoading(false) 
      }
    }
    fetchHotel()
  }, [id])

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    // Use functional update to keep focus stable
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }))
  }

  const toggleItem = (field, item) => {
    const current = formData[field] || []
    const updated = current.includes(item) 
      ? current.filter(i => i !== item) 
      : [...current, item]
    
    setFormData(prev => ({ ...prev, [field]: updated }))
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    try {
      // Destructure to remove fields that cause errors (images = 431 error, rooms = Prisma crash)
      const { 
        id: _, 
        createdAt, 
        updatedAt, 
        owner, 
        ownerId, 
        rooms, 
        images, 
        ...updatePayload 
      } = formData

      await api.patch(`/hotels/${id}`, updatePayload)
      toast.success('modifié avec succès')
      navigate(`/hotels/${id}`)
    } catch (err) { 
      toast.error('erreur modification') 
    }
  }

  if (loading || !formData) return (
    <div className="loading loading-spinner loading-lg mx-auto mt-40 block text-primary"></div>
  )

  return (
    <div className="bg-base-200 min-h-screen lowercase">
      <Navbar />
      <div className="flex pt-20">
        <SidebarAgence />
        <div className="flex-1 ml-64 p-8">
          <form onSubmit={handleUpdate} className="max-w-4xl mx-auto space-y-8 pb-32">
            
            <div className="flex justify-between items-end mb-4">
              <h1 className="text-4xl font-black uppercase tracking-tighter">Mise à jour</h1>
              <button type="submit" className="btn btn-primary px-12 rounded-2xl font-black italic shadow-lg shadow-primary/20">
                <Save size={18} /> save changes
              </button>
            </div>

            {/* 01. LOCALISATION */}
            <div className="bg-white p-8 rounded-[40px] border border-base-300 shadow-sm">
              <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary mb-6 flex items-center gap-2">
                <MapPin size={14}/> localisation & type
              </h3>
              <FieldRow label="nom">
                <input name="name" value={formData.name || ''} onChange={handleInputChange} className="input input-sm bg-base-200 border-none font-bold w-full max-w-xs text-right rounded-xl" />
              </FieldRow>
              <FieldRow label="Pays">
                <input name="city" value={formData.city || ''} onChange={handleInputChange} className="input input-sm bg-base-200 border-none font-bold w-full max-w-xs text-right rounded-xl" />
              </FieldRow>
              <FieldRow label="adresse">
                <input name="address" value={formData.address || ''} onChange={handleInputChange} className="input input-sm bg-base-200 border-none font-bold w-full max-w-xs text-right rounded-xl" />
              </FieldRow>
              <FieldRow label="environnement">
                <select name="environment" value={formData.environment || 'CITY'} onChange={handleInputChange} className="select select-sm bg-base-200 border-none font-bold w-full max-w-xs rounded-xl">
                  <option value="BEACH">plage</option>
                  <option value="CITY">Pays</option>
                  <option value="RURAL">rural</option>
                </select>
              </FieldRow>
            </div>

            {/* 02. LOGISTIQUE */}
            <div className="bg-white p-8 rounded-[40px] border border-base-300 shadow-sm">
              <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary mb-6 flex items-center gap-2">
                <Clock size={14}/> logistique & horaires
              </h3>
              <FieldRow label="check-in">
                <div className="flex items-center gap-2">
                  <select name="checkInFrom" value={formData.checkInFrom || '00:00'} onChange={handleInputChange} className="select select-xs bg-base-200 border-none font-bold rounded-lg">
                    {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <span className="opacity-30">→</span>
                  <select name="checkInTo" value={formData.checkInTo || '00:00'} onChange={handleInputChange} className="select select-xs bg-base-200 border-none font-bold rounded-lg">
                    {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </FieldRow>
              <FieldRow label="check-out">
                <div className="flex items-center gap-2">
                  <select name="checkOutFrom" value={formData.checkOutFrom || '00:00'} onChange={handleInputChange} className="select select-xs bg-base-200 border-none font-bold rounded-lg">
                    {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <span className="opacity-30">→</span>
                  <select name="checkOutTo" value={formData.checkOutTo || '00:00'} onChange={handleInputChange} className="select select-xs bg-base-200 border-none font-bold rounded-lg">
                    {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </FieldRow>
              <FieldRow label="options">
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="hasBreakfast" checked={!!formData.hasBreakfast} onChange={handleInputChange} className="checkbox checkbox-primary checkbox-sm" />
                    <span className="text-[10px] font-bold uppercase">petit-déj</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="hasParking" checked={!!formData.hasParking} onChange={handleInputChange} className="checkbox checkbox-primary checkbox-sm" />
                    <span className="text-[10px] font-bold uppercase">parking</span>
                  </label>
                </div>
              </FieldRow>
            </div>

            {/* 03. ÉQUIPEMENTS & LANGUES */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-8 rounded-[40px] border border-base-300 shadow-sm">
                <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary mb-6 flex items-center gap-2">
                  <ShieldCheck size={14}/> équipements
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                  {AMENITY_LIST.map(item => (
                    <label key={item} className="flex items-center gap-3 cursor-pointer group">
                      <input type="checkbox" checked={formData.amenities?.includes(item)} onChange={() => toggleItem('amenities', item)} className="checkbox checkbox-xs checkbox-primary rounded" />
                      <span className="text-xs font-bold opacity-60 group-hover:opacity-100">{item}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <input placeholder="autre..." value={customAmenity} onChange={(e) => setCustomAmenity(e.target.value)} className="input input-xs bg-base-200 border-none flex-1 rounded-lg" />
                  <button type="button" onClick={() => { if(customAmenity) {toggleItem('amenities', customAmenity); setCustomAmenity("")} }} className="btn btn-xs btn-primary rounded-lg"><Plus size={14}/></button>
                </div>
              </div>

              <div className="bg-white p-8 rounded-[40px] border border-base-300 shadow-sm">
                <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary mb-6 flex items-center gap-2">
                  <Globe size={14}/> langues
                </h3>
                <div className="space-y-2">
                  {LANGUAGE_LIST.map(lang => (
                    <label key={lang} className="flex items-center gap-3 cursor-pointer group">
                      <input type="checkbox" checked={formData.languages?.includes(lang)} onChange={() => toggleItem('languages', lang)} className="checkbox checkbox-xs checkbox-primary rounded" />
                      <span className="text-xs font-bold opacity-60 group-hover:opacity-100">{lang}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default UpdateHotel