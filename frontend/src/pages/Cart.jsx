import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { useState } from 'react';
export default function Cart() {
  const { items, remove, clear } = useCart(); const { user } = useAuth(); const nav = useNavigate();
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const total = items.reduce((sum, course) => sum + Number(course.price || 0), 0);
  const checkout = async () => {
    if (!user) { nav('/login'); return; }
    setBusy(true); setError('');
    try { await api.post('/checkout', { email: user.email, courseIds: items.map(course => course._id) }); clear(); nav('/dashboard'); }
    catch (e) {
      setError(e.response?.data?.message || 'Checkout failed.');
      // Refresh owned courses and remove any item already purchased in another session.
      try { const { data } = await api.get('/courses/me/enrolled'); const owned = new Set(data.map(x => String(x.courseId?._id || x.courseId))); items.forEach(x => { if (owned.has(String(x._id))) remove(x._id); }); } catch {}
    } finally { setBusy(false); }
  };
  return <main className="page-shell"><div className="page-heading"><div className="eyebrow">YOUR LEARNING CART</div><h1>Ready to <em>learn?</em></h1><p>Review your selected courses before enrollment.</p></div>
    {error && <div className="notice error">{error}</div>}
    {!items.length ? <div className="empty-state"><ShoppingBag size={30}/><h3>Your cart is empty</h3><p>Explore the catalogue and add a course to get started.</p><Link className="btn btn-primary" to="/courses">Browse courses</Link></div> : <div className="cart-layout"><div className="cart-items">{items.map(course => <article className="cart-item" key={course._id}><img src={course.image} alt=""/><div><h3>{course.title}</h3><p>{course.schedule || 'Flexible schedule'}</p><b>₹{Number(course.price).toLocaleString('en-IN')}</b></div><button className="icon-button danger" onClick={() => remove(course._id)} aria-label="Remove course"><Trash2 size={17}/></button></article>)}</div><aside className="enroll-card cart-summary"><div className="enroll-content"><h2>Order summary</h2><p>{items.length} course(s)</p><h2>₹{total.toLocaleString('en-IN')}</h2><button className="btn btn-primary" onClick={checkout} disabled={busy}>{busy ? 'Processing…' : user ? 'Enroll now' : 'Log in to continue'} <ArrowRight size={17}/></button><small>Already-owned courses are filtered from your cart after login.</small></div></aside></div>}
  </main>;
}
