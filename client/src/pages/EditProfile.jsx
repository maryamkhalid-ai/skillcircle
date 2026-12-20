// Module 2: edit my profile, avatar, skills, courses and free time
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trash2, X, Camera } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Arrow, Avatar, CloseButton, Loading, Modal, formToObject } from '../components/ui';
import AvatarPicker from '../components/AvatarPicker';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BLOCKS = [['09:00', '12:00', '9 AM'], ['12:00', '15:00', '12 PM'], ['15:00', '18:00', '3 PM'], ['18:00', '21:00', '6 PM']];
const LEVELS = ['beginner', 'intermediate', 'expert'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function SkillList({ type, skills, lookups, run }) {
  const [name, setName] = useState('');
  const teach = type === 'offer';
  const add = (e) => { e.preventDefault(); if (!name.trim()) return; run(() => api.post('/api/users/me/skills', { name, type, level: teach ? 'intermediate' : 'beginner' })).then(() => setName('')); };
  return (
    <div className="card">
      <p className={`small strong ${teach ? 'ink-green' : 'ink-orange'}`}>{skills.length} skill{skills.length === 1 ? '' : 's'}</p>
      <h2 className="h2">{teach ? 'I can teach' : 'I want to learn'}</h2>
      {skills.map((s) => (
        <div key={s._id} className="skill-row">
          <span className="dot" style={{ background: teach ? 'var(--green)' : 'var(--orange)' }} />
          <div className="grow"><p style={{ fontSize: 16, fontWeight: 500 }}>{s.name}</p>
            <select aria-label={`Level for ${s.name}`} value={s.level} onChange={(e) => run(() => api.put(`/api/users/me/skills/${s._id}`, { level: e.target.value }))}>
              {LEVELS.map((l) => <option key={l} value={l}>{cap(l)}</option>)}</select></div>
          <button type="button" className="icon-btn sm bg-surface" style={{ color: 'var(--danger)' }} aria-label={`Remove ${s.name}`} onClick={() => run(() => api.del(`/api/users/me/skills/${s._id}`))}><Trash2 size={18} /></button>
        </div>
      ))}
      <form className="row" onSubmit={add} id={teach ? 'teachForm' : 'learnForm'}>
        <input className={`field field-dashed ${teach ? 'green' : 'orange'}`} placeholder={teach ? 'Add a skill you can teach' : 'Add a skill you want'} list="skillOptions" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        <button className={`icon-btn ${teach ? 'bg-green' : 'bg-orange'}`} style={{ width: 52, height: 52 }} aria-label="Add skill"><Plus size={22} /></button>
      </form>
      <datalist id="skillOptions">{lookups.skills.map((s) => <option key={s} value={s} />)}</datalist>
    </div>
  );
}

export default function EditProfile() {
  const { setUser } = useAuth();
  const { toast, error } = useToast();
  const navigate = useNavigate();
  const [p, setP] = useState(null);
  const [lookups, setLookups] = useState({ skills: [], courses: [] });
  const [course, setCourse] = useState('');
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [welcome] = useState(() => { const w = sessionStorage.getItem('sc-welcome'); sessionStorage.removeItem('sc-welcome'); return w; });

  const load = useCallback(() => api.get('/api/users/me').then(setP).catch(error), [error]);
  useEffect(() => { load(); api.get('/api/users/lookups').then(setLookups).catch(() => {}); }, [load]);
  const run = async (fn) => { try { await fn(); await load(); } catch (e) { error(e); } };

  if (!p) return <Loading />;
  const save = async (e) => {
    e.preventDefault();
    const d = formToObject(e);
    try { await api.put('/api/users/me', d); setUser((u) => ({ ...u, name: d.name })); toast('Profile saved.'); navigate('/profile'); } catch (err) { error(err); }
  };
  const setAvatar = async (body) => {
    setBusy(true);
    try { const r = await api.put('/api/users/me/avatar', body); setUser((u) => ({ ...u, avatar: r.avatar })); setP((x) => ({ ...x, avatar: r.avatar })); toast('Profile picture updated.'); }
    catch (err) { error(err); } finally { setBusy(false); }
  };
  const isOn = (day, [s, e]) => p.availability.some((a) => a.day === day && a.start < e && a.end > s);
  const inGrid = (a) => BLOCKS.some(([s, e]) => a.start < e && a.end > s);
  const otherSlots = p.availability.filter((a) => !inGrid(a));

  return (
    <div className="page">
      {welcome && <div className="alert alert-ok">{welcome} Now pick an avatar and add your courses, skills and free time so we can find your matches.</div>}
      <div className="page-head">
        <div><p className="eyebrow">Profile</p><h1 className="display">Edit your profile</h1></div>
        <div className="row"><Link to="/profile" className="btn btn-outline">Cancel</Link><button form="aboutForm" className="btn">Save changes <Arrow /></button></div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', alignItems: 'start' }}>
        <form className="card" id="aboutForm" onSubmit={save} key={p.updatedAt} style={{ gap: 16 }}>
          <h2 className="h2">About you</h2>
          <div className="row gap-16">
            <Avatar user={p} size={76} />
            <button type="button" className="btn btn-soft btn-sm" onClick={() => setPicker(true)} id="changePhoto"><Camera size={16} />Change photo or avatar</button>
          </div>
          <label><span className="label">Full name</span><input name="name" className="field" defaultValue={p.name} required maxLength={100} /></label>
          <label><span className="label">Program</span><input name="department" className="field" defaultValue={p.department || ''} placeholder="BS Computer Science" maxLength={100} /></label>
          <label><span className="label">Semester</span>
            <select name="semester" className="field" defaultValue={p.semester || ''}><option value="">Choose</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label><span className="label">Short bio</span><textarea name="bio" className="field" rows={4} maxLength={500} defaultValue={p.bio || ''} placeholder="What do you study, what do you love?" /></label>
          <p className="small muted">Skills, courses and free time save as soon as you change them.</p>
        </form>

        <SkillList type="offer" skills={p.skills.filter((s) => s.type === 'offer')} lookups={lookups} run={run} />
        <SkillList type="want" skills={p.skills.filter((s) => s.type === 'want')} lookups={lookups} run={run} />

        <div className="card">
          <p className="small muted">Used for study matches</p><h2 className="h2">Courses this semester</h2>
          <div className="row wrap gap-8">
            {p.courses.map((c) => <span key={c} className="pill lg bg-slate-soft ink-slate">{c}<button type="button" aria-label={`Remove ${c}`} onClick={() => run(() => api.del(`/api/users/me/courses?name=${encodeURIComponent(c)}`))}><X size={16} /></button></span>)}
            {p.courses.length === 0 && <span className="muted">No courses yet</span>}
          </div>
          <form className="row" id="courseForm" onSubmit={(e) => { e.preventDefault(); if (course.trim()) run(() => api.post('/api/users/me/courses', { name: course })).then(() => setCourse('')); }}>
            <input className="field field-dashed" placeholder="Add a course" list="courseOptions" value={course} onChange={(e) => setCourse(e.target.value)} maxLength={120} />
            <button className="icon-btn bg-slate" style={{ width: 52, height: 52 }} aria-label="Add course"><Plus size={22} /></button>
          </form>
          <datalist id="courseOptions">{lookups.courses.map((s) => <option key={s} value={s} />)}</datalist>
        </div>

        <div className="card">
          <p className="small strong ink-lilac">Free time</p><h2 className="h2">When are you free?</h2>
          <div className="time-grid" id="timeGrid">
            <span />{DAYS.map((d) => <span key={d} className="h">{d}</span>)}
            {BLOCKS.map((b) => (
              <div key={b[0]} style={{ display: 'contents' }}>
                <span className="t">{b[2]}</span>
                {DAYS.map((d) => {
                  const on = isOn(d, b);
                  return <button key={d} type="button" className={on ? 'on' : ''} aria-pressed={on} aria-label={`${d} ${b[2]} to ${b[1]}`}
                    onClick={() => run(() => api.post('/api/users/me/availability/toggle', { day: d, start: b[0], end: b[1] }))} />;
                })}
              </div>
            ))}
          </div>
          <p className="small muted">Tap a slot to switch it. Matching uses these times (each slot is 3 hours).</p>
          {otherSlots.length > 0 && <div className="row wrap gap-8">{otherSlots.map((a) => (
            <span key={a._id} className="pill">{a.day} {a.start}–{a.end}<button type="button" aria-label="Remove" onClick={() => run(() => api.del(`/api/users/me/availability/${a._id}`))}><X size={14} /></button></span>))}</div>}
        </div>
      </div>

      <Modal show={picker} onClose={() => setPicker(false)} size="lg" label="Profile picture">
        <div className="row-top between"><div><p className="eyebrow">Profile picture</p><h2 className="h2" style={{ fontSize: 26 }}>Choose your look</h2></div><CloseButton onClick={() => setPicker(false)} /></div>
        <AvatarPicker user={p} value={p.avatar} busy={busy} onPreset={(k) => setAvatar({ preset: k })} onPhoto={(photo) => setAvatar({ photo })} />
        <p className="small muted">Your picture is saved in the SkillCircle database and shown on your profile, in chats, matches and the leaderboard.</p>
        <button type="button" className="btn btn-block" onClick={() => setPicker(false)}>Done</button>
      </Modal>
    </div>
  );
}
