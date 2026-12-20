// Skill swaps: requests received / sent, and the private swap room (chat, progress, plan a session, rate, report)
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarPlus, Flag, Inbox, Send, Star, ArrowLeftRight, MessageCircle } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, CloseButton, DotRing, Empty, Loading, Modal, PageHead, Arrow } from '../components/ui';
import { RateModal, ReportModal } from '../components/Modals';
import ScheduleForm from '../components/ScheduleForm';
import Chat from '../components/Chat';
import { firstName, sameId, timeAgo } from '../utils';

const STATUS = { pending: 'Waiting', accepted: 'Accepted', declined: 'Declined', cancelled: 'Cancelled' };

// From my side: who the other person is and which skill goes which way
function sides(s, me) {
  const incoming = sameId(s.toUser, me);
  return {
    incoming,
    other: incoming ? s.fromUser : s.toUser,
    youTeach: incoming ? s.wantSkill : s.offerSkill,
    youLearn: incoming ? s.offerSkill : s.wantSkill,
  };
}

function RequestCard({ s, me, onAct, active }) {
  const { incoming, other, youTeach, youLearn } = sides(s, me);
  return (
    <div className={`card card-sm col gap-12 ${active ? 'outline' : ''}`} style={active ? { boxShadow: '0 0 0 2px var(--ink)' } : undefined} data-swap={s._id}>
      <div className="row gap-12">
        <Avatar user={other} size={52} />
        <div className="grow">
          <Link to={`/profile/${other._id}`} className="strong" style={{ color: 'inherit', textDecoration: 'none' }}>{other.name}</Link>
          <p className="small muted">{[other.department, other.semester && `Semester ${other.semester}`].filter(Boolean).join(' · ') || 'Student'} · {timeAgo(s.createdAt)}</p>
        </div>
        <span className={`pill ${s.status === 'accepted' ? 'bg-green-soft ink-green' : s.status === 'pending' ? 'bg-yellow-soft ink-yellow' : 'pill-beige'}`}>{STATUS[s.status]}</span>
      </div>
      <div className="grid-2" style={{ gap: 10 }}>
        <div className="tile bg-pink" style={{ borderRadius: 22, padding: 14, gap: 2 }}><span className="tiny">You teach</span><span className="strong">{youTeach}</span></div>
        <div className="tile bg-lilac" style={{ borderRadius: 22, padding: 14, gap: 2 }}><span className="tiny">You learn</span><span className="strong">{youLearn}</span></div>
      </div>
      {s.message && <p className="small" style={{ fontStyle: 'italic' }}>"{s.message}"</p>}
      <div className="row gap-8">
        {s.status === 'pending' && incoming && <>
          <button type="button" className="btn btn-md grow" data-act="accept" onClick={() => onAct(s, 'accept')}>Accept</button>
          <button type="button" className="btn btn-md btn-soft grow" onClick={() => onAct(s, 'decline')}>Decline</button>
        </>}
        {s.status === 'pending' && !incoming && <button type="button" className="btn btn-md btn-soft grow" onClick={() => onAct(s, 'cancel')}>Cancel request</button>}
        {s.status === 'accepted' && s.group && <Link className="btn btn-md btn-green grow" to={`/swaps?room=${s._id}`}><MessageCircle size={18} />Open swap room · {s.sessionsDone}/{s.goalSessions || 6}</Link>}
      </div>
    </div>
  );
}

function SwapRoom({ swap, onClose }) {
  const { user, socket } = useAuth();
  const { error } = useToast();
  const [online, setOnline] = useState([]);
  const [plan, setPlan] = useState(false);
  const [report, setReport] = useState(false);
  const [toRate, setToRate] = useState([]);
  const [rate, setRate] = useState(null);
  const [done, setDone] = useState(swap.sessionsDone);
  const { other, youTeach, youLearn } = sides(swap, user._id);
  const gid = swap.group;

  const loadRate = useCallback(() => api.get('/api/ratings/pending').then((p) => setToRate(p.filter((x) => sameId(x.ratee, other._id)))).catch(() => {}), [other._id]);
  const loadDone = useCallback(() => api.get(`/api/groups/${gid}`).then((g) => setDone(g.swap?.sessionsDone ?? swap.sessionsDone)).catch(error), [gid, swap.sessionsDone, error]);
  useEffect(() => { loadRate(); }, [loadRate]);

  useEffect(() => {
    if (!socket) return undefined;
    const join = () => socket.emit('join-group', gid);
    const onPresence = (p) => { if (String(p.groupId) === String(gid)) setOnline(p.online); };
    socket.on('connect', join);
    socket.on('presence', onPresence);
    if (socket.connected) join();
    return () => { socket.emit('leave-group', gid); socket.off('connect', join); socket.off('presence', onPresence); };
  }, [socket, gid]);

  const isOn = online.includes(String(other._id));
  const goal = swap.goalSessions || 6;
  return (
    <div className="card col gap-16" id="swapRoom" style={{ padding: 24 }}>
      <div className="row between wrap gap-12">
        <div className="row gap-12">
          <Avatar user={other} size={56} online={isOn} />
          <div><h2 className="h2" style={{ fontSize: 24, fontWeight: 500 }}>{other.name}</h2>
            <p className={`small ${isOn ? 'ink-green' : 'muted'}`}>{isOn ? 'Online' : 'Offline'} · private swap room</p></div>
        </div>
        <div className="row gap-8">
          <button type="button" className="icon-btn" onClick={() => setPlan(true)} aria-label="Plan a session" title="Plan a session"><CalendarPlus size={20} /></button>
          <button type="button" className="icon-btn" onClick={() => setReport(true)} aria-label={`Report ${other.name}`} title="Report"><Flag size={20} /></button>
          <CloseButton onClick={onClose} />
        </div>
      </div>

      <div className="tile bg-beige row wrap gap-20" style={{ borderRadius: 32, flexDirection: 'row', alignItems: 'center' }}>
        <DotRing value={(done / goal) * 100} size={96} dots={Math.max(goal * 2, 12)} label={`${done}/${goal}`} sub="sessions" fontSize={22} />
        <div className="grow col gap-8" style={{ minWidth: 200 }}>
          <p style={{ fontSize: 18 }}>You teach <b>{youTeach}</b> · {firstName(other.name)} teaches <b>{youLearn}</b></p>
          <div className="row wrap gap-8">
            <button type="button" className="btn btn-sm" onClick={() => setPlan(true)}><CalendarPlus size={16} />Plan session</button>
            {toRate.length > 0 && <button type="button" className="btn btn-sm btn-white" onClick={() => setRate(toRate[0])}><Star size={16} />Rate {firstName(other.name)}</button>}
          </div>
        </div>
      </div>

      <Chat groupId={gid} socket={socket} user={user} online={online} placeholder={`Message ${firstName(other.name)}`} height={420} />

      <Modal show={plan} onClose={() => setPlan(false)} label="Plan a session">
        <div className="row-top between" style={{ marginBottom: 12 }}><div><p className="eyebrow">Swap room</p><h2 className="h2" style={{ fontSize: 26 }}>Plan a session with {firstName(other.name)}</h2></div><CloseButton onClick={() => setPlan(false)} /></div>
        <ScheduleForm groupId={gid} inline={false} onDone={() => { setPlan(false); loadDone(); }} />
      </Modal>
      {report && <ReportModal person={other} onClose={() => setReport(false)} />}
      <RateModal target={rate} onClose={() => setRate(null)} onDone={loadRate} />
    </div>
  );
}

