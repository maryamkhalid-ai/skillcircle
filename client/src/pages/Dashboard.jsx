// Student dashboard
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, MoreHorizontal, ArrowUpDown, BookOpen, FileText, Users, Sparkles, CalendarDays } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Arrow, Avatar, AvatarStack, DotRing, Loading, ScoreRing } from '../components/ui';
import { firstName, fmtWhen, plural, sameId, softTone, timeAgo, timeUntil } from '../utils';

const GROUP_ICONS = [BookOpen, FileText, Users, Sparkles];

export default function Dashboard() {
  const { user } = useAuth();
  const { toast, error } = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  const load = useCallback(() => Promise.all([
    api.get('/api/users/me'), api.get('/api/sessions'), api.get('/api/groups?mine=1'), api.get('/api/matches'),
    api.get('/api/swaps'), api.get('/api/users/me/circle'), api.get('/api/notifications'),
  ]).then(([me, sessions, groups, matches, swaps, circle, notes]) => setData({ me, sessions, groups, matches, swaps, circle, notes })).catch(error), [error]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <Loading />;
  const { me, sessions, groups, matches, swaps, circle, notes } = data;

  const incoming = swaps.filter((s) => s.status === 'pending' && sameId(s.toUser, user._id));
  const activeSwap = swaps.find((s) => s.status === 'accepted');
  const swapPartner = activeSwap && (sameId(activeSwap.fromUser, user._id) ? activeSwap.toUser : activeSwap.fromUser);
  const next = sessions[0];
  const invites = sessions.filter((s) => s.myResponse === 'pending');
  const top = [...matches.swap, ...matches.study].sort((a, b) => b.score - a.score)
    .filter((m, i, arr) => arr.findIndex((x) => x._id === m._id) === i).slice(0, 3);
  const steps = [me.courses.length > 0, me.skills.some((s) => s.type === 'offer'), me.skills.some((s) => s.type === 'want'), me.availability.length > 0];
  const done = steps.filter(Boolean).length;

  const respondSession = async (s, response) => {
    try { await api.post(`/api/sessions/${s._id}/respond`, { response }); toast(response === 'accepted' ? 'See you there!' : 'Declined.'); load(); } catch (e) { error(e); }
  };
  const respondSwap = async (s, action) => {
    try {
      const r = await api.post(`/api/swaps/${s._id}/${action}`);
      if (r.groupId) { toast('Swap accepted! Opening your swap room...'); navigate(`/swaps?room=${s._id}`); } else load();
    } catch (e) { error(e); }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div><p className="eyebrow">Hello {firstName(user.name)}</p><h1 className="display">Keep learning,<br />keep sharing.</h1></div>
        <div className="row wrap">
          <Link to="/matches" className="btn btn-outline">Find partners</Link>
          <Link to="/groups?create=1" className="btn btn-cta">New group <Arrow /></Link>
        </div>
      </div>

      {done < 4 && (
        <div className="card card-sm row wrap between" style={{ borderRadius: 32 }}>
          <div className="col gap-4"><span className="strong">Finish your profile to get better matches ({done}/4)</span>
            <span className="small muted">Add your courses, a skill you teach, a skill you want and your free time.</span></div>
          <Link to="/profile/edit" className="btn btn-sm">Complete profile <Arrow size={16} /></Link>
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', alignItems: 'start' }}>
        {/* Your circle */}
        <div className="card" style={{ gap: 0 }}>
          <p className="card-title" style={{ marginBottom: 4 }}>Your circle is learning</p>
          {circle.length === 0 && <p className="muted small" style={{ padding: '14px 0' }}>Join a group or start a swap to build your circle.</p>}
          {circle.slice(0, 3).map((p) => (
            <Link key={p._id} to={`/profile/${p._id}`} className="plain-link col gap-8" style={{ padding: '14px 0', borderBottom: '1px solid var(--line)' }}>
              <div className="row gap-8"><Avatar user={p} size={36} online={Date.now() - new Date(p.lastSeen || 0) < 6e5} /><span className="small muted">{firstName(p.name)}</span></div>
              <p style={{ fontSize: 17, fontWeight: 500 }}>{p.learning ? `Learning ${p.learning}` : `Teaching ${p.teaching || 'with the group'}`}</p>
              <span className="pill pill-beige" style={{ alignSelf: 'flex-start' }}>{plural(p.sessionsDone, 'session')} done</span>
            </Link>
          ))}
          <Link to="/groups?mine=1" className="row muted plain-link" style={{ paddingTop: 16 }}><MoreHorizontal size={18} /> See more</Link>
        </div>

        {/* Next session + swap progress */}
        <div className="tile bg-slate blob-b" style={{ padding: '48px 30px', gap: 14 }}>
          {next ? <>
            <p className="strong">Next session · {timeUntil(next.sessionAt)}</p>
            <p style={{ fontSize: 22, fontWeight: 500, lineHeight: 1.25 }}>{next.topic}</p>
            <div className="row gap-8"><AvatarStack users={[next.createdBy]} size={30} /><span className="small">{next.group?.name}</span></div>
            <p className="row gap-8 small"><Clock size={16} />{fmtWhen(next.sessionAt)}</p>
          </> : <>
            <p className="strong">No upcoming sessions</p>
            <Link to="/sessions" className="btn btn-white btn-sm" style={{ alignSelf: 'flex-start' }}>Plan one</Link>
          </>}
          <div style={{ height: 1, background: 'rgba(28,28,30,.18)', margin: '6px 0' }} />
          {activeSwap ? <>
            <Link to={`/swaps?room=${activeSwap._id}`} className="plain-link col gap-8" style={{ alignItems: 'center' }}>
              <p className="strong center">Swap with {firstName(swapPartner.name)}</p>
              <DotRing value={(activeSwap.sessionsDone / activeSwap.goalSessions) * 100} />
              <p className="small center">{activeSwap.sessionsDone} of {activeSwap.goalSessions} sessions done</p>
            </Link>
          </> : <><p className="strong center">No active swap yet</p><Link to="/matches?tab=swap" className="btn btn-white btn-sm" style={{ alignSelf: 'center' }}>Find a swap partner</Link></>}
        </div>

        {/* Swap requests, add skills, rating */}
        <div className="col gap-20">
          <Link to="/swaps" className="tile bg-orange blob-a" style={{ padding: '40px 30px', alignItems: 'flex-end', gap: 8 }}>
            <p className="big-num">{incoming.length}</p>
            <p style={{ fontSize: 16, textAlign: 'right' }}>New swap<br />requests</p>
            {incoming.length > 0 && <div className="mt-12"><AvatarStack users={incoming.map((s) => s.fromUser)} size={40} /></div>}
          </Link>
          <Link to="/profile/edit" className="btn btn-green btn-block" style={{ height: 68, fontSize: 17 }}>Add skills <Arrow size={20} /></Link>
          <Link to="/leaderboard" className="tile bg-beige plain-link" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><p className="small">Your rating</p><p className="num-36">{me.avgRating ?? '–'}</p></div>
            <div style={{ textAlign: 'right' }}><p className="small">Points</p><p className="num-36">{me.points}</p></div>
          </Link>
        </div>

        {/* Top matches */}
        <div className="card" style={{ gap: 0 }}>
          <div className="row between"><p className="card-title">Top matches</p><Link to="/matches" className="small">See all</Link></div>
          {top.length === 0 && <p className="muted small" style={{ padding: '14px 0' }}>Add courses, skills and free time to see matches.</p>}
          {top.map((m) => (
            <Link key={m._id} to={`/profile/${m._id}`} className="list-row">
              <Avatar user={m} size={44} />
              <div className="grow"><p style={{ fontSize: 16, fontWeight: 500 }}>{m.name}</p><p className="small muted">{m.reasons[0]}</p></div>
              <ScoreRing value={m.score} />
            </Link>
          ))}
          {notes[0] && (
            <Link to={notes[0].link || '/notifications'} className="row bg-field plain-link mt-12" style={{ borderRadius: 24, padding: 16 }}>
              <ArrowUpDown size={18} style={{ flex: 'none' }} /><p className="small">{notes[0].message} · {timeAgo(notes[0].createdAt)}</p>
            </Link>
          )}
        </div>
      </div>

      <div className="row-top wrap gap-20">
        <div className="col gap-16" style={{ flex: '2 1 600px' }}>
          <div className="row between"><h2 className="h2">My groups</h2><Link to="/groups">All groups</Link></div>
          {groups.length === 0 ? <div className="card card-sm"><p className="muted">You haven't joined a group yet. <Link to="/groups">Find one</Link>.</p></div> : (
            <div className="row-top wrap gap-16">
              {groups.slice(0, 3).map((g, i) => {
                const tone = g.isSwap ? 'green' : softTone(g._id);
                const Icon = g.isSwap ? ArrowUpDown : GROUP_ICONS[i % GROUP_ICONS.length];
                return (
                  <Link key={g._id} to={g.isSwap ? '/swaps' : `/groups/${g._id}`} className={`tile bg-${tone}-soft`} style={{ flex: '1 1 200px', gap: 14 }}>
                    <span className="icon-circle bg-surface"><Icon size={22} className={`ink-${tone}`} /></span>
                    <div><p className="h3">{g.isSwap ? g.name.replace('Swap: ', 'Swap room: ') : g.name}</p>
                      <p className={`small ink-${tone} mt-4`}>{g.nextSession ? `Session ${fmtWhen(g.nextSession.at)}` : `${plural(g.memberCount, 'member')}${g.course ? ` · ${g.course}` : ''}`}</p></div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="card" style={{ flex: '1 1 340px' }}>
          <div className="row between"><h2 className="h2">Needs your reply</h2>{(invites.length + incoming.length) > 0 && <span className="pill bg-pink-soft ink-pink">{invites.length + incoming.length} waiting</span>}</div>
          {invites.length + incoming.length === 0 && <p className="muted">All caught up. Nothing is waiting for you.</p>}
          {invites.slice(0, 2).map((s, i) => (
            <div key={s._id} className="col gap-8">
              {i > 0 && <div className="divider" />}
              <p style={{ fontSize: 17, fontWeight: 500 }}>{s.topic}</p>
              <p className="small muted row gap-8"><CalendarDays size={14} />{s.group?.name} · {fmtWhen(s.sessionAt)}{s.location ? ` · ${s.location}` : ''}</p>
              <div className="row"><button type="button" className="btn btn-cta btn-md grow" onClick={() => respondSession(s, 'accepted')}>Accept</button>
                <button type="button" className="btn btn-soft btn-md grow" onClick={() => respondSession(s, 'declined')}>Decline</button></div>
            </div>
          ))}
          {incoming.slice(0, 2).map((s) => (
            <div key={s._id} className="col gap-8">
              <div className="divider" />
              <div className="row gap-8"><Avatar user={s.fromUser} size={32} /><p style={{ fontSize: 17, fontWeight: 500 }}>{firstName(s.fromUser.name)} wants to swap</p></div>
              <p className="small muted">They teach {s.offerSkill} · you teach {s.wantSkill}</p>
              <div className="row"><button type="button" className="btn btn-cta btn-md grow" onClick={() => respondSwap(s, 'accept')}>Accept</button>
                <button type="button" className="btn btn-soft btn-md grow" onClick={() => respondSwap(s, 'decline')}>Decline</button></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
