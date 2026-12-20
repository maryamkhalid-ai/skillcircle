// One study session: time, topic, who's going, accept/decline, add to calendar, organiser actions
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Download, CalendarPlus, Check, X } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AvatarStack, useConfirm } from './ui';
import { fmtDate, fmtTime, sameId } from '../utils';

export default function SessionCard({ s, tone = 'lilac', isGroupCreator = false, onChange, compact = false }) {
  const { user } = useAuth();
  const { toast, error } = useToast();
  const confirm = useConfirm();
  const [showWho, setShowWho] = useState(false);
  const start = new Date(s.sessionAt);
  const end = new Date(start.getTime() + s.durationMin * 60000);
  const g = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(s.topic)}&dates=${g(start)}/${g(end)}`
    + `&details=${encodeURIComponent(`SkillCircle: ${s.group?.name || ''}`)}&location=${encodeURIComponent(s.location || '')}`;
  const organiser = sameId(s.createdBy, user._id) || isGroupCreator;
  const resp = s.myResponse || 'pending';
  const going = s.responses.filter((r) => r.response === 'accepted').map((r) => r.user);

  const act = async (fn, msg) => { try { await fn(); if (msg) toast(msg); onChange?.(); } catch (e) { error(e); } };
  const respond = (response) => act(() => api.post(`/api/sessions/${s._id}/respond`, { response }), response === 'accepted' ? 'You are going!' : 'Declined.');
  const setStatus = async (status) => {
    const ok = await confirm.ask(status === 'complete' ? 'Mark this session as done? Members can then rate each other.' : 'Cancel this session?', 'Yes', status !== 'complete');
    if (ok) act(() => api.post(`/api/sessions/${s._id}/${status}`));
  };
  const statusPill = s.status === 'scheduled'
    ? (resp === 'accepted' ? 'Going · reminder 1 h before' : resp === 'declined' ? 'Not going' : 'Needs reply')
    : s.status === 'completed' ? 'Done' : 'Cancelled';
  const strong = resp === 'pending' && s.status === 'scheduled';

  return (
    <div className={`tile ${strong ? 'bg-orange' : `bg-${tone}`}`} style={{ borderRadius: 36, padding: compact ? 20 : 24, gap: 12, opacity: s.status === 'cancelled' ? .6 : 1 }}>
      <div className="row between wrap gap-8">
        <span className="row gap-8 strong"><Clock size={18} />{fmtDate(start)} · {fmtTime(start)} – {fmtTime(end)}</span>
        <span className="pill" style={{ background: '#fff', color: '#1C1C1E' }}>{statusPill}</span>
      </div>
      <h3 style={{ fontSize: 20, fontWeight: 500 }}>{s.topic}</h3>
      <p className="small"><Link to={s.group?.isSwap ? '/swaps' : `/groups/${s.group?._id || s.group}`} style={{ color: 'inherit' }}>{s.group?.name || 'Group'}</Link>{s.location ? ` · ${s.location}` : ''} · by {s.createdBy?.name}</p>
      <button type="button" className="row gap-8 small" style={{ background: 'none', border: 0, padding: 0, color: 'inherit', cursor: 'pointer', width: 'fit-content' }} onClick={() => setShowWho(!showWho)}>
        <AvatarStack users={going} size={28} max={4} /> {s.acceptedCount} going{s.declinedCount ? `, ${s.declinedCount} not going` : ''}
      </button>
      {showWho && <div className="row wrap gap-4">{s.responses.map((r) => (
        <span key={r.user._id} className="pill" style={{ background: 'rgba(255,255,255,.7)', color: '#1C1C1E' }}>
          {r.response === 'accepted' ? <Check size={14} /> : r.response === 'declined' ? <X size={14} /> : '?'} {r.user.name}</span>))}</div>}
      {s.status === 'scheduled' && (
        <div className="row wrap gap-8">
          {resp !== 'accepted' && <button type="button" className="btn btn-md" style={{ background: '#1C1C1E', color: '#fff', flex: 1 }} onClick={() => respond('accepted')}>Accept</button>}
          {resp !== 'declined' && <button type="button" className="btn btn-md btn-white" style={{ flex: 1 }} onClick={() => respond('declined')}>{resp === 'accepted' ? "Can't go" : 'Decline'}</button>}
          {resp === 'accepted' && <a className="btn btn-md btn-white" style={{ flex: 2 }} href={`/api/sessions/${s._id}/ics`}><Download size={16} />Add to calendar (.ics)</a>}
          <a className="icon-btn" style={{ background: '#fff', color: '#1C1C1E' }} href={gcal} target="_blank" rel="noopener noreferrer" aria-label="Add to Google Calendar" title="Google Calendar"><CalendarPlus size={18} /></a>
        </div>
      )}
      {s.status === 'scheduled' && organiser && (
        <div className="row gap-8">
          <button type="button" className="btn btn-sm btn-white" onClick={() => setStatus('complete')}>Mark done</button>
          <button type="button" className="btn btn-sm" style={{ background: 'rgba(255,255,255,.5)', color: '#1C1C1E' }} onClick={() => setStatus('cancel')}>Cancel session</button>
        </div>
      )}
      {confirm.modal}
    </div>
  );
}
