// Module 4: Smart Matching results
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Clock, User, X, Sparkles } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { Arrow, Avatar, CloseButton, DotRing, Empty, Loading, Modal, PageHead } from '../components/ui';
import { SwapRequestModal } from '../components/Modals';
import { CARD_TONES, firstName } from '../utils';

function InviteModal({ person, onClose }) {
  const { toast, error } = useToast();
  const [groups, setGroups] = useState(null);
  useEffect(() => { api.get('/api/groups?mine=1').then((g) => setGroups(g.filter((x) => !x.isSwap))).catch(error); }, [error]);
  const invite = async (g) => { try { await api.post(`/api/groups/${g._id}/invite`, { userId: person._id }); toast(`Invite sent to ${firstName(person.name)}.`); onClose(); } catch (e) { error(e); } };
  return (
    <Modal show onClose={onClose} label="Invite to study">
      <div className="row-top between"><div className="row gap-16"><Avatar user={person} size={56} /><div><p className="eyebrow">Invite to study</p><h2 className="h2">Pick a group for {firstName(person.name)}</h2></div></div><CloseButton onClick={onClose} /></div>
      {!groups ? <Loading /> : groups.length === 0 ? <p className="muted">You are not in a study group yet. <Link to="/groups?create=1">Create one</Link> first.</p>
        : groups.map((g) => (
          <button key={g._id} type="button" className="skill-row" style={{ border: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => invite(g)}>
            <div className="grow"><p className="strong">{g.name}</p><p className="small muted">{g.course || g.topic || 'Study group'} · {g.memberCount}/{g.maxMembers} members</p></div>
            <span className="btn btn-sm">Invite</span>
          </button>
        ))}
    </Modal>
  );
}

function MatchCard({ m, tone, onSwap, onInvite }) {
  const swap = m.kind === 'swap';
  const lines = swap
    ? [...(m.theyTeach?.length ? [[`Teaches `, m.theyTeach.join(', '), ', which you want']] : []), ...(m.iTeach?.length ? [['Wants ', m.iTeach.join(', '), ', which you teach']] : [])]
    : [['Same course: ', m.shared.join(', '), '']];
  return (
    <div className="card" style={{ padding: 12, gap: 16 }}>
      <div className={`tile bg-${tone} row`} style={{ borderRadius: 32, padding: '22px 22px', flexDirection: 'row' }}>
        <span style={{ background: '#fff', borderRadius: '50%', padding: 3, display: 'flex' }}><Avatar user={m} size={56} /></span>
        <div className="grow"><Link to={`/profile/${m._id}`} className="plain-link" style={{ fontSize: 20, fontWeight: 600 }}>{m.name}</Link>
          <p className="small">{[m.department, m.semester && `${m.semester}th`, m.avgRating && `★ ${m.avgRating}`].filter(Boolean).join(' · ')}</p></div>
        <DotRing value={m.score} size={84} dots={20} fontSize={20} />
      </div>
      <div className="col" style={{ padding: '0 14px 14px', gap: 14 }}>
        <span className={`pill ${swap ? 'bg-pink-soft ink-pink' : ''}`} style={{ alignSelf: 'flex-start' }}>{swap ? 'Skill swap' : 'Study partner'}</span>
        <ul className="check-list">
          {lines.map(([a, b, c]) => <li key={a + b}><Check size={18} className="ink-green" /><span>{a}<b>{b}</b>{c}</span></li>)}
          {m.freeDays?.length > 0
            ? <li><Check size={18} className="ink-green" /><span>Both free {m.freeDays.join(', ')}</span></li>
            : <li><Clock size={18} className="muted" /><span className="muted">No shared free time yet</span></li>}
          {!m.isVerified && <li><X size={18} className="ink-orange" /><span className="muted">Not verified yet</span></li>}
        </ul>
        <div className="row">
          {swap ? <button type="button" className="btn btn-orange grow" onClick={() => onSwap(m)}>Send swap request <Arrow /></button>
            : <button type="button" className="btn grow" onClick={() => onInvite(m)}>Invite to study <Arrow /></button>}
          <Link to={`/profile/${m._id}`} className="icon-btn" aria-label={`View ${m.name}'s profile`} style={{ width: 52, height: 52 }}><User size={20} /></Link>
        </div>
      </div>
    </div>
  );
}

export default function Matches() {
  const { error } = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'all';
  const [data, setData] = useState(null);
  const [me, setMe] = useState(null);
  const [filters, setFilters] = useState({ course: '', rating: false, verified: false });
  const [swapWith, setSwapWith] = useState(null);
  const [inviteWho, setInviteWho] = useState(null);
  useEffect(() => { Promise.all([api.get('/api/matches'), api.get('/api/users/me')]).then(([d, m]) => { setData(d); setMe(m); }).catch(error); }, [error]);

  const list = useMemo(() => {
    if (!data) return [];
    let l = tab === 'study' ? data.study : tab === 'swap' ? data.swap : [...data.swap, ...data.study].sort((a, b) => b.score - a.score);
    if (filters.course) l = l.filter((m) => (m.shared || []).includes(filters.course));
    if (filters.rating) l = l.filter((m) => (m.avgRating || 0) >= 4);
    if (filters.verified) l = l.filter((m) => m.isVerified);
    return l;
  }, [data, tab, filters]);
  if (!data) return <Loading />;
  const total = data.swap.length + data.study.length;

  return (
    <div className="page">
      <PageHead eyebrow="Smart matching" title="Your matches" sub="Ranked by courses, topics, free time and skills. Each card says why.">
        <div className="seg">
          {[['all', `All · ${total}`], ['study', 'Study partners'], ['swap', 'Skill swaps']].map(([k, l]) => (
            <button key={k} type="button" className={tab === k ? 'active' : ''} onClick={() => setParams(k === 'all' ? {} : { tab: k })}>{l}</button>
          ))}
        </div>
      </PageHead>
      <div className="row wrap gap-8">
        <span className="small muted">Filter:</span>
        {(me?.courses || []).map((c) => (
          <button key={c} type="button" className={`chip-btn ${filters.course === c ? 'active' : ''}`} onClick={() => setFilters({ ...filters, course: filters.course === c ? '' : c })}>
            {c}{filters.course === c && <X size={14} />}</button>
        ))}
        <button type="button" className={`chip-btn ${filters.rating ? 'active' : ''}`} onClick={() => setFilters({ ...filters, rating: !filters.rating })}>Rating 4+{filters.rating && <X size={14} />}</button>
        <button type="button" className={`chip-btn ${filters.verified ? 'active' : ''}`} onClick={() => setFilters({ ...filters, verified: !filters.verified })}>Verified only{filters.verified && <X size={14} />}</button>
        <Link to="/profile/edit" className="chip-btn pill-beige" style={{ background: 'var(--beige)', color: 'var(--beige-ink)', textDecoration: 'none' }}>+ Edit my skills</Link>
      </div>
      {list.length === 0 ? (
        <div className="card"><Empty icon={Sparkles} text="No matches yet. Add courses, skills you can teach and want to learn, and your free time.">
          <Link className="btn btn-sm" to="/profile/edit">Edit profile</Link></Empty></div>
      ) : (
        <div className="grid-3">{list.map((m, i) => <MatchCard key={m.kind + m._id} m={m} tone={CARD_TONES[i % CARD_TONES.length]} onSwap={setSwapWith} onInvite={setInviteWho} />)}</div>
      )}
      {swapWith && <SwapRequestModal person={swapWith} onClose={() => setSwapWith(null)} />}
      {inviteWho && <InviteModal person={inviteWho} onClose={() => setInviteWho(null)} />}
    </div>
  );
}
