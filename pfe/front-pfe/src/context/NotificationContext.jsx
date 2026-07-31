import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { AuthContext } from './AuthContext';
import api from '../api/api';

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  const socketRef = useRef(null);

  // Fetch existing notifications on mount / user change
  useEffect(() => {
    if (!user || (user.role !== 'ADMIN' && user.role !== 'AGENCY')) return;

    api.get('/notifications')
      .then((res) => setNotifications(res.data))
      .catch(() => {});
  }, [user?.id]);

  // WebSocket connection
  useEffect(() => {
    if (!user || (user.role !== 'ADMIN' && user.role !== 'AGENCY')) return;

    const token = localStorage.getItem('token');
    const socket = io('http://localhost:3000/notifications', {
      auth: { token },
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('notification', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.id]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllRead = async () => {
    await api.patch('/notifications/mark-all-read');
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markReadByTypes = async (types) => {
    const toMark = notifications.filter((n) => !n.read && types.includes(n.type));
    await Promise.all(toMark.map((n) => api.patch(`/notifications/${n.id}/read`)));
    setNotifications((prev) =>
      prev.map((n) => (types.includes(n.type) ? { ...n, read: true } : n))
    );
  };

  const unreadByType = notifications.reduce((acc, n) => {
    if (!n.read) acc[n.type] = (acc[n.type] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, unreadByType, markRead, markAllRead, markReadByTypes }}>
      {children}
    </NotificationContext.Provider>
  );
};