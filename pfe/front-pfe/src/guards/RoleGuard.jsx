import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const RoleGuard = ({ allowedRoles }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) return <div className="p-10">Chargement...</div>;
  if (!user) return <Navigate to="/login" replace />;
  
  return allowedRoles.includes(user.role) 
    ? <Outlet /> 
    : <Navigate to="/unauthorized" replace />;
};

export default RoleGuard;