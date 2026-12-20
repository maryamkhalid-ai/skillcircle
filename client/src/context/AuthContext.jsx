import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../api';
import { useToast } from './ToastContext';

const AuthCtx = createContext(null);

// Holds the logged-in user, the unread notification count, the theme and the Socket.IO connection
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [theme, setThemeState] = useState(document.documentElement.getAttribute('data-theme') || 'light');
  const { toast } = useToast();

  const setTheme = (t) => {
    localStorage.setItem('sc-theme', t);
    document.documentElement.setAttribute('data-theme', t);
    setThemeState(t);
  };
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  const refresh = useCallback(async () => {
    const r = await api.get('/api/auth/me');
    setUser(r.user);
    setUnread(r.unread || 0);
    return r.user;
  }, []);

  useEffect(() => { refresh().catch(() => {}).finally(() => setLoading(false)); }, [refresh]);

  // One socket while someone is logged in: live notifications, chat, typing and online status
  useEffect(() => {
    if (!user) return undefined;
    const s = io({ withCredentials: true, transports: ['websocket'] });
    s.on('notification', (n) => { setUnread((c) => c + 1); toast(n.message); window.dispatchEvent(new CustomEvent('sc:notification', { detail: n })); });
    setSocket(s);
    return () => { s.disconnect(); setSocket(null); };
  }, [user?._id, toast]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = async (email, password) => {
    const r = await api.post('/api/auth/login', { email, password });
    await refresh();
    return r.user;
  };
  const logout = async () => { await api.post('/api/auth/logout'); setUser(null); setUnread(0); };

  return (
    <AuthCtx.Provider value={{ user, setUser, unread, setUnread, loading, refresh, login, logout, socket, theme, toggleTheme }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
