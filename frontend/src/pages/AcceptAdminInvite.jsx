import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
export default function AcceptAdminInvite() {
  const [form, setForm] = useState({ email: '', otp: '', password: '' }); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const submit = async e => { e.preventDefault(); setError(''); setMessage(''); try { const { data } = await api.post('/auth/accept-admin-invite', form); setMessage(data.message); } catch (e) { setError(e.response?.data?.message || 'Invitation could not be accepted.'); } };
  return <main className="auth-wrap"><div className="auth-card"><div className="eyebrow">ADMINISTRATOR ACCESS</div><h1>Accept invitation</h1><p>Enter the email code sent by the existing administrator and create your password.</p>{error && <div className="notice error">{error}</div>}{message && <div className="notice">{message} <Link to="/login">Log in</Link></div>}<form onSubmit={submit}><label>Email<input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/></label><label>Invitation code<input required maxLength={6} value={form.otp} onChange={e => setForm({ ...form, otp: e.target.value })}/></label><label>Password<input type="password" required minLength={8} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}/></label><button className="btn btn-primary">Accept invitation</button></form></div></main>;
}
