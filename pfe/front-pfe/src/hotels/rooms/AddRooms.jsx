import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'
import api from '../../api/api'

// Step Imports — ImagesRooms removed
import Hebergements from './steps/Hebergements'
import SalleDeBain from './steps/SalleDeBain'
import Equipements from './steps/Equipements'
import Paiement from './steps/Paiement'
import ReviewRooms from './steps/ReviewRooms'

function AddRooms() {
  const { id: hotelId } = useParams()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [hotelName, setHotelName] = useState("chargement...")

  const [roomData, setRoomData] = useState({
    type: 'Double',
    count: 1,
    beds: { simple: 0, double: 1, king: 0, grandKing: 0 },
    capacity: 2,
    isBathroomPrivate: true,
    bathroomAmenities: [],
    equipments: [],
    pricePerNight: 0,
    currency: 'TND',
    agencyPercentage: 0,
    paymentMethod: 'online',
    status: "Available",
    // images & files removed ✅
  })

  useEffect(() => {
    if (hotelId) {
      api.get(`/hotels/${hotelId}`)
        .then(res => setHotelName(res.data.name))
        .catch(err => console.error("Could not fetch hotel name", err))
    }
  }, [hotelId])

  // 5 steps — Photos removed ✅
  const steps = [
    { id: 1, label: 'hébergements' },
    { id: 2, label: 'salle de bain' },
    { id: 3, label: 'équipements' },
    { id: 4, label: 'paiement' },
    { id: 5, label: 'révision' },
  ]

  const handleNext = () => setStep(s => s + 1)
  const handleBack = () => setStep(s => s - 1)

  const submitRooms = async () => {
    if (!hotelId || hotelId === "undefined") {
      toast.error("ID de l'hôtel manquant")
      return
    }

    const loading = toast.loading('enregistrement...')

    try {
      const formattedBedTypes = Object.entries(roomData.beds)
        .filter(([_, q]) => q > 0)
        .map(([t, q]) => `${q}x ${t}`)

      const payload = {
        type: roomData.type,
        count: parseInt(roomData.count, 10),
        capacity: parseInt(roomData.capacity, 10),
        bedTypes: formattedBedTypes,
        isBathroomPrivate: roomData.isBathroomPrivate,
        bathroomAmenities: roomData.bathroomAmenities || [],
        equipments: roomData.equipments || [],
        pricePerNight: parseFloat(roomData.pricePerNight),
        currency: roomData.currency || 'TND',
        agencyPercentage: parseFloat(roomData.agencyPercentage),
        // images removed from payload ✅
        ...(roomData.view && { view: roomData.view }),
        ...(roomData.formule && { formule: roomData.formule }),
      }

      await api.post(`/hotels/${hotelId}/rooms/add-rooms`, payload)

      toast.dismiss(loading)
      toast.success('chambres ajoutées avec succès')
      navigate(`/hotels/${hotelId}`)

    } catch (err) {
      toast.dismiss(loading)
      if (err.response?.data) {
        console.error("Validation Error Details:", err.response.data.message)
        toast.error(`Erreur: ${err.response.data.message}`)
      } else {
        console.error(err)
        toast.error('erreur lors de la sauvegarde')
      }
    }
  }

  return (
    <div className="bg-base-200 min-h-screen lowercase">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 p-12">
          <div className="max-w-5xl mx-auto">

            {/* PROGRESS STEPS — 5 only */}
            <div className="mb-12">
              <div className="flex justify-between items-center relative">
                <div className="absolute top-1/2 left-0 w-full h-[2px] bg-base-300 -translate-y-1/2 z-0"></div>
                {steps.map((s) => (
                  <div key={s.id} className="relative z-10 flex flex-col items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black transition-all duration-500 ${
                      step >= s.id ? 'bg-primary text-white scale-110 shadow-lg shadow-primary/20' : 'bg-base-300 text-base-content/30'
                    }`}>
                      {s.id}
                    </div>
                    <span className={`text-[10px] uppercase tracking-widest font-black transition-opacity duration-500 ${
                      step === s.id ? 'opacity-100 text-primary' : 'opacity-30'
                    }`}>
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* FORM CONTAINER */}
            <div className="bg-white rounded-[35px] shadow-sm border border-base-300 min-h-[600px] flex flex-col overflow-hidden">
              <div className="p-12 flex-1 animate-in fade-in duration-500">
                {step === 1 && <Hebergements data={roomData} setData={setRoomData} onNext={handleNext} />}
                {step === 2 && <SalleDeBain data={roomData} setData={setRoomData} onNext={handleNext} onBack={handleBack} />}
                {step === 3 && <Equipements data={roomData} setData={setRoomData} onNext={handleNext} onBack={handleBack} />}
                {step === 4 && <Paiement data={roomData} setData={setRoomData} onNext={handleNext} onBack={handleBack} />}
                {step === 5 && <ReviewRooms data={roomData} onSubmit={submitRooms} onBack={handleBack} />}
              </div>

              {/* FOOTER */}
              <div className="px-12 py-6 border-t border-base-100 flex justify-between items-center bg-base-50/50">
                <p className="text-[10px] font-black uppercase opacity-40 tracking-widest">
                  hôtel cible : <span className="text-primary">{hotelName || "..."}</span>
                </p>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all ${step === i ? 'bg-primary w-4' : 'bg-base-300'}`} />
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

export default AddRooms