// Module 8: Admin dashboard. Tabs (in the header menu): overview, verify, reports, users, groups
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Users, BadgeCheck, Hourglass, MessagesSquare, CalendarCheck, Flag, Trash2, Search, Check, X, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { Avatar, Empty, Loading, PageHead, useConfirm } from '../components/ui';
import { fmtDate, timeAgo } from '../utils';

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const TABS = [['', 'Overview'], ['verify', 'Verify students'], ['reports', 'Reports'], ['users', 'Manage users'], ['groups', 'Groups']];

function Stat({ icon: Icon, num, label, tone, blob }) {
  return (
    <div className={`tile bg-${tone} ${blob || ''}`} style={{ padding: 26, minHeight: 170, justifyContent: 'space-between' }}>
      <Icon size={24} />
      <div><div style={{ fontSize: 52, fontWeight: 300, lineHeight: 1 }}>{num ?? 0}</div><p>{label}</p></div>
    </div>
  );
}

function Charts({ s }) {
  const days = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d.toLocaleDateString('en-CA')); }
  const counts = days.map((d) => s.signups.find((x) => x.day === d)?.n || 0);
  const max = Math.max(1, ...counts);
  const smax = Math.max(1, ...s.topSkills.map((k) => Math.max(k.offered, k.wanted)));
  return (
    <div className="grid-2">
      <div className="card col gap-12">
        <h2 className="h2">Sign-ups, last 14 days</h2>
        <div className="row" style={{ alignItems: 'flex-end', height: 160, gap: 6 }} role="img" aria-label={`Sign-ups per day: ${counts.join(', ')}`}>
          {counts.map((n, i) => (
            <div key={days[i]} className="col" style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', gap: 4 }} title={`${days[i]}: ${n}`}>
              <span className="tiny muted">{n || ''}</span>
              <div style={{ width: '100%', height: `${(n / max) * 100}%`, minHeight: 4, borderRadius: 10, background: n ? 'var(--orange)' : 'var(--field)' }} />
            </div>
          ))}
        </div>
        <div className="row between tiny muted"><span>{days[0].slice(5)}</span><span>today</span></div>
      </div>
      <div className="card col gap-12">
        <div className="row between wrap"><h2 className="h2">Popular skills</h2>
          <span className="legend"><span><i style={{ background: 'var(--green)' }} />offered</span><span><i style={{ background: 'var(--lilac)' }} />wanted</span></span></div>
        {s.topSkills.length ? s.topSkills.map((k) => (
          <div key={k.name} className="row gap-12">
            <span className="small" style={{ width: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k.name}</span>
            <div className="grow col" style={{ gap: 3 }}>
              <div style={{ height: 8, borderRadius: 8, background: 'var(--green)', width: `${(k.offered / smax) * 100}%`, minWidth: k.offered ? 6 : 0 }} />
              <div style={{ height: 8, borderRadius: 8, background: 'var(--lilac)', width: `${(k.wanted / smax) * 100}%`, minWidth: k.wanted ? 6 : 0 }} />
            </div>
            <span className="tiny muted" style={{ width: 40, textAlign: 'right' }}>{k.offered}/{k.wanted}</span>
          </div>
        )) : <p className="muted small">No skills yet.</p>}
      </div>
    </div>
  );
}

function UserCell({ u }) {
  return (
    <Link to={`/profile/${u._id}`} className="row gap-12" style={{ color: 'inherit', textDecoration: 'none' }}>
      <Avatar user={u} size={38} /><span><span className="strong">{u.name}</span><span className="small muted" style={{ display: 'block' }}>{u.email}</span></span>
    </Link>
  );
}

