import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import api from '../api';
const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem('cs_cart') || '[]'); } catch { return []; } });
  useEffect(() => { localStorage.setItem('cs_cart', JSON.stringify(items)); }, [items]);
  // Keep a guest cart between sessions, then filter out already-owned courses after login.
  useEffect(() => {
    if (!user) return;
    api.get('/courses/me/enrolled').then(({ data }) => {
      const owned = new Set(data.map(item => String(item.courseId?._id || item.courseId)));
      setItems(current => current.filter(course => !owned.has(String(course._id))));
    }).catch(() => {});
  }, [user?.id]);
  const value = useMemo(() => ({
    items,
    add(course) { setItems(current => current.some(item => String(item._id) === String(course._id)) ? current : [...current, course]); },
    remove(id) { setItems(current => current.filter(item => String(item._id) !== String(id))); },
    clear() { setItems([]); }
  }), [items]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
