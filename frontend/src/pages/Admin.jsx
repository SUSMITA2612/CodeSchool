import { useEffect, useState } from 'react';
import api from '../api';
import { Users, BookOpen, IndianRupee, ShoppingBag, Plus, Trash2, RefreshCw, Pencil, ShieldCheck, UserPlus } from 'lucide-react';

const emptyForm = { title: '', price: '', description: '', image: '', badge: '', schedule: '', features: '', isHidden: false };

export default function Admin() {
  const [stats, setStats] = useState({});
  const [courses, setCourses] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [invite, setInvite] = useState({ name: '', email: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setError('');
    try {
      const [s, c, u, o] = await Promise.all([
        api.get('/admin/stats'), api.get('/admin/courses'),
        api.get('/admin/users?page=1&limit=50'), api.get('/admin/orders')
      ]);
      setStats(s.data); setCourses(c.data); setUsers(u.data.users); setOrders(o.data);
    } catch (e) { setError(e.response?.data?.message || 'Unable to load admin data.'); }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setShowForm(true); };
  const openEdit = course => {
    setEditingId(course._id);
    setForm({ title: course.title || '', price: course.price || '', description: course.description || '', image: course.image || '', badge: course.badge || '', schedule: course.schedule || '', features: (course.features || []).join('\n'), isHidden: !!course.isHidden });
    setShowForm(true);
  };
  const saveCourse = async e => {
    e.preventDefault(); setBusy(true); setError('');
    const payload = { ...form, price: String(form.price), features: form.features.split('\n').map(x => x.trim()).filter(Boolean) };
    try {
      if (editingId) await api.put(`/admin/courses/${editingId}`, payload);
      else await api.post('/admin/courses', payload);
      setShowForm(false); setEditingId(null); setForm(emptyForm); setNotice(editingId ? 'Course updated.' : 'Course published.'); await load();
    } catch (e) { setError(e.response?.data?.message || 'Could not save course.'); }
    finally { setBusy(false); }
  };
  const deleteCourse = async id => {
    if (!window.confirm('Delete this course and remove its enrollment references?')) return;
    try { await api.delete(`/admin/courses/${id}`); setNotice('Course deleted.'); await load(); }
    catch (e) { setError(e.response?.data?.message || 'Delete failed.'); }
  };

  const inviteAdmin = async e => {
    e.preventDefault();
    try { const { data } = await api.post('/admin/invitations', invite); setNotice(data.message); setInvite({ name: '', email: '' }); }
    catch (e) { setError(e.response?.data?.message || 'Could not send administrator invitation.'); }
  };
  const revokeSessions = async user => {
    if (!window.confirm(`Revoke all active sessions for ${user.email}?`)) return;
    try { const { data } = await api.post(`/admin/users/${user._id}/revoke-sessions`); setNotice(`${data.revoked} session(s) revoked.`); }
    catch (e) { setError(e.response?.data?.message || 'Could not revoke sessions.'); }
  };

  return <main className="page-shell">
    <div className="dashboard-heading"><div><div className="eyebrow">CONTROL CENTER</div><h1>Admin <em>overview.</em></h1><p>Manage courses, students, orders and administrator access.</p></div><button className="btn btn-ghost" onClick={load}><RefreshCw size={16}/> Refresh</button></div>
    {error && <div className="notice error">{error}</div>}{notice && <div className="notice">{notice}</div>}
    <div className="dashboard-stats">
      <div><Users/><span>Total users</span><b>{stats.users ?? '—'}</b></div><div><BookOpen/><span>Published courses</span><b>{stats.courses ?? '—'}</b></div><div><ShoppingBag/><span>Successful orders</span><b>{stats.orders ?? '—'}</b></div><div><IndianRupee/><span>Recorded revenue</span><b>₹{Number(stats.revenue || 0).toLocaleString('en-IN')}</b></div>
    </div>
    <section className="admin-section"><div className="section-heading"><div><h2>Course management</h2><p>Create, edit, hide or remove courses.</p></div><button className="btn btn-primary" onClick={openCreate}><Plus size={17}/> Add course</button></div>
      {showForm && <form className="admin-form" onSubmit={saveCourse}><label>Course title<input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}/></label><label>Price (INR)<input required type="number" min="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })}/></label><label>Image URL<input required value={form.image} onChange={e => setForm({ ...form, image: e.target.value })}/></label><label>Badge<input value={form.badge} onChange={e => setForm({ ...form, badge: e.target.value })}/></label><label>Schedule<input value={form.schedule} onChange={e => setForm({ ...form, schedule: e.target.value })}/></label><label className="wide">Description<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}/></label><label className="wide">Features (one per line)<textarea value={form.features} onChange={e => setForm({ ...form, features: e.target.value })}/></label><label><input type="checkbox" checked={form.isHidden} onChange={e => setForm({ ...form, isHidden: e.target.checked })}/> Hidden from public catalogue</label><div className="wide"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save changes' : 'Publish course'}</button> <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button></div></form>}
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Course</th><th>Price</th><th>Visibility</th><th>Actions</th></tr></thead><tbody>{courses.map(c => <tr key={c._id}><td><b>{c.title}</b><small>{c.slug}</small></td><td>₹{Number(c.price).toLocaleString('en-IN')}</td><td>{c.isHidden ? 'Hidden' : 'Published'}</td><td><button className="icon-button" title="Edit course" onClick={() => openEdit(c)}><Pencil size={16}/></button> <button className="icon-button danger" title="Delete course" onClick={() => deleteCourse(c._id)}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div>
    </section>
    <section className="admin-section"><div className="section-heading"><div><h2>Student management</h2><p>Review lesson-driven student progress and revoke administrator sessions.</p></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Enrollments</th><th>Actions</th></tr></thead><tbody>{users.map(u => <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.isAdmin ? 'Admin' : 'Student'}</td><td>{u.purchasedCourses?.length || 0}{u.purchasedCourses?.map(en => <div key={en._id}><small>{en.courseId?.title || 'Course'} · {en.progress}% · {(en.completedLessonIds || []).length} lessons completed</small></div>)}</td><td>{u.isAdmin && u._id !== JSON.parse(localStorage.getItem('cs_user') || '{}').id && <button className="btn btn-ghost" onClick={() => revokeSessions(u)}><ShieldCheck size={15}/> Revoke sessions</button>}</td></tr>)}</tbody></table></div></section>
    <section className="admin-section"><div className="section-heading"><div><h2>Administrator invitations</h2><p>Invite another administrator. They must verify their email and set a password.</p></div></div><form className="admin-form" onSubmit={inviteAdmin}><label>Name<input value={invite.name} onChange={e => setInvite({ ...invite, name: e.target.value })}/></label><label>Email<input required type="email" value={invite.email} onChange={e => setInvite({ ...invite, email: e.target.value })}/></label><button className="btn btn-primary"><UserPlus size={16}/> Send invitation</button></form></section>
    <section className="admin-section"><div className="section-heading"><div><h2>Financial order ledger</h2><p>Recent successful, pending and failed order records.</p></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Student</th><th>Courses</th><th>Amount</th><th>Status</th></tr></thead><tbody>{orders.map(o => <tr key={o._id}><td><small>{String(o._id).slice(-8)}</small></td><td>{o.userId?.name || o.userId?.email || 'User'}</td><td>{o.courseIds?.map(c => c.title).join(', ')}</td><td>₹{Number(o.totalAmount).toLocaleString('en-IN')}</td><td>{o.status}</td></tr>)}</tbody></table>{!orders.length && <p className="table-empty">No orders recorded yet.</p>}</div></section>
  </main>;
}
