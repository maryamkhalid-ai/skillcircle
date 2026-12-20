// All notifications, with filters and "what to send me" settings
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, Users, Star, Bell, ShieldAlert, BadgeCheck, CheckCheck } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Empty, Loading, PageHead } from '../components/ui';
import { timeAgo } from '../utils';

const LOOK = {
  swap: [ArrowLeftRight, 'pink'], session: [CalendarDays, 'green'], reminder: [CalendarDays, 'green'], group: [Users, 'lilac'],
  rating: [Star, 'yellow'], report: [ShieldAlert, 'orange'], verify: [BadgeCheck, 'green'],
};
const FILTERS = [['all', 'All'], ['swap', 'Requests'], ['session', 'Sessions'], ['group', 'Groups']];
const PREFS = [['swap', 'Swap requests'], ['session', 'Session invites and reminders'], ['group', 'Group activity'], ['rating', 'New ratings'], ['email', 'Also send emails']];

function Item({ n, onOpen }) {
  const [Icon, tone] = LOOK[n.type] || [Bell, 'slate'];
  return (
    <button type="button" className={`note-item ${n.isRead ? '' : 'bg-field'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, background: n.isRead ? 'transparent' : undefined }} onClick={() => onOpen(n)}>
      <span className={`icon-circle bg-${tone}-soft ink-${tone}`}><Icon size={20} /></span>
      <span className="grow col gap-4" style={{ gap: 2 }}><span style={{ fontWeight: n.isRead ? 400 : 600 }}>{n.message}</span><span className="small muted">{timeAgo(n.createdAt)}</span></span>
      {!n.isRead && <span className="unread-dot" aria-label="unread" />}
    </button>
  );
}

export default function Notifications() {
  const { setUnread } = useAuth();
  const { toast, error } = useToast();
  const navigate = useNavigate();
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState('all');
  const [prefs, setPrefs] = useState(null);

  const load = useCallback(() => api.get('/api/notifications').then((l) => { setList(l); setUnread(l.filter((n) => !n.isRead).length); }).catch(error), [error, setUnread]);
  useEffect(() => {
    load();
    api.get('/api/users/me').then((me) => setPrefs({ swap: true, session: true, group: true, rating: true, email: true, ...(me.notifyPrefs || {}) })).catch(() => {});
    const onNew = () => load();
    window.addEventListener('sc:notification', onNew);
    return () => window.removeEventListener('sc:notification', onNew);
  }, [load]);

  const open = async (n) => {
    if (!n.isRead) { await api.post(`/api/notifications/${n._id}/read`).catch(() => {}); load(); }
    if (n.link) navigate(n.link);
  };
  const readAll = async () => { try { await api.post('/api/notifications/read-all'); load(); } catch (e) { error(e); } };
  const setPref = async (k, v) => {
    setPrefs((p) => ({ ...p, [k]: v }));
    try { await api.put('/api/users/me/prefs', { [k]: v }); toast('Saved.'); } catch (e) { error(e); setPrefs((p) => ({ ...p, [k]: !v })); }
  };

  if (!list) return <Loading />;
  const kind = (n) => (n.type === 'reminder' ? 'session' : n.type);
  const shown = list.filter((n) => filter === 'all' || kind(n) === filter);
  const unread = list.filter((n) => !n.isRead).length;
  const dayAgo = Date.now() - 864e5;
  const fresh = shown.filter((n) => new Date(n.createdAt) > dayAgo);
  const earlier = shown.filter((n) => new Date(n.createdAt) <= dayAgo);

  return (
    <div className="page">
      <PageHead eyebrow="Stay in the loop" title="Notifications">
        <button type="button" className="btn btn-outline" onClick={readAll} disabled={!unread}><CheckCheck size={18} />Mark all as read</button>
      </PageHead>
      <div className="layout-split">
        <div className="card col gap-16">
          <div className="seg on-field" role="tablist" style={{ alignSelf: 'flex-start', flexWrap: 'wrap' }}>
            {FILTERS.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? 'active' : ''} onClick={() => setFilter(k)}>{label}</button>)}
          </div>
          {!shown.length && <Empty icon={Bell} text="Nothing here yet." />}
          {fresh.length > 0 && <><span className="label" style={{ margin: 0 }}>New</span><div className="col gap-4">{fresh.map((n) => <Item key={n._id} n={n} onOpen={open} />)}</div></>}
          {earlier.length > 0 && <><span className="label" style={{ margin: '8px 0 0' }}>Earlier</span><div className="col gap-4">{earlier.map((n) => <Item key={n._id} n={n} onOpen={open} />)}</div></>}
        </div>

        <div className="col gap-20">
          <div className="tile bg-orange blob-a" style={{ padding: 32, minHeight: 200, justifyContent: 'space-between' }}>
            <Bell size={28} />
            <div><div style={{ fontSize: 72, fontWeight: 300, lineHeight: 1 }} id="unreadCount">{unread}</div><p>unread notification{unread === 1 ? '' : 's'}</p></div>
          </div>
          <div className="card col gap-12">
            <h2 className="h2">Send me</h2>
            {prefs ? PREFS.map(([k, label]) => (
              <label key={k} className="row between" style={{ padding: '6px 0' }}>
                <span>{label}</span>
                <span className="switch"><input type="checkbox" checked={prefs[k] !== false} onChange={(e) => setPref(k, e.target.checked)} aria-label={label} data-pref={k} /><span /></span>
              </label>
            )) : <Loading />}
            <p className="small muted">Turned off types won't show in the bell. Emails only go out if the server has email set up.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
