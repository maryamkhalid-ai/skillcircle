// Module 2: profile page. /profile = mine, /profile/:id = someone else (swap request, report, block)
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShieldCheck, Flag, Ban, Moon, Sun, ArrowUpDown } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Arrow, Avatar, Loading, Stars } from '../components/ui';
import { ReportModal, SwapRequestModal } from '../components/Modals';
import BadgeIcon from '../components/BadgeIcon';
import { fmtDate, sameId } from '../utils';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hourLabel = (t) => { const h = Number(t.slice(0, 2)); return `${h % 12 || 12}${t.slice(3) !== '00' ? ':' + t.slice(3) : ''} ${h < 12 ? 'AM' : 'PM'}`; };

export default function Profile() {
  const { id } = useParams();
  const { user, theme, toggleTheme } = useAuth();
  const { toast, error } = useToast();
  const own = !id || sameId(id, user._id);
  const [p, setP] = useState(null);
  const [modal, setModal] = useState(null);
  const [blocked, setBlocked] = useState(false);

  const load = useCallback(() => api.get(own ? '/api/users/me' : `/api/users/${id}`).then(setP).catch(error), [own, id, error]);
  useEffect(() => { setP(null); load(); }, [load]);
  useEffect(() => {
    if (!own && user.role === 'student') api.get('/api/users/me').then((me) => setBlocked((me.blocked || []).some((b) => sameId(b, id)))).catch(() => {});
  }, [own, id, user.role]);

  if (!p) return <Loading />;
  const offers = p.skills.filter((s) => s.type === 'offer');
  const wants = p.skills.filter((s) => s.type === 'want');
  const freeDays = new Set(p.availability.map((a) => a.day));
  const starts = p.availability.map((a) => a.start).sort();
  const ends = p.availability.map((a) => a.end).sort();
  const toggleBlock = async () => {
    try {
      if (blocked) await api.del(`/api/users/${p._id}/block`); else await api.post(`/api/users/${p._id}/block`);
      setBlocked(!blocked); toast(blocked ? 'Unblocked.' : `${p.name} is blocked. They won't appear in your matches.`);
    } catch (e) { error(e); }
  };

  return (
    <div className="page">
      <div className="layout-profile">
        <div className="tile bg-pink hero" style={{ borderRadius: 48, padding: '36px', alignItems: 'center', textAlign: 'center', gap: 14 }}>
          <Avatar user={p} size={110} title="" />
          <h1 className="row gap-8" style={{ fontSize: 32, fontWeight: 600, justifyContent: 'center' }}>{p.name}{p.isVerified && <ShieldCheck size={26} aria-label="Verified" />}</h1>
          <p>{[p.department, p.semester && `${p.semester}${['th', 'st', 'nd', 'rd'][p.semester] || 'th'} semester`, 'IST'].filter(Boolean).join(' · ')}</p>
          <div className="row center wrap gap-8">
            <span className="pill pill-white lg">★ {p.avgRating ?? '–'} · {p.ratingCount} review{p.ratingCount === 1 ? '' : 's'}</span>
            <span className="pill pill-white lg">{p.isVerified ? 'Verified student' : 'Not verified yet'}</span>
          </div>
          {p.bio && <p style={{ maxWidth: 420 }}>{p.bio}</p>}
          <div className="row center wrap">
            {own ? <>
              <Link to="/profile/edit" className="btn" style={{ background: '#1C1C1E', color: '#fff' }}>Edit profile <Arrow /></Link>
              <button type="button" className="btn btn-white" onClick={toggleTheme}>{theme === 'dark' ? <><Sun size={18} />Light mode</> : <><Moon size={18} />Dark mode</>}</button>
            </> : user.role === 'student' && <>
              <button type="button" className="btn" style={{ background: '#1C1C1E', color: '#fff' }} onClick={() => setModal('swap')} disabled={blocked}><ArrowUpDown size={18} />Send swap request</button>
              <button type="button" className="icon-btn" style={{ background: '#fff', color: '#1C1C1E' }} onClick={() => setModal('report')} aria-label="Report" title="Report"><Flag size={18} /></button>
              <button type="button" className="icon-btn" style={{ background: '#fff', color: '#1C1C1E' }} onClick={toggleBlock} aria-label={blocked ? 'Unblock' : 'Block'} title={blocked ? 'Unblock' : 'Block'}><Ban size={18} /></button>
            </>}
          </div>
          <div className="row gap-8" style={{ width: '100%' }}>
            {[[p.sessionsDone, 'sessions'], [p.swapsDone, 'swaps'], [p.points, 'points']].map(([n, l]) => (
              <div key={l} className="grow" style={{ background: 'rgba(255,255,255,.55)', borderRadius: 24, padding: '14px 8px' }}>
                <p className="num-36">{n}</p><p className="tiny">{l}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <p className="ink-green strong small">Skills {own ? 'I' : 'they'} offer</p><h2 className="h2">{own ? 'I can teach' : 'Can teach'}</h2>
          <div className="row wrap gap-8">{offers.length ? offers.map((s) => <span key={s._id} className="pill lg bg-green-soft ink-green" title={s.level}>{s.name}</span>) : <span className="muted">Nothing yet</span>}</div>
        </div>
        <div className="card">
          <p className="ink-orange strong small">Skills {own ? 'I' : 'they'} want</p><h2 className="h2">{own ? 'I want to learn' : 'Wants to learn'}</h2>
          <div className="row wrap gap-8">{wants.length ? wants.map((s) => <span key={s._id} className="pill lg bg-orange-soft ink-orange" title={s.level}>{s.name}</span>) : <span className="muted">Nothing yet</span>}</div>
        </div>
        <div className="card">
          <p className="muted small">This semester</p><h2 className="h2">Courses</h2>
          <div className="row wrap gap-8">{p.courses.length ? p.courses.map((c) => <span key={c} className="pill lg bg-slate-soft ink-slate">{c}</span>) : <span className="muted">No courses yet</span>}</div>
        </div>
        <div className="card">
          <p className="ink-lilac strong small">Available</p><h2 className="h2">Free time</h2>
          <div className="row wrap gap-8">{DAYS.map((d) => <span key={d} className="icon-circle sm small" style={{ background: freeDays.has(d) ? 'var(--btn)' : 'var(--field)', color: freeDays.has(d) ? 'var(--btn-ink)' : 'var(--muted)' }}>{d}</span>)}</div>
          {starts.length > 0 ? <p className="small muted">Usually {hourLabel(starts[0])} – {hourLabel(ends[ends.length - 1])}</p> : <p className="small muted">No free time added yet</p>}
        </div>
      </div>

      <div className="row-top wrap gap-20">
        <div className="card" style={{ flex: '2 1 560px' }}>
          <div className="row between"><h2 className="h2">Reviews{p.avgRating ? ` · ${p.avgRating} average` : ''}</h2><span className="small muted">{p.ratingCount} review{p.ratingCount === 1 ? '' : 's'}</span></div>
          {p.reviews.length === 0 ? <p className="muted">No reviews yet. Reviews appear after a completed session.</p> : (
            <div className="grid-2">{p.reviews.slice(0, 6).map((r) => (
              <div key={r._id} className="bg-field" style={{ borderRadius: 32, padding: 20 }}>
                <div className="row-top between">
                  <div className="row gap-8"><Avatar user={r.rater} size={36} /><div><p className="strong">{r.rater?.name}</p><p className="tiny muted">{r.session?.group?.isSwap ? 'Swap session' : 'Study group'} · {fmtDate(r.createdAt)}</p></div></div>
                  <Stars value={r.stars} />
                </div>
                {r.review && <p className="mt-12">{r.review}</p>}
                {r.tags?.length > 0 && <div className="row wrap gap-4 mt-8">{r.tags.map((t) => <span key={t} className="pill bg-green-soft ink-green">{t}</span>)}</div>}
              </div>
            ))}</div>
          )}
        </div>
        <div className="card" style={{ flex: '1 1 340px' }}>
          <div className="row between"><h2 className="h2">Badges</h2><Link to="/leaderboard">Leaderboard</Link></div>
          <div className="row wrap gap-16" style={{ justifyContent: 'space-around' }}>
            {p.badges.filter((b) => b.earned).concat(p.badges.filter((b) => !b.earned)).slice(0, 4).map((b) => (
              <div key={b.key} className="col gap-8" style={{ alignItems: 'center', width: 84, textAlign: 'center' }} title={b.desc}>
                <BadgeIcon badge={b} /><span className={`small ${b.earned ? '' : 'muted'}`}>{b.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {modal === 'swap' && <SwapRequestModal person={{ ...p, theirOffers: offers.map((s) => s.name) }} onClose={() => setModal(null)} />}
      {modal === 'report' && <ReportModal person={p} onClose={() => { setModal(null); }} />}
    </div>
  );
}
