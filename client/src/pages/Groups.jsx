// Module 3: browse, search, create and join study groups
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Check, CalendarDays, BookOpen, FileText, Sparkles, Code, Users, Image, Clock } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Arrow, AvatarStack, Empty, Loading, formToObject } from '../components/ui';
import { cardTone, fmtWhen, plural } from '../utils';

const ICONS = [BookOpen, FileText, Sparkles, Code, Users, Image];
const iconFor = (id) => ICONS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % ICONS.length];

function GroupCard({ g, user, onJoin }) {
  const tone = cardTone(g._id);
  const Icon = iconFor(g._id);
  const full = g.memberCount >= g.maxMembers;
  const canOpen = g.myRole || user.role === 'admin';
  return (
    <div className={`tile bg-${tone}`} style={{ borderRadius: 40, padding: 26, gap: 14 }}>
      <div className="row between">
        <span className="icon-circle" style={{ background: 'rgba(255,255,255,.75)', width: 52, height: 52 }}><Icon size={22} color="#1C1C1E" /></span>
        {g.myRole ? <span className="pill lg" style={{ background: 'rgba(255,255,255,.75)', color: '#1C1C1E' }}>{g.myRole === 'creator' ? 'Creator' : 'Joined'} <Check size={16} /></span>
          : user.role === 'admin' ? null
          : g.requested ? <span className="pill lg" style={{ background: 'rgba(255,255,255,.75)', color: '#1C1C1E' }}><Clock size={14} /> Requested</span>
          : full ? <span className="pill lg" style={{ background: 'rgba(255,255,255,.75)', color: '#1C1C1E' }}>Full</span>
          : <button type="button" className="btn btn-md" style={{ background: '#1C1C1E', color: '#fff' }} onClick={() => onJoin(g)}>{g.joinPolicy === 'approval' ? 'Ask to join' : 'Join group'}</button>}
      </div>
      <div><h3 style={{ fontSize: 22, fontWeight: 600 }}>{g.name}</h3>
        <p className="mt-4">{[g.course || g.topic || 'Skill circle', g.meets].filter(Boolean).join(' · ')}</p></div>
      <div className="row between wrap gap-8">
        <div className="row gap-8"><AvatarStack users={g.memberPreview} total={g.memberCount} size={30} /><span className="small">{plural(g.memberCount, 'member')}</span></div>
        {g.nextSession && <span className="row gap-4 small"><CalendarDays size={16} />{fmtWhen(g.nextSession.at)}</span>}
      </div>
      {canOpen ? <Link to={`/groups/${g._id}`} className="row gap-8 small" style={{ color: '#1C1C1E', width: 'fit-content' }}>Open group <Arrow size={16} /></Link>
        : <span className="small" style={{ opacity: .8 }}>{g.joinPolicy === 'approval' ? 'The creator approves new members' : 'Anyone can join'} · by {g.creator?.name}</span>}
    </div>
  );
}

