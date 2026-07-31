import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import Navbar from '../../components/Navbar';
import SidebarAgence from '../../components/SidebarAgence';

import InformationsGenerales from '../steps/InformationsGenerales';
import Languages from '../steps/Languages';
import Service from '../steps/Service';
import Restrictions from '../steps/ServicesAndRules';
import Images from '../steps/Images';
import Review from '../steps/Review';

export default function AddHotelAgency() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isStepValid, setIsStepValid] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [duplicateModal, setDuplicateModal] = useState(false);
  const [nameFieldKey, setNameFieldKey] = useState(0); // forces InformationsGenerales to refocus name

  const [formData, setFormData] = useState({
    name: '', stars: 0, environment: 'CITY', images: [], address: '', city: '',
    zipCode: '', country: '', capacity: 0, amenities: [],
    languages: [], hasBreakfast: false, hasParking: false,
    checkInFrom: '14:00', checkInTo: '00:00', checkOutFrom: '06:00', checkOutTo: '12:00',
  });

  const updateData = (newData) => setFormData(prev => ({ ...prev, ...newData }));

  const next = async () => {
    if (step === 1 && !isStepValid) {
      setSubmitted(true);
      return toast.error('Veuillez remplir les champs obligatoires');
    }

    if (step === 1) {
      // Check duplicate against ALL hotels on the platform via API
      try {
        const res = await api.get('/hotels');
        const allHotels = res.data;
        const duplicate = allHotels.some(
          h => h.name.trim().toLowerCase() === formData.name.trim().toLowerCase()
        );
        if (duplicate) {
          setDuplicateModal(true);
          return;
        }
      } catch {
        // If check fails, let it through — backend will catch it at submit
      }
    }

    setSubmitted(false);
    setStep(prev => prev + 1);
  };

  const handleRename = () => {
    setDuplicateModal(false);
    updateData({ name: '' });
    setNameFieldKey(k => k + 1); // signal InformationsGenerales to refocus
  };

  const handleCreate = async () => {
    const loading = toast.loading('Création de l\'hôtel...');
    try {
      const { images, ...hotelData } = formData;
      const { data: hotel } = await api.post('/hotels/add-hotel', {
        ...hotelData,
        stars: parseInt(hotelData.stars),
      });

      if (images.length > 0) {
        toast.loading('Upload des photos...', { id: loading });
        const form = new FormData();
        images.forEach(file => form.append('images', file));
        await api.post(`/hotels/${hotel.id}/images`, form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      toast.success('Hôtel créé !', { id: loading });
      navigate('/agency/hotels');
    } catch (err) {
      if (err.response?.status === 409) {
        toast.dismiss(loading);
        setStep(1); // go back to step 1
        setDuplicateModal(true);
      } else {
        toast.error(err.response?.data?.message || 'Erreur lors de la création', { id: loading });
      }
    }
  };

  const renderStep = () => {
    const props = { data: formData, update: updateData, setIsValid: setIsStepValid, submitted };
    switch (step) {
      case 1: return <InformationsGenerales {...props} nameFieldKey={nameFieldKey} />;
      case 2: return <Languages {...props} />;
      case 3: return <Service {...props} />;
      case 4: return <Restrictions {...props} />;
      case 5: return <Images {...props} />;
      case 6: return <Review data={formData} />;
      default: return null;
    }
  };

  return (
    <div className="bg-base-200 min-h-screen lowercase">
      <Navbar />
      <div className="flex pt-20">
        <SidebarAgence />
        <div className="flex-1 ml-64 p-8">
          <div className="max-w-4xl mx-auto">

            <button onClick={() => navigate('/agency/hotels')} className="btn btn-ghost btn-sm mb-6 opacity-50 hover:opacity-100">← Annuler</button>

            <div className="mb-10 text-center">
              <progress className="progress progress-primary w-full h-3 rounded-full" value={step} max="6" />
              <div className="flex justify-between text-[10px] font-black mt-2 opacity-40 uppercase tracking-widest">
                <span>Infos</span><span>Langues</span><span>Services</span><span>Règles</span><span>Photos</span><span>Review</span>
              </div>
            </div>

            <div className="bg-white rounded-[2.5rem] p-10 border border-base-200 shadow-sm min-h-[550px]">
              {renderStep()}
            </div>

            <div className="flex justify-between mt-8">
              <button className={`btn btn-ghost px-10 rounded-xl ${step === 1 ? 'invisible' : ''}`} onClick={() => setStep(step - 1)}>Retour</button>
              <button className="btn btn-primary px-12 rounded-xl font-bold italic uppercase" onClick={step === 6 ? handleCreate : next}>
                {step === 6 ? 'Confirmer' : 'Continuer'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* DUPLICATE MODAL */}
      {duplicateModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-base-100 w-full max-w-md rounded-[2.5rem] shadow-2xl border border-base-300 p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-warning/10 flex items-center justify-center mx-auto mb-6 text-3xl">⚠️</div>
            <h2 className="text-2xl font-black uppercase tracking-tight italic mb-3">
              hôtel <span className="text-warning">déjà existant</span>
            </h2>
            <p className="text-sm opacity-60 leading-relaxed mb-2">
              Un hôtel portant le nom{' '}
              <span className="font-bold text-base-content opacity-100">« {formData.name} »</span>{' '}
              est déjà présent sur la plateforme.
            </p>
            <p className="text-sm opacity-60 leading-relaxed mb-8">
              Vous pouvez retourner à la liste et le sélectionner depuis les établissements existants, ou modifier le nom pour créer un nouvel établissement.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => navigate('/agency/hotels')}
                className="btn btn-warning text-white w-full rounded-2xl font-black uppercase italic"
              >
                voir la liste des hôtels
              </button>
              <button
                onClick={handleRename}
                className="btn btn-ghost w-full rounded-2xl font-bold opacity-50 hover:opacity-100"
              >
                modifier le nom
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}