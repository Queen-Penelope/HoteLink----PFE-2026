import React from 'react';
import { Lightbulb, Check } from 'lucide-react';

const AMENITY_LIST = [
  "Restaurant", "Service d'étage", "Bar", "Réception ouverte 24h/24", "Sauna",
  "Centre de remise en forme", "Jardin", "Terrasse", "Chambres non-fumeurs",
  "Navette aéroport", "Chambres familiales", "Spa et centre de bien-être",
  "Bain à remous/jacuzzi", "Connexion Wi-Fi gratuite", "Climatisation",
  "Parc aquatique", "Borne de recharge pour les véhicules électriques",
  "Piscine", "Plage"
];

export default function Service({ data, update }) {
  
  const toggleAmenity = (item) => {
    const current = data.amenities || [];
    const updated = current.includes(item)
      ? current.filter(i => i !== item)
      : [...current, item];
    update({ amenities: updated });
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 animate-in fade-in duration-500">
      {/* Left Column: Checklist (Image 7) */}
      <div className="flex-1">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Quels équipements proposez-vous ?
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          Sélectionnez les installations disponibles pour les clients dans votre hôtel.
        </p>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6">
          {AMENITY_LIST.map((item) => {
            const isSelected = data.amenities?.includes(item);
            return (
              <label 
                key={item} 
                className="flex items-center gap-3 cursor-pointer group w-fit"
              >
                <div className="relative flex items-center">
                  <input
                    type="checkbox"
                    className="peer appearance-none w-5 h-5 border-2 border-gray-300 rounded checked:bg-blue-600 checked:border-blue-600 transition-all"
                    checked={isSelected}
                    onChange={() => toggleAmenity(item)}
                  />
                  <Check 
                    className="absolute w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 left-0.5 transition-opacity" 
                    strokeWidth={4} 
                  />
                </div>
                <span className={`text-sm transition-colors ${isSelected ? 'text-gray-900 font-medium' : 'text-gray-600'}`}>
                  {item}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Right Column: The Info Box (Image 7) */}
      <div className="w-full md:w-64">
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 shadow-sm">
          <div className="flex gap-3 text-blue-600 mb-3">
            <Lightbulb size={20} />
            <h4 className="text-sm font-bold text-gray-800">Conseil</h4>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            Les équipements listés ici sont ceux que les clients recherchent le plus sur notre plateforme. 
            Vous pourrez ajouter des détails plus précis plus tard.
          </p>
        </div>
      </div>
    </div>
  );
}