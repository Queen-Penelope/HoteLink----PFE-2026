import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, X, Coffee } from 'lucide-react'

function Equipements({ data, setData, onNext, onBack }) {
  const [customItem, setCustomItem] = useState("");

  const cats = [
    {
      t: "essentiels",
      items: [
        'portant',
        'télévision à écran plat',
        'climatisation',
        'linge de maison',
        'bureau',
        'coffre-fort'
      ]
    },
    {
      t: "boissons & snack",
      items: [
        'minibar',
        'machine à café',
        'bouilloire électrique'
      ]
    }
  ];

  const pensionOptions = [
    { id: 'LPD', label: 'petit-déjeuner (LPD)' },
    { id: 'DP', label: 'demi-pension (DP)' },
    { id: 'PC', label: 'pension complète (PC)' },
    { id: 'ALL_IN', label: 'all inclusive' },
    { id: 'AI_SOFT', label: 'all inclusive soft' }
  ];

  // FIXED: safe array handling
  const toggleEquipment = (val) => {
    const current = data.equipments || [];
    const updated = current.includes(val)
      ? current.filter(i => i !== val)
      : [...current, val];

    setData({ ...data, equipments: updated });
  };

  const addCustomItem = (e) => {
    if (e.key === 'Enter' || e.type === 'click') {
      e.preventDefault();

      const current = data.equipments || [];

      if (customItem.trim() && !current.includes(customItem.trim())) {
        setData({
          ...data,
          equipments: [...current, customItem.trim()]
        });
        setCustomItem("");
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in duration-300">

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">

        {/* LEFT SIDE */}
        <div className="space-y-10">

          {/* PENSION */}
          <section className="space-y-4">

            <label className="px-2 flex items-center gap-2">
              <Coffee size={14} className="opacity-30" />
              <span className="text-[10px] font-black uppercase tracking-widest opacity-40 text-primary">
                formule de séjour (pension)
              </span>
            </label>

            <div className="bg-base-50 p-6 rounded-[35px] border border-base-200 space-y-2">

              {pensionOptions.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all ${
                    data.pension === opt.id
                      ? 'bg-white shadow-sm'
                      : 'hover:bg-white/40'
                  }`}
                >

                  <span className={`text-[10px] font-black uppercase tracking-tight ${
                    data.pension === opt.id ? 'text-primary' : 'opacity-40'
                  }`}>
                    {opt.label}
                  </span>

                  <input
                    type="radio"
                    name="pension"
                    checked={data.pension === opt.id}
                    onChange={() => setData({ ...data, pension: opt.id })}
                    className="radio radio-primary radio-sm border-2"
                  />

                </label>
              ))}

            </div>
          </section>

          {/* CUSTOM */}
          <section className="space-y-4">

            <label className="text-[10px] font-black uppercase tracking-widest text-primary px-2">
              équipements sur mesure
            </label>

            <div className="bg-white border-2 border-base-200 rounded-[35px] p-8 shadow-sm">

              <div className="flex gap-2 mb-6">

                <input
                  type="text"
                  value={customItem}
                  onChange={(e) => setCustomItem(e.target.value)}
                  onKeyDown={addCustomItem}
                  placeholder="ex: console de jeux..."
                  className="input bg-base-100 w-full rounded-2xl font-bold text-sm placeholder:opacity-30 border-none focus:outline-none h-12"
                />

                <button
                  type="button"
                  onClick={addCustomItem}
                  className="btn btn-primary btn-square rounded-2xl h-12 w-12"
                >
                  <Plus size={20} />
                </button>

              </div>

              <div className="flex flex-wrap gap-2">

                {(data.equipments || [])
                  .filter(item =>
                    !cats.flatMap(c => c.items).includes(item)
                  )
                  .map(custom => (
                    <div
                      key={custom}
                      className="flex items-center gap-2 bg-neutral-900 text-white px-4 py-2 rounded-full"
                    >
                      <span className="text-[10px] font-black uppercase">
                        {custom}
                      </span>

                      <button
                        onClick={() => toggleEquipment(custom)}
                        className="hover:text-red-400"
                      >
                        <X size={14} />
                      </button>

                    </div>
                  ))}

              </div>

            </div>
          </section>

        </div>

        {/* RIGHT SIDE */}
        <div className="space-y-8">

          <label className="px-2 block">
            <span className="text-[10px] font-black uppercase tracking-widest opacity-40 text-primary">
              catalogue d'équipements
            </span>
          </label>

          {cats.map(cat => (
            <div key={cat.t} className="space-y-3">

              <h3 className="text-[9px] font-black uppercase tracking-[0.3em] opacity-20 px-3">
                {cat.t}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-base-50 p-6 rounded-[35px] border border-base-200">

                {cat.items.map(i => (
                  <label
                    key={i}
                    className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${
                      (data.equipments || []).includes(i)
                        ? 'bg-white shadow-sm'
                        : 'hover:bg-white/40'
                    }`}
                  >

                    <input
                      type="checkbox"
                      checked={(data.equipments || []).includes(i)}
                      onChange={() => toggleEquipment(i)}
                      className="checkbox checkbox-primary checkbox-xs border-2"
                    />

                    <span className={`text-[10px] font-black uppercase ${
                      (data.equipments || []).includes(i)
                        ? 'text-primary'
                        : 'opacity-40'
                    }`}>
                      {i}
                    </span>

                  </label>
                ))}

              </div>
            </div>
          ))}

        </div>

      </div>

      {/* FOOTER */}
      <div className="flex gap-4 pt-10 border-t border-base-100">

        <button
          onClick={onBack}
          className="btn btn-ghost flex-1 h-16 rounded-[25px] font-black uppercase text-[10px] tracking-widest"
        >
          <ChevronLeft size={16} /> retour
        </button>

        <button
          onClick={onNext}
          className="btn btn-primary flex-[3] h-16 rounded-[25px] font-black uppercase text-[10px] tracking-widest shadow-2xl shadow-primary/20"
        >
          continuer <ChevronRight size={16} />
        </button>

      </div>

    </div>
  );
}

export default Equipements;