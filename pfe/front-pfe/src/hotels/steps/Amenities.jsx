import React, { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Save, X, Plus, Trash2, Globe, Clock, ShieldCheck, Image as ImageIcon, MapPin } from 'lucide-react'
import api from '../api/api'
import toast from 'react-hot-toast'

const AMENITY_LIST = [
  "Restaurant", "Service d'étage", "Bar", "Réception ouverte 24h/24", "Sauna",
  "Centre de remise en forme", "Jardin", "Terrasse", "Chambres non-fumeurs",
  "Navette aéroport", "Chambres familiales", "Spa et centre de bien-être",
  "Bain à remous/jacuzzi", "Connexion Wi-Fi gratuite", "Climatisation",
  "Parc aquatique", "Borne de recharge pour les véhicules électriques",
  "Piscine", "Plage"
];

function UpdateHotel() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [formData, setFormData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [customAmenity, setCustomAmenity] = useState("")
  const [customLanguage, setCustomLanguage] = useState("")

  useEffect(() => {
    const fetchHotel = async () => {
      try {
        const res = await api.get(`/hotels/${id}`)
        setFormData(res.data)
      } catch (err) { toast.error('erreur chargement') }
      finally { setLoading(false) }
    }
    fetchHotel()
  }, [id])

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const toggleAmenity = (item) => {
    const current = formData.amenities || []
    const updated = current.includes(item) ? current.filter(i => i !== item) : [...current, item]
    setFormData({ ...formData, amenities: updated })
  }

  const removeImage = (index) => {
    setFormData({ ...formData, images: formData.images.filter((_, i) => i !== index) })
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    try {
      const { id: _, createdAt, updatedAt, owner, ...updatePayload } = formData
      await api.patch(`/hotels/${id}`, updatePayload)
      toast.success('mis à jour avec succès')
      navigate(`/hotels/${id}`)
    } catch (err) { toast.error('erreur modification') }
  }

  if (loading || !formData) return <div className="loading loading-spinner loading-lg mx-auto mt-40 block text-primary"></div>

  return (
    <div className="bg-base-200 min-h-screen lowercase">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 p-8">
          <form onSubmit={handleUpdate} className="max-w-4xl mx-auto space-y-6 pb-32">
            
            <div className="flex justify-between items-center mb-10">
              <button type="button" onClick={() => navigate(-1)} className="btn btn-ghost btn-sm gap-2 opacity-50"><ArrowLeft size={16}/> annuler</button>
              <h1 className="text-2xl font-black uppercase tracking-tighter italic">update establishment</h1>
              <button type="submit" className="btn btn-primary px-10 rounded-2xl font-black">save changes</button>
            </div>

            {/* SECTION 1: IDENTITÉ (ROW LAYOUT) */}
            <div className="bg-base-100 p-8 rounded-[40px] border border-base-300 shadow-sm space-y-4">
              <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary mb-6 pb-2 border-b border-base-200">📍 localisation & type</h2>
              
              {[
                { label: "nom de l'hôtel", name: "name", type: "text" },
                { label: "ville", name: "city", type: "text" },
                { label: "code postal", name: "zipCode", type: "text" },
                { label: "adresse", name: "address", type: "text" },
              ].map(field => (
                <div key={field.name} className="flex items-center py-2">
                  <span className="w-1/3 text-xs font-bold text-gray-400 uppercase">{field.label}</span>
                  <input name={field.name} value={formData[field.name]} onChange={handleInputChange} className="w-2/3 input input-sm bg-base-200 border-none font-bold rounded-xl" />
                </div>
              ))}

              <div className="flex items-center py-2">
                <span className="w-1/3 text-xs font-bold text-gray-400 uppercase">environnement</span>
                <select name="environment" value={formData.environment} onChange={handleInputChange} className="w-2/3 select select-sm bg-base-200 border-none font-bold rounded-xl">
                  <option value="BEACH">plage</option>
                  <option value="CITY">ville</option>
                  <option value="RURAL">rural</option>
                  <option value="DESERT">désert</option>
                </select>
              </div>

              <div className="flex items-center py-2">
                <span className="w-1/3 text-xs font-bold text-gray-400 uppercase">classement</span>
                <select name="stars" value={formData.stars} onChange={handleInputChange} className="w-2/3 select select-sm bg-base-200 border-none font-bold rounded-xl">
                  {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} étoiles</option>)}
                </select>
              </div>
            </div>

            {/* SECTION 2: LOGISTIQUE */}
            <div className="bg-base-100 p-8 rounded-[40px] border border-base-300 shadow-sm space-y-4">
              <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary mb-6 pb-2 border-b border-base-200">⚙️ services & règles</h2>
              
              <div className="flex items-center py-2">
                <span className="w-1/3 text-xs font-bold text-gray-400 uppercase">petit-déjeuner</span>
                <input type="checkbox" name="hasBreakfast" checked={formData.hasBreakfast} onChange={handleInputChange} className="checkbox checkbox-primary" />
              </div>

              <div className="flex items-center py-2">
                <span className="w-1/3 text-xs font-bold text-gray-400 uppercase">parking</span>
                <input type="checkbox" name="hasParking" checked={formData.hasParking} onChange={handleInputChange} className="checkbox checkbox-primary" />
              </div>

              <div className="flex items-center py-2 gap-4">
                <span className="w-1/3 text-xs font-bold text-gray-400 uppercase">check-in</span>
                <div className="flex items-center gap-2">
                  <input type="time" name="checkInFrom" value={formData.checkInFrom} onChange={handleInputChange} className="input input-sm bg-base-200 border-none rounded-lg" />
                  <span className="opacity-30">→</span>
                  <input type="time" name="checkInTo" value={formData.checkInTo} onChange={handleInputChange} className="input input-sm bg-base-200 border-none rounded-lg" />
                </div>
              </div>
            </div>

            {/* SECTION 3: AMENITIES (THE CHECKLIST) */}
            <div className="bg-base-100 p-8 rounded-[40px] border border-base-300 shadow-sm">
              <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary mb-6">🛠️ équipements</h2>
              <div className="grid grid-cols-2 gap-3 mb-6">
                {AMENITY_LIST.map(item => (
                  <label key={item} className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={formData.amenities?.includes(item)} onChange={() => toggleAmenity(item)} className="checkbox checkbox-xs checkbox-primary rounded" />
                    <span className="text-xs font-bold opacity-70">{item}</span>
                  </label>
                ))}
              </div>
              <div className="flex gap-2 p-2 bg-base-200 rounded-2xl">
                <input placeholder="autre équipement..." value={customAmenity} onChange={(e) => setCustomAmenity(e.target.value)} className="input input-sm bg-transparent border-none flex-1 font-bold" />
                <button type="button" onClick={() => { if(customAmenity) {toggleAmenity(customAmenity); setCustomAmenity("")} }} className="btn btn-sm btn-primary rounded-xl"><Plus size={16}/></button>
              </div>
            </div>

            {/* SECTION 4: IMAGES (X TO DELETE) */}
            <div className="bg-base-100 p-8 rounded-[40px] border border-base-300 shadow-sm">
              <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary mb-6">🖼️ galerie photos</h2>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-4">
                {formData.images?.map((img, i) => (
                  <div key={i} className="aspect-square relative group">
                    <img src={`/uploads/${img}`} className="w-full h-full object-cover rounded-2xl border-2 border-base-200 shadow-sm" alt="" />
                    <button type="button" onClick={() => removeImage(i)} className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full shadow-xl opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100">
                      <X size={14} />
                    </button>
                  </div>
                ))}
                <label className="aspect-square rounded-2xl border-2 border-dashed border-base-300 flex items-center justify-center cursor-pointer hover:bg-base-200 transition-colors">
                  <Plus size={24} className="opacity-20" />
                  <input type="file" multiple className="hidden" />
                </label>
              </div>
            </div>

          </form>
        </div>
      </div>
    </div>
  )
}

export default UpdateHotel