// Module 1 pages: sign in, create account, forgot password, reset password
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mail, Lock, User, ShieldCheck, GraduationCap } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Arrow, Avatar, DotRing, Logo, formToObject } from '../components/ui';
import AvatarPicker from '../components/AvatarPicker';

function AuthLayout({ title, text, children }) {
  return (
    <div className="auth-wrap">
      <div className="auth-art bg-slate">
        <Link to="/" className="brand"><Logo /></Link>
        <div className="col gap-16"><h1 className="display-xl" style={{ fontSize: 56 }}>{title}</h1><p style={{ fontSize: 17, maxWidth: 420 }}>{text}</p></div>
        <div className="col gap-16" aria-hidden="true">
          <div className="row bg-surface" style={{ borderRadius: 999, padding: '12px 22px 12px 14px', width: 'fit-content', color: 'var(--ink)' }}>
            <Avatar user={{ _id: 'ar', name: 'Ali Raza', avatar: 'preset:coder' }} size={40} />
            <div><div className="tiny muted">Ali</div><div className="strong small">Learning to play chess</div></div>
            <span className="pill pill-beige">5 / 10</span>
          </div>
          <div className="row bg-orange" style={{ borderRadius: 40, padding: '16px 24px', width: 'fit-content' }}>
            <DotRing value={77} size={70} /><span className="strong small">Swap progress</span>
          </div>
        </div>
      </div>
      <div className="auth-form"><div>{children}</div></div>
    </div>
  );
}

const strength = (p) => [p.length >= 8, /\d/.test(p) && /[A-Za-z]/.test(p), /[A-Z]/.test(p) && /[a-z]/.test(p), /[^A-Za-z0-9]/.test(p) || p.length >= 12].filter(Boolean).length;
const strong = (p) => p.length >= 8 && /\d/.test(p) && /[A-Za-z]/.test(p);

function Field({ icon: Icon, label, ...props }) {
  return (
    <label className="col gap-8" style={{ gap: 0 }}>
      <span className="label">{label}</span>
      <span className="field-icon"><Icon size={18} aria-hidden="true" /><input className="field" {...props} /></span>
    </label>
  );
}

export function Login() {
  const { login } = useAuth();
  const [params] = useSearchParams();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const verified = params.get('verified');
  const submit = async (e) => {
    e.preventDefault();
    const d = formToObject(e);
    if (!d.email || !d.password) return setErr('Enter your email and password.');
    setBusy(true);
    try { await login(d.email, d.password); } catch (e2) { setErr(e2.message); setBusy(false); }
  };
  return (
    <AuthLayout title={<>Welcome<br />back.</>} text="Your circle missed you. Pick up your swaps, groups and sessions where you left them.">
      <p className="eyebrow">Hello again</p>
      <h2 className="display" style={{ fontSize: 38 }}>Sign in</h2>
      {verified === '1' && <div className="alert alert-ok">Email verified! You can sign in now.</div>}
      {verified === '0' && <div className="alert alert-error">That verification link is invalid or already used.</div>}
      {err && <div className="alert alert-error" role="alert">{err}</div>}
      <form onSubmit={submit} noValidate className="col gap-16">
        <Field icon={Mail} label="Email" type="email" name="email" autoComplete="email" placeholder="you@st.ist.edu.pk" />
        <Field icon={Lock} label="Password" type="password" name="password" autoComplete="current-password" placeholder="Your password" />
        <div className="row between"><span /><Link to="/forgot" className="strong">Forgot password?</Link></div>
        <button className="btn btn-lg btn-block" type="submit" disabled={busy}>{busy ? 'Signing in...' : <>Sign in <Arrow /></>}</button>
      </form>
      <div className="alert alert-info"><Lock size={16} style={{ flex: 'none', marginTop: 2 }} />Passwords are hashed with bcrypt, never stored as plain text. Too many wrong tries pauses sign in for a few minutes.</div>
      <p className="center muted">New here? <Link to="/register" className="strong">Create an account</Link></p>
    </AuthLayout>
  );
}

