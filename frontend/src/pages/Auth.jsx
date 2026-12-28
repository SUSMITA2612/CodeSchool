import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function Auth({ mode }) {
  const { login, verify, signup, verifySignup } = useAuth();
  const [stage, setStage] = useState('form');
  const [form, setForm] = useState({ name: '', email: '', password: '', otp: '' });
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const nav = useNavigate(); const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      if (stage === 'reset') { await api.post('/auth/reset-password', { email: form.email, otp: form.otp, password: form.password }); setMessage('Password updated. You can now log in.'); setStage('form'); return; }
      if (mode === 'signup' && stage === 'form') { await signup(form); setMessage('Verification code sent. In local development, check the backend terminal if SMTP is not configured.'); setStage('verify'); }
      else if (mode === 'signup') { await verifySignup(form.email, form.otp); nav('/dashboard'); }
      else if (stage === 'form') { const result = await login(form.email, form.password); if (result.requires2FA) { setStage('verify'); setMessage('Administrator verification code sent to your email.'); } else nav('/dashboard'); }
      else { await verify(form.otp); nav('/admin'); }
    } catch (err) { setError(err.response?.data?.message || 'Something went wrong. Please try again.'); }
    finally { setBusy(false); }
  };
  const forgot = async () => {
    if (!form.email) { setError('Enter your email address first.'); return; }
    setError(''); try { await api.post('/auth/send-otp', { email: form.email }); setStage('reset'); setMessage('If the account exists, a password reset code has been sent.'); }
    catch (e) { setError(e.response?.data?.message || 'Could not send reset code.'); }
  };
  const title = stage === 'verify' ? 'Verify your email' : stage === 'reset' ? 'Reset your password' : mode === 'signup' ? 'Create your account' : 'Welcome back';
  return <main className="auth-wrap"><div className="auth-decoration"><div className="auth-orb"/><div className="eyebrow">YOUR LEARNING JOURNEY</div><h2>Build skills.<br/><em>Open doors.</em></h2><p>A little progress each day adds up to remarkable results.</p><div className="auth-quote">“The beautiful thing about learning is that nobody can take it away from you.”</div></div><div className="auth-card"><Link to="/" className="brand"><span className="brand-icon"><GraduationCap/></span>Code<span>School</span></Link><div className="auth-title"><h1>{title}</h1><p>{stage === 'verify' ? 'Enter the 6-digit code we sent you.' : stage === 'reset' ? 'Enter your code and choose a new password.' : mode === 'signup' ? 'Start learning with CodeSchool today.' : 'Sign in to continue your learning journey.'}</p></div>
    {error && <div className="notice error">{error}</div>}{message && <div className="notice">{message}</div>}
    <form onSubmit={submit}>
      {mode === 'signup' && stage === 'form' && <label>Full name<input name="name" value={form.name} onChange={change} required placeholder="Your name"/></label>}
      {(stage === 'form' || stage === 'reset') && <label>Email address<input name="email" type="email" value={form.email} onChange={change} required placeholder="you@example.com" disabled={stage === 'reset'}/></label>}
      {stage === 'form' && <label>Password<input name="password" type="password" value={form.password} onChange={change} required minLength={8} placeholder="At least 8 characters"/></label>}
      {(stage === 'verify' || stage === 'reset') && <label>Verification code<input name="otp" inputMode="numeric" maxLength={6} value={form.otp} onChange={change} required placeholder="6-digit code"/></label>}
      {stage === 'reset' && <label>New password<input name="password" type="password" value={form.password} onChange={change} required minLength={8} placeholder="At least 8 characters"/></label>}
      <button className="btn btn-primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : stage === 'verify' ? 'Verify and continue' : stage === 'reset' ? 'Update password' : mode === 'signup' ? 'Create account' : 'Log in'} <ArrowRight size={17}/></button>
    </form>
    {mode === 'login' && stage === 'form' && <button className="forgot" onClick={forgot}>Forgot password? Send reset code</button>}
    {stage === 'reset' && <button className="forgot" onClick={() => setStage('form')}>Back to login</button>}
    <div className="auth-switch">{mode === 'signup' ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New to CodeSchool? <Link to="/signup">Create an account</Link></>}</div>
  </div></main>;
}
