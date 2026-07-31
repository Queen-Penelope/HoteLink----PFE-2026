import React, { useEffect } from 'react';
import { Clock, Coffee, Car, Info } from 'lucide-react';

export default function ServicesAndRules({ data, update, setIsValid }) {
  
  useEffect(() => {
    if (typeof setIsValid === 'function') setIsValid(true);
  }, [setIsValid]);

  // Generates 00:00 to 23:30 in 30min increments
  const timeSlots = Array.from({ length: 48 }, (_, i) => {
    const hour = Math.floor(i / 2).toString().padStart(2, '0');
    const min = i % 2 === 0 ? '00' : '30';
    return `${hour}:${min}`;
  });

  const handleFromChange = (field, value, type) => {
    const toField = type === 'checkIn' ? 'checkInTo' : 'checkOutTo';
    
    // If the new "From" time is >= the current "To" time, 
    // we must move the "To" time forward.
    if (value >= data[toField]) {
      const currentIndex = timeSlots.indexOf(value);
      const nextTime = timeSlots[currentIndex + 1] || '23:30';
      update({ [field]: value, [toField]: nextTime });
    } else {
      update({ [field]: value });
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 animate-in fade-in duration-500">
      <div className="flex-1 space-y-6">
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Services et conditions</h2>

        {/* Petit-déjeuner */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Coffee size={20} className="text-blue-600" />
            <h3 className="font-bold text-gray-800">Petit-déjeuner</h3>
          </div>
          <p className="text-sm text-gray-600 mb-4">Le petit-déjeuner est-il servi dans votre hébergement ?</p>
          <div className="flex gap-4">
            {[
              { label: 'Oui', value: true },
              { label: 'Non', value: false }
            ].map((opt) => (
              <label key={opt.label} className="flex items-center gap-2 cursor-pointer border px-4 py-2 rounded-xl hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="hasBreakfast"
                  className="radio radio-primary radio-sm"
                  checked={data.hasBreakfast === opt.value}
                  onChange={() => update({ hasBreakfast: opt.value })}
                />
                <span className="text-sm font-medium text-gray-700">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Parking */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Car size={20} className="text-blue-600" />
            <h3 className="font-bold text-gray-800">Parking</h3>
          </div>
          <p className="text-sm text-gray-600 mb-4">Les clients ont-ils accès à un parking ?</p>
          <div className="flex flex-wrap gap-4">
            {[
              { label: 'Oui', value: true },
              { label: 'Non', value: false }
            ].map((opt) => (
              <label key={opt.label} className="flex items-center gap-2 cursor-pointer border px-4 py-2 rounded-xl hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="hasParking"
                  className="radio radio-primary radio-sm"
                  checked={data.hasParking === opt.value}
                  onChange={() => update({ hasParking: opt.value })}
                />
                <span className="text-sm font-medium text-gray-700">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Règles de la maison */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <Clock size={20} className="text-blue-600" />
            <h3 className="font-bold text-gray-800">Règles de la maison</h3>
          </div>
          
          <div className="space-y-8">
            {/* Arrivée Range */}
            <div>
              <p className="text-sm font-bold text-gray-800 mb-4 uppercase tracking-wider text-[11px]">Horaires d'arrivée</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">De</span>
                  <select 
                    className="select select-bordered select-sm w-full focus:outline-none"
                    value={data.checkInFrom}
                    onChange={(e) => handleFromChange('checkInFrom', e.target.value, 'checkIn')}
                  >
                    {timeSlots.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">À</span>
                  <select 
                    className="select select-bordered select-sm w-full focus:outline-none"
                    value={data.checkInTo}
                    onChange={(e) => update({ checkInTo: e.target.value })}
                  >
                    {timeSlots.map(t => (
                      <option 
                        key={t} 
                        value={t} 
                        disabled={t <= data.checkInFrom} // DISBLES EARLIER TIMES
                      >
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Départ Range */}
            <div>
              <p className="text-sm font-bold text-gray-800 mb-4 uppercase tracking-wider text-[11px]">Horaires de départ</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">De</span>
                  <select 
                    className="select select-bordered select-sm w-full focus:outline-none"
                    value={data.checkOutFrom}
                    onChange={(e) => handleFromChange('checkOutFrom', e.target.value, 'checkOut')}
                  >
                    {timeSlots.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">À</span>
                  <select 
                    className="select select-bordered select-sm w-full focus:outline-none"
                    value={data.checkOutTo}
                    onChange={(e) => update({ checkOutTo: e.target.value })}
                  >
                    {timeSlots.map(t => (
                      <option 
                        key={t} 
                        value={t} 
                        disabled={t <= data.checkOutFrom} // DISBLES EARLIER TIMES
                      >
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar Info */}
      <div className="w-full md:w-72">
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 sticky top-4">
          <div className="flex gap-2 text-blue-700 mb-3">
            <Info size={18} />
            <span className="text-sm font-bold">Logistique</span>
          </div>
          <p className="text-xs text-blue-900/70 leading-relaxed">
            Ces horaires permettent aux clients de planifier leur voyage. Vous pourrez ajuster ces paramètres et ajouter des conditions spécifiques (dépôts, clés) plus tard dans votre tableau de bord.
          </p>
        </div>
      </div>
    </div>
  );
}