export default function Swaps() {
  const { user } = useAuth();
  const { toast, error } = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [swaps, setSwaps] = useState(null);
  const [view, setView] = useState('received');
  const load = useCallback(() => api.get('/api/swaps').then(setSwaps).catch(error), [error]);
  useEffect(() => { load(); }, [load]);
  const roomId = params.get('room');

  const act = async (s, action) => {
    try {
      const r = await api.post(`/api/swaps/${s._id}/${action}`);
      await load();
      if (action === 'accept') { toast('Swap accepted! Your private swap room is open.'); navigate(`/swaps?room=${s._id}`); }
      else toast(action === 'decline' ? 'Request declined.' : 'Request cancelled.');
      return r;
    } catch (e) { error(e); return null; }
  };

  if (!swaps) return <Loading />;
  const received = swaps.filter((s) => sameId(s.toUser, user._id));
  const sent = swaps.filter((s) => sameId(s.fromUser, user._id));
  const list = view === 'received' ? received : sent;
  const room = swaps.find((s) => String(s._id) === roomId && s.status === 'accepted' && s.group);
  const active = swaps.filter((s) => s.status === 'accepted' && s.group);
  const waiting = received.filter((s) => s.status === 'pending').length;

  return (
    <div className="page">
      <PageHead eyebrow="Teach one, learn one" title="Skill swaps" sub={`${waiting} waiting for your answer · ${active.length} active swap${active.length === 1 ? '' : 's'}`}>
        <Link className="btn btn-lilac" to="/how-it-works"><ArrowLeftRight size={18} />How it works</Link>
        <Link className="btn btn-cta" to="/matches?tab=swap">Find swap partners <Arrow /></Link>
      </PageHead>

      <div className="layout-swaps">
        <div className="col gap-16">
          <div className="seg stretch" role="tablist">
            <button type="button" role="tab" aria-selected={view === 'received'} className={view === 'received' ? 'active' : ''} onClick={() => setView('received')}>Received ({received.length})</button>
            <button type="button" role="tab" aria-selected={view === 'sent'} className={view === 'sent' ? 'active' : ''} onClick={() => setView('sent')}>Sent ({sent.length})</button>
          </div>
          {list.length ? list.map((s) => <RequestCard key={s._id} s={s} me={user._id} onAct={act} active={String(s._id) === roomId} />)
            : view === 'received' ? <div className="card card-sm"><Empty icon={Inbox} text="No requests yet. Add skills you can teach so people can find you." /></div>
              : <div className="card card-sm"><Empty icon={Send} text="You have not sent any requests."><Link to="/matches" className="btn btn-sm">Find swap partners</Link></Empty></div>}
        </div>

        {room ? <SwapRoom key={room._id} swap={room} onClose={() => setParams({})} />
          : (
            <div className="card col gap-16">
              <p className="eyebrow">Your swap rooms</p>
              <h2 className="display" style={{ fontSize: 34 }}>Pick a swap to chat and plan sessions</h2>
              {active.length ? (
                <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
                  {active.map((s) => {
                    const { other, youTeach, youLearn } = sides(s, user._id);
                    return (
                      <Link key={s._id} to={`/swaps?room=${s._id}`} className="tile bg-lilac" style={{ borderRadius: 32 }}>
                        <div className="row gap-12"><Avatar user={other} size={48} /><span className="strong">{other.name}</span></div>
                        <span className="small">You teach {youTeach} · learn {youLearn}</span>
                        <span className="pill pill-white" style={{ width: 'fit-content' }}>{s.sessionsDone}/{s.goalSessions || 6} sessions</span>
                      </Link>
                    );
                  })}
                </div>
              ) : <Empty icon={ArrowLeftRight} text="When someone accepts a swap, a private room for the two of you opens here." />}
            </div>
          )}
      </div>
    </div>
  );
}