export default function Groups() {
  const { user } = useAuth();
  const { toast, error } = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [all, setAll] = useState(null);
  const [mine, setMine] = useState([]);
  const [q, setQ] = useState(params.get('q') || '');
  const [chip, setChip] = useState(params.get('mine') ? 'mine' : 'all');
  const [courses, setCourses] = useState([]);
  const formRef = useRef(null);

  const load = useCallback(async (text = q) => {
    try {
      const [a, m] = await Promise.all([api.get('/api/groups?' + new URLSearchParams(text ? { q: text } : {})), api.get('/api/groups?mine=1')]);
      setAll(a); setMine(m.filter((g) => !g.isSwap));
    } catch (e) { error(e); }
  }, [error]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); api.get('/api/users/lookups').then((l) => setCourses(l.courses)).catch(() => {}); }, [load]);
  useEffect(() => { if (params.get('create') === '1') setTimeout(() => { formRef.current?.scrollIntoView({ behavior: 'smooth' }); formRef.current?.querySelector('input')?.focus(); }, 200); }, [params]);

  const cats = useMemo(() => [...new Set((all || []).map((g) => g.course).filter(Boolean))].slice(0, 4), [all]);
  const shown = !all ? [] : chip === 'mine' ? all.filter((g) => g.myRole) : chip === 'all' ? all : all.filter((g) => g.course === chip);

  const join = async (g) => {
    try {
      const r = await api.post(`/api/groups/${g._id}/join`);
      if (r.requested) { toast('Request sent. The creator will approve it.'); load(); } else navigate(`/groups/${g._id}`);
    } catch (e) { error(e); }
  };
  const create = async (e) => {
    e.preventDefault();
    try { const r = await api.post('/api/groups', formToObject(e)); toast('Group created!'); navigate(`/groups/${r._id}`); } catch (err) { error(err); }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div><p className="eyebrow">Find your people</p><h1 className="display">Study groups</h1></div>
        <form className="field-icon" style={{ flex: '0 1 500px' }} onSubmit={(e) => { e.preventDefault(); setParams(q ? { q } : {}); load(q); }} role="search">
          <Search size={18} /><input className="field" style={{ background: 'var(--surface)', height: 56 }} placeholder="Search by course, topic or group name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search groups" />
        </form>
      </div>
      <div className="row wrap gap-8">
        <button type="button" className={`chip-btn ${chip === 'all' ? 'active' : ''}`} onClick={() => setChip('all')}>All</button>
        <button type="button" className={`chip-btn ${chip === 'mine' ? 'active' : ''}`} onClick={() => setChip('mine')}>My groups · {mine.length}</button>
        {cats.map((c) => <button key={c} type="button" className={`chip-btn ${chip === c ? 'active' : ''}`} onClick={() => setChip(c)}>{c}</button>)}
      </div>

      <div className="row-top wrap gap-20">
        <div style={{ flex: '2 1 600px' }}>
          {!all ? <Loading /> : shown.length === 0 ? <div className="card"><Empty icon={Search} text="No groups found. Try another search or start one." /></div> : (
            <div className="grid-2">{shown.map((g) => <GroupCard key={g._id} g={g} user={user} onJoin={join} />)}</div>
          )}
        </div>
        {user.role !== 'admin' && (
          <form ref={formRef} className="card" onSubmit={create} style={{ flex: '1 1 340px', position: 'sticky', top: 120, gap: 16 }} id="createGroup">
            <div><p className="eyebrow">Create</p><h2 className="h2">Start a new group</h2></div>
            <label><span className="label">Group name</span><input name="name" className="field" required maxLength={120} placeholder="Operating Systems revision" /></label>
            <label><span className="label">Course</span><input name="course" className="field" list="courseOptions" placeholder="CS-302 Operating Systems" maxLength={120} /></label>
            <datalist id="courseOptions">{courses.map((c) => <option key={c} value={c} />)}</datalist>
            <label><span className="label">Topic</span><input name="topic" className="field" placeholder="Scheduling and deadlocks" maxLength={120} /></label>
            <div className="grid-2" style={{ gap: 12 }}>
              <label><span className="label">Max members</span><input name="maxMembers" type="number" min={2} max={50} defaultValue={8} className="field" /></label>
              <label><span className="label">Meets</span><select name="meets" className="field" defaultValue="Weekly"><option>Weekly</option><option>Twice a week</option><option>Every day</option><option>Before exams</option></select></label>
            </div>
            <label><span className="label">Description</span><textarea name="description" className="field" rows={2} maxLength={1000} style={{ minHeight: 80 }} placeholder="What will you study together?" /></label>
            <div><span className="label">Who can join?</span>
              <div className="col gap-8">
                <label className="check"><input type="radio" name="joinPolicy" value="open" defaultChecked />Anyone can join</label>
                <label className="check"><input type="radio" name="joinPolicy" value="approval" />I approve requests</label>
              </div></div>
            <button className="btn btn-lg btn-block">Create group <Arrow /></button>
          </form>
        )}
      </div>
    </div>
  );
}
