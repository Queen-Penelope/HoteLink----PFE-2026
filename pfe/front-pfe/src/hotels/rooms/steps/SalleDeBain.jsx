import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'

function SalleDeBain({ data, setData, onNext, onBack }) {
  const [customItem, setCustomItem] = useState("");

  const options = [
    "Papier toilette",
    "Douche",
    "Toilettes",
    "Sèche-cheveux",
    "Baignoire",
    "Bidet",
    "Peignoir"
  ];

  const toggleAmenity = (item) => {
    const current = data.bathroomAmenities || [];
    const updated = current.includes(item)
      ? current.filter(i => i !== item)
      : [...current, item];

    setData({ ...data, bathroomAmenities: updated });
  };

  const addCustomItem = (e) => {
    if (e.key === 'Enter' || e.type === 'click') {
      e.preventDefault();

      if (
        customItem.trim() &&
        !data.bathroomAmenities?.includes(customItem.trim())
      ) {
        setData({
          ...data,
          bathroomAmenities: [
            ...(data.bathroomAmenities || []),
            customItem.trim()
          ]
        });
        setCustomItem("");
      }
    }
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-8 animate-in fade-in duration-300 px-6">

      {/* PRIVACY */}
      <div className="space-y-3">

        <div className="px-1">
          <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">
            confidentialité
          </span>
        </div>

        <div className="bg-base-50 p-5 rounded-3xl border border-base-200 space-y-4">

          <h2 className="text-xl font-semibold text-primary leading-snug">
            La salle de bains est-elle privée ?
          </h2>

          <div className="flex gap-10">

            {[
              { val: true, label: 'Oui' },
              { val: false, label: 'Non' }
            ].map((opt) => (
              <label key={opt.label} className="flex items-center gap-3 cursor-pointer">

                <input
                  type="radio"
                  name="privacy"
                  checked={data.isBathroomPrivate === opt.val}
                  onChange={() => setData({ ...data, isBathroomPrivate: opt.val })}
                  className="radio radio-primary radio-sm border-2"
                />

                <span className={`text-sm font-medium ${
                  data.isBathroomPrivate === opt.val
                    ? 'text-primary'
                    : 'opacity-40'
                }`}>
                  {opt.label}
                </span>

              </label>
            ))}

          </div>
        </div>
      </div>

      {/* OPTIONS */}
      <div className="space-y-3">

        <div className="px-1">
          <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">
            équipements standards
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-base-50 p-5 rounded-3xl border border-base-200">

          {options.map((item) => (
            <label
              key={item}
              className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                data.bathroomAmenities?.includes(item)
                  ? 'bg-white shadow-sm'
                  : 'hover:bg-white/60'
              }`}
            >

              <input
                type="checkbox"
                checked={data.bathroomAmenities?.includes(item)}
                onChange={() => toggleAmenity(item)}
                className="checkbox checkbox-primary checkbox-sm border-2"
              />

              <span className={`text-sm font-medium ${
                data.bathroomAmenities?.includes(item)
                  ? 'text-primary'
                  : 'text-base-content/60'
              }`}>
                {item}
              </span>

            </label>
          ))}

        </div>
      </div>

      {/* CUSTOM */}
      <div className="space-y-3">

        <div className="px-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
            ajouter d'autres détails
          </span>
        </div>

        <div className="bg-white border border-base-300 rounded-3xl p-5 space-y-4 shadow-sm">

          <div className="flex gap-2">

            <input
              type="text"
              value={customItem}
              onChange={(e) => setCustomItem(e.target.value)}
              onKeyDown={addCustomItem}
              placeholder="ex: douche italienne..."
              className="input bg-base-100 w-full rounded-lg font-medium text-sm placeholder:opacity-40 border-none focus:outline-none"
            />

            <button
              type="button"
              onClick={addCustomItem}
              className="btn btn-primary btn-square rounded-lg"
            >
              <Plus size={18} />
            </button>

          </div>

          {/* TAGS */}
          <div className="flex flex-wrap gap-2">

            {data.bathroomAmenities
              ?.filter(item => !options.includes(item))
              .map(custom => (
                <div
                  key={custom}
                  className="flex items-center gap-2 bg-primary text-white px-3 py-1.5 rounded-full"
                >

                  <span className="text-xs font-medium">
                    {custom}
                  </span>

                  <button
                    onClick={() => toggleAmenity(custom)}
                    className="hover:text-red-200"
                  >
                    <X size={12} />
                  </button>

                </div>
              ))}

          </div>

        </div>
      </div>

      {/* FOOTER */}
      <div className="flex gap-3 pt-6 border-t border-base-200">

        <button
          onClick={onBack}
          className="btn btn-ghost flex-1 h-12 rounded-xl font-medium uppercase text-xs tracking-widest"
        >
          <ChevronLeft size={16} /> retour
        </button>

        <button
          onClick={onNext}
          className="btn btn-primary flex-[2] h-12 rounded-xl font-medium uppercase text-xs tracking-widest"
        >
          continuer <ChevronRight size={16} />
        </button>

      </div>

    </div>
  );
}

export default SalleDeBain;