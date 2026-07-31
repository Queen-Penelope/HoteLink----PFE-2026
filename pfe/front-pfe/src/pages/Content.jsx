import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import DashboardAdmin from './DashboardAdmin';
// import DashboardAgency from './DashboardAgency'; 
// import MarketplaceUser from './MarketplaceUser';

export default function Content() {
  const { user } = useContext(AuthContext);

  if (!user) return null;

  switch (user.role) {
    case 'ADMIN':
      return <DashboardAdmin />;
    case 'AGENCY':
      return <div>Agency Dashboard Content (Work in progress)</div>;
    case 'USER':
      return <div>User Marketplace Content (Work in progress)</div>;
    default:
      return <Navigate to="/login" />;
  }
}