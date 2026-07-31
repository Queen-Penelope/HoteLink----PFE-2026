import React from 'react';

export default function Review({ data }) {
  // Helper to ensure stars is treated as a number
  const starCount = parseInt(data.stars) || 0;

  const Group = ({ title, children }) => (
    <div className="mb-6 last:mb-0">
      <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-primary mb-3 pb-1 border-b border-base-300">
        {title}
      </h3>
      <div className="grid grid-cols-1 gap-2">
        {children}
      </div>
    </div>
  );

  const Row = ({ label, value }) => (
    <div className="flex justify-between items-center py-1">
      <span className="text-xs font-bold text-gray-400 uppercase tracking-tight">{label}</span>
      <span className="text-sm font-bold text-base-content">{value || "Non spécifié"}</span>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <h2 className="text-3xl font-black uppercase tracking-tighter border-l-4 border-primary pl-4">
        Vérification Finale
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
        {/* Section 1: L'Établissement */}
        <Group title="📍 Localisation & Type">
          <Row label="Nom de l'hôtel" value={data.name} />
          <Row label="Ville" value={data.city} />
          <Row label="Code Postal" value={data.zipCode} />
          <Row label="Adresse" value={data.address} />
          <Row label="Environnement" value={data.environment} />
          <Row 
            label="Classement" 
            value={starCount > 0 ? "⭐".repeat(starCount) : "Aucune étoile"} 
          />
        </Group>

        {/* Section 2: Logistique & Services */}
        <Group title="⚙️ Services & Règles">
          <Row label="Petit-Déjeuner" value={data.hasBreakfast ? "Inclus" : "Non inclus"} />
          <Row label="Parking" value={data.hasParking ? "Disponible" : "Non disponible"} />
          <Row label="Check-In" value={`${data.checkInFrom} → ${data.checkInTo}`} />
          <Row label="Check-Out" value={`${data.checkOutFrom} → ${data.checkOutTo}`} />
          <Row label="Langues" value={data.languages?.length > 0 ? data.languages.join(', ') : "Français"} />
        </Group>
      </div>

      {/* Section 3: Équipements (Full Width Tags) */}
      <Group title="🛠️ Équipements">
        <div className="flex flex-wrap gap-2 mt-2">
          {data.amenities?.length > 0 ? (
            data.amenities.map((a) => (
              <span key={a} className="badge badge-outline badge-md font-bold px-4 py-3 rounded-lg border-base-300 bg-base-100">
                {a}
              </span>
            ))
          ) : (
            <span className="text-xs italic text-gray-400">Aucun équipement sélectionné</span>
          )}
        </div>
      </Group>

     
    </div>
  );
}