export function Register() {
  const { refresh } = useAuth();
  const [errors, setErrors] = useState([]);
  const [pw, setPw] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('preset:sunny');
  const [photo, setPhoto] = useState(null);
  const [uni, setUni] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/api/auth/config').then((c) => setUni(c.uniDomain || '')).catch(() => {}); }, []);
  const isUni = uni && (email.toLowerCase().endsWith('@' + uni) || email.toLowerCase().endsWith('.' + uni));
  const score = strength(pw);

  const submit = async (e) => {
    e.preventDefault();
    const d = formToObject(e);
    const list = [];
    if (!d.name.trim()) list.push('Name is required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) list.push('Enter a valid email.');
    if (!strong(d.password)) list.push('Password needs 8+ characters with letters and numbers.');
    if (d.password !== d.confirm) list.push('Passwords do not match.');
    setErrors(list);
    if (list.length) return;
    setBusy(true);
    try {
      const r = await api.post('/api/auth/register', { ...d, avatar: avatar.startsWith('preset:') ? avatar.slice(7) : '' });
      if (photo) await api.put('/api/users/me/avatar', { photo }).catch(() => {});
      sessionStorage.setItem('sc-welcome', r.message);
      await refresh(); // the sign-up page then opens "Edit profile" by itself
    } catch (e2) { setErrors([e2.message]); setBusy(false); }
  };
  return (
    <AuthLayout title={<>Join your<br />circle.</>} text="Teach what you know, learn what you love. Students only: verify with your university email.">
      <p className="eyebrow">Hello, new friend</p>
      <h2 className="display" style={{ fontSize: 38 }}>Create your account</h2>
      {errors.length > 0 && <div className="alert alert-error" role="alert"><div>{errors.map((x) => <div key={x}>{x}</div>)}</div></div>}
      <form onSubmit={submit} noValidate className="col gap-16">
        <div>
          <span className="label">Your avatar</span>
          <AvatarPicker user={{ _id: 'new', name: 'You' }} value={photo ? 'photo:new' : avatar} previewSrc={photo}
            onPreset={(k) => { setPhoto(null); setAvatar(k ? `preset:${k}` : ''); }} onPhoto={(p) => setPhoto(p)} />
        </div>
        <Field icon={User} label="Full name" name="name" maxLength={100} autoComplete="name" placeholder="Maryam Khalid" />
        <Field icon={Mail} label="University email" type="email" name="email" autoComplete="email" placeholder="you@st.ist.edu.pk" value={email} onChange={(e) => setEmail(e.target.value)} />
        <div className="grid-2" style={{ gap: 12 }}>
          <Field icon={GraduationCap} label="Program" name="department" placeholder="BS Computer Science" />
          <label><span className="label">Semester</span>
            <select name="semester" className="field" defaultValue=""><option value="">Choose</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
        <div>
          <Field icon={Lock} label="Password" type="password" name="password" autoComplete="new-password" placeholder="8+ characters, letters and numbers" value={pw} onChange={(e) => setPw(e.target.value)} />
          {pw && <div className="row gap-8 mt-8" aria-label="Password strength">
            {[1, 2, 3, 4].map((i) => <span key={i} style={{ flex: 1, height: 5, borderRadius: 9, background: i <= score ? (score >= 3 ? 'var(--green)' : 'var(--orange)') : 'var(--field)' }} />)}
            <span className={`small ${score >= 3 ? 'ink-green' : 'ink-orange'}`}>{['Too short', 'Weak', 'Okay', 'Strong', 'Very strong'][score]}</span>
          </div>}
        </div>
        <Field icon={Lock} label="Confirm password" type="password" name="confirm" autoComplete="new-password" placeholder="Type it again" />
        {email.includes('@') && (isUni
          ? <div className="alert alert-ok"><ShieldCheck size={16} style={{ flex: 'none', marginTop: 2 }} /><span><b>University email found.</b> We'll email you a link to verify.</span></div>
          : <div className="alert alert-info"><ShieldCheck size={16} style={{ flex: 'none', marginTop: 2 }} /><span>Not a university email? That's fine: an admin will approve your profile instead.</span></div>)}
        <button className="btn btn-lg btn-block" type="submit" disabled={busy}>{busy ? 'Creating...' : <>Create account <Arrow /></>}</button>
      </form>
      <p className="center muted">Already a member? <Link to="/login" className="strong">Sign in</Link></p>
    </AuthLayout>
  );
}

export function Forgot() {
  const [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    try { setMsg({ ok: true, text: (await api.post('/api/auth/forgot', formToObject(e))).message }); } catch (e2) { setMsg({ ok: false, text: e2.message }); }
  };
  return (
    <AuthLayout title={<>Happens to<br />everyone.</>} text="Enter the email you signed up with and we'll send you a link to set a new password.">
      <p className="eyebrow">Forgot password</p>
      <h2 className="display" style={{ fontSize: 38 }}>Reset your password</h2>
      {msg && <div className={`alert ${msg.ok ? 'alert-ok' : 'alert-error'}`}>{msg.text}</div>}
      <form onSubmit={submit} className="col gap-16">
        <Field icon={Mail} label="Email" type="email" name="email" required placeholder="you@st.ist.edu.pk" />
        <button className="btn btn-lg btn-block">Send reset link <Arrow /></button>
      </form>
      <div className="alert alert-info">The link works for 1 hour. If you don't see the email, check your spam folder.</div>
      <p className="center muted"><Link to="/login" className="strong">Back to sign in</Link></p>
    </AuthLayout>
  );
}

export function Reset() {
  const [params] = useSearchParams();
  const [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    const d = formToObject(e);
    if (d.password !== d.confirm) return setMsg({ ok: false, text: 'Passwords do not match.' });
    try { setMsg({ ok: true, text: (await api.post('/api/auth/reset', { token: params.get('token'), password: d.password })).message }); }
    catch (e2) { setMsg({ ok: false, text: e2.message }); }
  };
  return (
    <AuthLayout title={<>Fresh<br />start.</>} text="Choose a new password with at least 8 characters, letters and numbers.">
      <p className="eyebrow">Almost done</p>
      <h2 className="display" style={{ fontSize: 38 }}>Set a new password</h2>
      {msg && <div className={`alert ${msg.ok ? 'alert-ok' : 'alert-error'}`}><span>{msg.text} {msg.ok && <Link to="/login" className="strong">Sign in</Link>}</span></div>}
      {!msg?.ok && (
        <form onSubmit={submit} className="col gap-16">
          <Field icon={Lock} label="New password" type="password" name="password" required minLength={8} />
          <Field icon={Lock} label="Confirm password" type="password" name="confirm" required />
          <button className="btn btn-lg btn-block">Change password <Arrow /></button>
        </form>
      )}
    </AuthLayout>
  );
}