export default function Admin() {
  const { tab = '' } = useParams();
  const { toast, error } = useToast();
  const confirm = useConfirm();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [pending, setPending] = useState([]);
  const [reports, setReports] = useState([]);
  const [groups, setGroups] = useState([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');

  const loadStats = useCallback(() => api.get(`/api/admin/stats?tz=${encodeURIComponent(tz)}`).then(setStats).catch(error), [error]);
  const loadUsers = useCallback(() => api.get('/api/admin/users?' + new URLSearchParams({ q, filter })).then(setUsers).catch(error), [error, q, filter]);
  const loadPending = useCallback(() => api.get('/api/admin/users?filter=pending').then(setPending).catch(error), [error]);
  const loadReports = useCallback(() => api.get('/api/admin/reports').then(setReports).catch(error), [error]);
  const loadGroups = useCallback(() => api.get('/api/admin/groups').then(setGroups).catch(error), [error]);
  const reloadAll = () => { loadStats(); loadUsers(); loadPending(); loadReports(); loadGroups(); };
  useEffect(() => { loadStats(); loadPending(); loadReports(); loadGroups(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loadUsers(); }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (fn, msg, question, okLabel = 'Delete') => {
    if (question && !(await confirm.ask(question, okLabel))) return;
    try { await fn(); if (msg) toast(msg); reloadAll(); } catch (e) { error(e); }
  };
  const verify = (u) => act(() => api.post(`/api/admin/users/${u._id}/verify`), `${u.name} is verified.`);
  const setStatus = (u, status) => act(() => api.post(`/api/admin/users/${u._id}/status`, { status }), status === 'blocked' ? `${u.name} is suspended.` : `${u.name} is active again.`,
    status === 'blocked' ? `Suspend ${u.name}? They won't be able to sign in.` : null, 'Suspend');
  const remove = (u) => act(() => api.del(`/api/admin/users/${u._id}`), 'User deleted.', `Delete ${u.name} and everything they posted? This cannot be undone.`);

  if (!stats) return <Loading />;
  const open = reports.filter((r) => r.status === 'open');
  return (
    <div className="page">
      <PageHead eyebrow="Admin" title="Admin dashboard" sub={`${stats.totalUsers} students · ${stats.pendingVerification} waiting for verification · ${stats.openReports} open reports`}>
        <a className="btn btn-outline" href="/api/admin/export" download><Download size={18} />Export report (CSV)</a>
      </PageHead>
      <nav className="seg" aria-label="Admin sections" style={{ marginBottom: 24, flexWrap: 'wrap' }}>
        {TABS.map(([k, l]) => (
          <Link key={k} to={k ? `/admin/${k}` : '/admin'} className={tab === k ? 'active' : ''}>
            {l}{k === 'verify' && pending.length ? ` (${pending.length})` : ''}{k === 'reports' && open.length ? ` (${open.length})` : ''}
          </Link>
        ))}
      </nav>

      {tab === '' && (
        <div className="col gap-20">
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
            <Stat icon={Users} num={stats.totalUsers} label="Total students" tone="lilac" blob="blob-a" />
            <Stat icon={BadgeCheck} num={stats.verifiedUsers} label="Verified" tone="green" blob="blob-b" />
            <Stat icon={Hourglass} num={stats.pendingVerification} label="Awaiting approval" tone="orange" blob="blob-c" />
            <Stat icon={MessagesSquare} num={stats.activeGroups} label={`Active groups (of ${stats.totalGroups})`} tone="pink" blob="blob-a" />
            <Stat icon={CalendarCheck} num={stats.sessionsDone} label={`Sessions done · ${stats.sessionsUpcoming} upcoming`} tone="slate" blob="blob-b" />
            <Stat icon={Flag} num={stats.openReports} label="Open reports" tone="beige" blob="blob-c" />
          </div>
          <Charts s={stats} />
          <div className="grid-2">
            <div className="card col gap-12">
              <div className="row between"><h2 className="h2">Verify students</h2><Link to="/admin/verify" className="small">See all</Link></div>
              {pending.slice(0, 4).map((u) => (
                <div key={u._id} className="row between gap-12"><UserCell u={u} />
                  <button type="button" className="btn btn-sm btn-green" onClick={() => verify(u)}><Check size={16} />Approve</button></div>
              ))}
              {!pending.length && <p className="muted small">Everyone is verified.</p>}
            </div>
            <div className="card col gap-12">
              <div className="row between"><h2 className="h2">Reported users</h2><Link to="/admin/reports" className="small">See all</Link></div>
              {open.slice(0, 4).map((r) => (
                <div key={r._id} className="row between gap-12"><UserCell u={r.reported || {}} /><span className="pill bg-orange-soft ink-orange">{r.category || 'Report'}</span></div>
              ))}
              {!open.length && <p className="muted small">No open reports.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === 'verify' && (
        <div className="card col gap-12">
          <p className="muted">These students signed up but are not verified yet (they did not click the email link, or used a non-university email). Approve real students; delete fake accounts.</p>
          {pending.length ? pending.map((u) => (
            <div key={u._id} className="row between wrap gap-12" style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <UserCell u={u} />
              <span className="small muted">{[u.department, u.semester && `Semester ${u.semester}`].filter(Boolean).join(' · ') || '-'} · joined {timeAgo(u.createdAt)}</span>
              <span className="row gap-8">
                <button type="button" className="btn btn-sm btn-green" onClick={() => verify(u)}><Check size={16} />Approve</button>
                <button type="button" className="btn btn-sm btn-danger-soft" onClick={() => remove(u)}><X size={16} />Reject</button>
              </span>
            </div>
          )) : <Empty icon={BadgeCheck} text="Nobody is waiting. All students are verified." />}
        </div>
      )}

      {tab === 'reports' && (
        <div className="col gap-16">
          {reports.length ? reports.map((r) => (
            <div key={r._id} className="card card-sm col gap-12" style={{ opacity: r.status === 'open' ? 1 : .7 }}>
              <div className="row between wrap gap-12">
                <div className="row gap-12">
                  <UserCell u={r.reported || {}} />
                  {r.reported?.status === 'blocked' && <span className="pill bg-orange-soft ink-orange">suspended</span>}
                </div>
                <span className={`pill ${r.status === 'open' ? 'bg-yellow-soft ink-yellow' : r.status === 'resolved' ? 'bg-green-soft ink-green' : 'pill-beige'}`}>{r.status}</span>
              </div>
              <p><span className="strong">{r.category || 'Report'}</span>{r.reason ? ` · ${r.reason}` : ''}</p>
              <p className="small muted">Reported by {r.reporter?.name || 'deleted user'} · {timeAgo(r.createdAt)}</p>
              {r.status === 'open' && r.reported && (
                <div className="row wrap gap-8">
                  {r.reported.status !== 'blocked' && <button type="button" className="btn btn-sm btn-orange" onClick={() => act(async () => {
                    await api.post(`/api/admin/users/${r.reported._id}/status`, { status: 'blocked' });
                    await api.post(`/api/admin/reports/${r._id}`, { status: 'resolved' });
                  }, `${r.reported.name} is suspended.`, `Suspend ${r.reported.name}?`, 'Suspend')}>Suspend</button>}
                  <button type="button" className="btn btn-sm btn-lilac" onClick={() => act(async () => {
                    await api.post(`/api/admin/users/${r.reported._id}/warn`);
                    await api.post(`/api/admin/reports/${r._id}`, { status: 'resolved' });
                  }, 'Warning sent.')}><ShieldAlert size={16} />Warn</button>
                  <button type="button" className="btn btn-sm btn-soft" onClick={() => act(() => api.post(`/api/admin/reports/${r._id}`, { status: 'dismissed' }), 'Report dismissed.')}>Dismiss</button>
                </div>
              )}
            </div>
          )) : <div className="card"><Empty icon={Flag} text="No reports." /></div>}
        </div>
      )}

      {tab === 'users' && (
        <div className="card col gap-16">
          <div className="row wrap between gap-12">
            <form className="field-icon grow" style={{ maxWidth: 420 }} onSubmit={(e) => { e.preventDefault(); loadUsers(); }}>
              <Search size={20} /><input className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email, then press Enter" aria-label="Search users" />
            </form>
            <div className="seg on-field">
              {[['', 'All'], ['students', 'Students'], ['pending', 'Unverified'], ['blocked', 'Suspended']].map(([k, l]) => (
                <button key={k} type="button" className={filter === k ? 'active' : ''} onClick={() => setFilter(k)}>{l}</button>
              ))}
            </div>
          </div>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Student</th><th>Department</th><th>Rating</th><th>Reports</th><th>Status</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td><UserCell u={u} /></td>
                  <td className="small">{u.department || '-'}{u.semester ? ` · Sem ${u.semester}` : ''}</td>
                  <td className="small">{u.avgRating ? `★ ${u.avgRating} (${u.ratingCount})` : '-'}</td>
                  <td className="small">{u.reportCount || 0}{u.warnings ? ` · ${u.warnings} warning${u.warnings > 1 ? 's' : ''}` : ''}</td>
                  <td>{u.role === 'admin' ? <span className="pill pill-beige">admin</span>
                    : u.status === 'blocked' ? <span className="pill bg-orange-soft ink-orange">suspended</span>
                      : u.isVerified ? <span className="pill bg-green-soft ink-green">verified</span> : <span className="pill bg-yellow-soft ink-yellow">unverified</span>}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{u.role !== 'admin' && <span className="row gap-8" style={{ justifyContent: 'flex-end' }}>
                    {!u.isVerified && <button type="button" className="btn btn-sm btn-green" onClick={() => verify(u)}>Verify</button>}
                    <button type="button" className={`btn btn-sm ${u.status === 'blocked' ? 'btn-soft' : 'btn-orange'}`} onClick={() => setStatus(u, u.status === 'blocked' ? 'active' : 'blocked')}>{u.status === 'blocked' ? 'Unsuspend' : 'Suspend'}</button>
                    <button type="button" className="icon-btn" onClick={() => remove(u)} aria-label={`Delete ${u.name}`} title="Delete"><Trash2 size={18} /></button>
                  </span>}</td>
                </tr>
              ))}
              {!users.length && <tr><td colSpan={6} className="center muted">No users found.</td></tr>}
            </tbody>
          </table></div>
        </div>
      )}

      {tab === 'groups' && (
        <div className="card">
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Group</th><th>Creator</th><th>Members</th><th>Messages</th><th>Created</th><th /></tr></thead>
            <tbody>{groups.map((g) => (
              <tr key={g._id}>
                <td><Link to={`/groups/${g._id}`} className="strong">{g.name}</Link> {g.isSwap && <span className="pill bg-pink-soft ink-pink">swap</span>}</td>
                <td>{g.creator ? <span className="row gap-8"><Avatar user={g.creator} size={30} />{g.creator.name}</span> : '-'}</td>
                <td>{g.memberCount}</td><td>{g.messageCount}</td><td className="small">{fmtDate(g.createdAt)}</td>
                <td style={{ textAlign: 'right' }}><button type="button" className="icon-btn" aria-label={`Delete ${g.name}`} onClick={() => act(() => api.del(`/api/groups/${g._id}`), 'Group deleted.', `Delete "${g.name}" with its chat, notes and sessions?`)}><Trash2 size={18} /></button></td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
      {confirm.modal}
    </div>
  );
}
