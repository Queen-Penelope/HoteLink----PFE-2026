import React, { createContext, useState, useContext, useEffect } from 'react';
import { AuthContext } from './AuthContext';

export const TutorialContext = createContext();

const USER_STEPS = [
  {
    id: 'welcome',
    title: 'Bienvenue sur HoteLink !',
    description: 'Nous allons vous faire découvrir toutes les fonctionnalités de notre plateforme de réservation hôtelière en quelques étapes.',
    icon: '🎉',
    page: '/',
    target: null,
  },
  {
    id: 'search',
    title: 'Recherchez votre hôtel',
    description: 'Utilisez la barre de recherche pour trouver un hôtel par nom ou destination. Filtrez par étoiles, environnement et budget.',
    icon: '🔍',
    page: '/',
    target: 'home-search',
  },
  {
    id: 'hotels',
    title: 'Parcourez les hôtels',
    description: 'Explorez notre catalogue. Cliquez sur un hôtel pour voir ses détails, photos, chambres disponibles et tarifs.',
    icon: '🏨',
    page: '/',
    target: 'home-hotels',
  },
  {
    id: 'reservation',
    title: 'Réservez en quelques clics',
    description: "Choisissez vos dates d'arrivée et de départ, sélectionnez une chambre et confirmez votre réservation facilement.",
    icon: '📅',
    page: '/',
    target: null,
  },
  {
    id: 'profile',
    title: 'Votre profil',
    description: "Cliquez sur l'icône en haut à droite pour accéder à votre profil, modifier vos informations et gérer votre compte.",
    icon: '👤',
    page: '/',
    target: 'navbar-profile',
  },
  {
    id: 'history',
    title: 'Historique des réservations',
    description: 'Retrouvez toutes vos réservations passées et à venir, consultez les détails et le statut de chaque séjour.',
    icon: '📋',
    page: '/reservations-historique',
    target: null,
  },
  {
    id: 'chatbot',
    title: 'Support & Assistance',
    description: 'Notre chatbot est disponible 24h/24 pour vous aider. Cliquez sur le bouton en bas à droite pour démarrer une conversation.',
    icon: '💬',
    page: '/',
    target: 'floating-chatbot',
  },
  {
    id: 'done',
    title: 'Vous êtes prêt !',
    description: 'Vous connaissez maintenant toutes les fonctionnalités essentielles. Bonne navigation et bons séjours avec HoteLink !',
    icon: '✅',
    page: '/',
    target: null,
  },
];

const AGENCY_STEPS = [
  {
    id: 'welcome',
    title: 'Bienvenue dans votre espace Agence !',
    description: 'Gérez vos hôtels, suivez vos réservations et analysez vos performances depuis votre tableau de bord dédié.',
    icon: '🏢',
    page: '/agency/dashboard',
    target: null,
  },
  {
    id: 'dashboard',
    title: 'Tableau de bord',
    description: "Visualisez en temps réel vos statistiques clés : revenus, réservations, taux d'occupation et tendances.",
    icon: '📊',
    page: '/agency/dashboard',
    target: 'sidebar-dashboard',
  },
  {
    id: 'hotels',
    title: 'Gestion des hôtels',
    description: 'Ajoutez et gérez vos établissements. Configurez les chambres, photos, services et disponibilités pour chaque hôtel.',
    icon: '🏨',
    page: '/agency/hotels',
    target: 'sidebar-hotels',
  },
  {
    id: 'reservations',
    title: 'Réservations',
    description: "Consultez et suivez toutes les réservations effectuées dans vos hôtels, avec les informations clients et l'historique complet.",
    icon: '📅',
    page: '/agency/reservations',
    target: 'sidebar-reservations',
  },
  {
    id: 'contract',
    title: 'Contrat',
    description: "Consultez votre contrat avec HoteLink, les conditions générales, les frais de commission et les dates d'engagement.",
    icon: '📄',
    page: '/agency/contract',
    target: 'sidebar-contract',
  },
  {
    id: 'reports',
    title: 'Rapports',
    description: 'Analysez vos performances avec des rapports détaillés sur les revenus, les tendances de réservation et les statistiques.',
    icon: '📈',
    page: '/agency/reports',
    target: 'sidebar-reports',
  },
  {
    id: 'archive',
    title: 'Archive',
    description: 'Accédez aux données archivées de vos hôtels et réservations passées pour un historique complet.',
    icon: '🗂️',
    page: '/agency/archive',
    target: 'sidebar-archive',
  },
  {
    id: 'support',
    title: 'Support',
    description: "Contactez notre équipe support pour toute question technique ou demande d'assistance concernant votre espace agence.",
    icon: '🎯',
    page: '/agency/support',
    target: 'sidebar-support',
  },
  {
    id: 'done',
    title: 'Vous maîtrisez votre espace !',
    description: "Tout est en place pour gérer vos hôtels efficacement. Commencez dès maintenant à configurer vos établissements !",
    icon: '✅',
    page: '/agency/dashboard',
    target: null,
  },
];

export function TutorialProvider({ children }) {
  const { user } = useContext(AuthContext);
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [steps, setSteps] = useState([]);

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'USER' && user.role !== 'AGENCY') return;

    const key = `tutorial_done_${user.id}`;
    if (localStorage.getItem(key)) return;

    const roleSteps = user.role === 'USER' ? USER_STEPS : AGENCY_STEPS;
    setSteps(roleSteps);
    setStepIndex(0);
    setActive(true);
  }, [user?.id]);

  // ✅ Clean nextStep — no side effects inside setState
  const nextStep = () => {
    if (stepIndex < steps.length - 1) {
      setStepIndex(i => i + 1);
    } else {
      completeTutorial();
    }
  };

  const prevStep = () => {
    setStepIndex(i => (i > 0 ? i - 1 : i));
  };

  const skipTutorial = () => completeTutorial();

  const completeTutorial = () => {
    if (user) localStorage.setItem(`tutorial_done_${user.id}`, 'true');
    setActive(false);
    setStepIndex(0);
  };

  const currentStep = steps[stepIndex] || null;

  return (
    <TutorialContext.Provider value={{ active, stepIndex, steps, currentStep, nextStep, prevStep, skipTutorial }}>
      {children}
    </TutorialContext.Provider>
  );
}