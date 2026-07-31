import React from 'react'
import {
  Bed, Bath, Euro,
  Users, ShieldCheck, Wallet, Eye, Coffee, Wind
} from 'lucide-react'

function ReviewRooms({ data, onSubmit, onBack }) {

  const allAmenities = [
    ...(data.equipments || []),
    ...(data.bathroomAmenities || [])
  ];

  const pensionLabel = {
    LPD: "Petit-déjeuner",
    DP: "Demi-pension",
    PC: "Pension complète",
    ALL_IN: "All inclusive",
    AI_SOFT: "All inclusive soft"
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-8 pb-10">

      {/* HEADER */}
      <div className="flex items-center gap-3 px-2">
        <ShieldCheck size={18} className="text-success" />
        <div>
          <h2 className="text-lg font-bold uppercase tracking-wide text-primary">
            Vérification finale
          </h2>
          <p className="text-[10px] opacity-40 uppercase tracking-widest">
            résumé de votre logement
          </p>
        </div>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* LOGEMENT */}
        <div className="bg-base-50 border border-base-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-primary">
            <Bed size={16} />
            <span className="text-[10px] font-bold uppercase tracking-widest">logement</span>
          </div>
          <p className="text-xl font-bold">{data.count}x {data.type}</p>
          <div className="flex flex-wrap gap-2">
            <span className="text-[10px] bg-white px-3 py-1 rounded-full flex items-center gap-1">
              <Users size={12} /> {data.capacity} pers
            </span>
            <span className="text-[10px] bg-white px-3 py-1 rounded-full flex items-center gap-1">
              <Bath size={12} /> {data.isBathroomPrivate ? "privée" : "partagée"}
            </span>
            {data.view && (
              <span className="text-[10px] bg-white px-3 py-1 rounded-full flex items-center gap-1">
                <Eye size={12} /> {data.view}
              </span>
            )}
            {data.pension && (
              <span className="text-[10px] bg-white px-3 py-1 rounded-full flex items-center gap-1">
                <Coffee size={12} /> {pensionLabel[data.pension]}
              </span>
            )}
          </div>
        </div>

        {/* PRICE */}
        <div className="bg-primary text-white rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 opacity-80">
            <Euro size={16} />
            <span className="text-[10px] font-bold uppercase tracking-widest">prix</span>
          </div>
          <p className="text-3xl font-black">
            {data.pricePerNight}{" "}
            <span className="text-sm opacity-60">{data.currency}</span>
          </p>
          <div className="flex items-center gap-2 text-[10px] opacity-80">
            <Wallet size={12} />
            {data.paymentMethod === 'online' ? 'paiement en ligne' : 'sur place'}
          </div>
        </div>

        {/* AMENITIES */}
        <div className="md:col-span-2 bg-base-50 border border-base-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-primary">
            <Wind size={16} />
            <span className="text-[10px] font-bold uppercase tracking-widest">équipements</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {allAmenities.length > 0 ? (
              allAmenities.map((a, i) => (
                <span key={i} className="text-[10px] bg-white px-3 py-1 rounded-full uppercase font-bold">
                  {a}
                </span>
              ))
            ) : (
              <span className="text-[10px] opacity-40 uppercase">aucun équipement</span>
            )}
          </div>
        </div>

      </div>

      {/* NAV */}
      <div className="flex gap-3 pt-6 border-t border-base-200">
        <button
          onClick={onBack}
          className="btn btn-ghost flex-1 h-12 rounded-xl text-[10px] uppercase font-bold"
        >retour</button>
        <button
          onClick={onSubmit}
          className="btn btn-primary flex-1 h-12 rounded-xl text-[10px] uppercase font-bold"
        >publier</button>
      </div>

    </div>
  )
}

export default ReviewRooms;