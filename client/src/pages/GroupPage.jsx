// One group: live chat (Socket.IO), shared notes, sessions and members
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BookOpen, Bold, List, Code, Pencil, Trash2, LogOut, Plus, Lock, CalendarDays, Settings } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Arrow, Avatar, AvatarStack, CloseButton, Empty, Loading, Modal, formToObject, useConfirm } from '../components/ui';
import Chat from '../components/Chat';
import Markdown from '../components/Markdown';
import SessionCard from '../components/SessionCard';
import ScheduleForm from '../components/ScheduleForm';
import { CARD_TONES, fmtTime, fmtWhen, plural, sameId, softTone, timeAgo } from '../utils';

const NOTE_TONES = ['lilac', 'pink', 'yellow', 'green', 'slate', 'orange'];

function Notes({ groupId, user, isCreator }) {
  const [notes, setNotes] = useState(null);
  const [sel, setSel] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: '', content: '' });
  const { toast, error } = useToast();
  const confirm = useConfirm();
  const load = useCallback(() => api.get(`/api/groups/${groupId}/notes`).then((n) => { setNotes(n); return n; }).catch(error), [groupId, error]);
  useEffect(() => { load().then((n) => n?.[0] && setSel(n[0]._id)); }, [load]);
  const note = notes?.find((n) => n._id === sel);

  const startNew = () => { setSel(null); setDraft({ title: '', content: '' }); setEditing(true); };
  const startEdit = () => { setDraft({ title: note.title, content: note.content }); setEditing(true); };
  const wrap = (before, after = before) => {
    const ta = document.getElementById('noteText');
    const { selectionStart: a, selectionEnd: b } = ta;
    const v = draft.content;
    setDraft({ ...draft, content: v.slice(0, a) + before + (v.slice(a, b) || 'text') + after + v.slice(b) });
  };
  const save = async (e) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.content.trim()) return error(new Error('Add a title and some text.'));
    try {
      if (sel) await api.put(`/api/groups/${groupId}/notes/${sel}`, draft);
      else await api.post(`/api/groups/${groupId}/notes`, draft);
      const list = await load();
      if (!sel) setSel(list?.[0]?._id);
      setEditing(false); toast('Note saved.');
    } catch (err) { error(err); }
  };
  const remove = async () => {
    if (!(await confirm.ask('Delete this note?', 'Delete'))) return;
    try { await api.del(`/api/groups/${groupId}/notes/${sel}`); const l = await load(); setSel(l?.[0]?._id || null); setEditing(false); } catch (err) { error(err); }
  };

  if (!notes) return <Loading />;
  return (
    <div className="row-top wrap gap-16">
      <div className="col gap-8" style={{ flex: '1 1 220px', maxWidth: 280 }}>
        <button type="button" className="btn btn-green btn-block" onClick={startNew} id="newNoteBtn">New note <Arrow /></button>
        {notes.length === 0 && <p className="small muted">No notes yet. Share your first summary!</p>}
        {notes.map((n, i) => (
          <button key={n._id} type="button" className={`note-item bg-${NOTE_TONES[i % NOTE_TONES.length]}-soft ${sel === n._id && !editing ? 'active' : ''}`} onClick={() => { setSel(n._id); setEditing(false); }}>
            <span className="strong">{n.title}</span><span className="tiny muted">{(n.updatedBy || n.author)?.name} · {timeAgo(n.updatedAt)}</span>
          </button>
        ))}
      </div>
      <div style={{ flex: '3 1 360px', minWidth: 0 }}>
        {editing ? (
          <form onSubmit={save} className="col gap-16" id="noteForm">
            <div className="row between wrap gap-8">
              <span className="small muted">{sel ? 'Editing note' : 'New note'}</span>
              <div className="row gap-8">
                <button type="button" className="icon-btn sm" onClick={() => wrap('**')} aria-label="Bold"><Bold size={18} /></button>
                <button type="button" className="icon-btn sm" onClick={() => setDraft({ ...draft, content: `${draft.content}${draft.content && !draft.content.endsWith('\n') ? '\n' : ''}- ` })} aria-label="List"><List size={18} /></button>
                <button type="button" className="icon-btn sm" onClick={() => wrap('\n```\n', '\n```\n')} aria-label="Code block"><Code size={18} /></button>
              </div>
            </div>
            <input name="title" className="field" placeholder="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={200} style={{ fontSize: 22, fontWeight: 600 }} />
            <textarea id="noteText" name="content" className="field" rows={12} value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} placeholder="Write your note. **bold**, - list, 1. numbered list, ``` code ```" />
            <div className="row"><button className="btn">Save note <Arrow /></button><button type="button" className="btn btn-soft" onClick={() => setEditing(false)}>Cancel</button></div>
          </form>
        ) : note ? (
          <div className="col gap-16">
            <div className="row between wrap gap-8">
              <span className="small muted">{note.updatedBy ? `Edited by ${note.updatedBy.name}` : `By ${note.author?.name}`} · {fmtTime(note.updatedAt)} · saved</span>
              <div className="row gap-8">
                <button type="button" className="btn btn-sm" onClick={startEdit}><Pencil size={16} />Edit</button>
                {(sameId(note.author, user._id) || isCreator) && <button type="button" className="btn btn-sm btn-soft" onClick={remove}><Trash2 size={16} />Delete</button>}
              </div>
            </div>
            <h2 style={{ fontSize: 32, fontWeight: 600 }}>{note.title}</h2>
            <Markdown text={note.content} />
          </div>
        ) : <Empty icon={BookOpen} text="Pick a note or write a new one." />}
      </div>
      {confirm.modal}
    </div>
  );
}

function GroupSessions({ group, isCreator }) {
  const [list, setList] = useState(null);
  const { error } = useToast();
  const load = useCallback(() => api.get(`/api/sessions/group/${group._id}`).then(setList).catch(error), [group._id, error]);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="col gap-20">
      <div className="bg-field" style={{ borderRadius: 32, padding: 22 }}>
        <p className="h3" style={{ marginBottom: 12 }}>Schedule a session</p>
        <ScheduleForm groupId={group._id} onDone={load} />
      </div>
      {!list ? <Loading /> : list.length === 0 ? <Empty icon={CalendarDays} text="No sessions scheduled yet." />
        : <div className="grid-2">{list.map((s, i) => <SessionCard key={s._id} s={s} tone={CARD_TONES[i % 3 === 0 ? 4 : i % 3 === 1 ? 0 : 2]} isGroupCreator={isCreator} onChange={load} compact />)}</div>}
    </div>
  );
}

function Members({ group, online, isCreator, user, reload }) {
  const { error, toast } = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const removeMember = async (m) => {
    if (!(await confirm.ask(`Remove ${m.user.name} from the group?`, 'Remove'))) return;
    try { await api.del(`/api/groups/${group._id}/members/${m.user._id}`); reload(); } catch (e) { error(e); }
  };
  const answer = async (r, a) => { try { await api.post(`/api/groups/${group._id}/requests/${r.user._id}/${a}`); toast(a === 'approve' ? `${r.user.name} joined.` : 'Request declined.'); reload(); } catch (e) { error(e); } };
  return (
    <div className="col gap-16">
      {isCreator && group.requests?.length > 0 && (
        <div className="bg-yellow-soft col gap-8" style={{ borderRadius: 28, padding: 18 }}>
          <p className="strong">Join requests · {group.requests.length}</p>
          {group.requests.map((r) => (
            <div key={r.user._id} className="row wrap">
              <Avatar user={r.user} size={40} /><div className="grow"><p className="strong">{r.user.name}</p><p className="tiny muted">{[r.user.department, r.user.semester && `Semester ${r.user.semester}`].filter(Boolean).join(' · ')}</p></div>
              <button type="button" className="btn btn-sm btn-green" onClick={() => answer(r, 'approve')}>Approve</button>
              <button type="button" className="btn btn-sm btn-white" onClick={() => answer(r, 'reject')}>Reject</button>
            </div>
          ))}
        </div>
      )}
      {group.members.map((m) => {
        const on = online.includes(String(m.user._id));
        const me = sameId(m.user, user._id);
        return (
          <div key={m.user._id} className="row">
            <Avatar user={m.user} size={46} online={on} />
            <div className="grow"><button type="button" className="link-btn strong" style={{ color: 'var(--ink)', textDecoration: 'none' }} onClick={() => navigate(`/profile/${m.user._id}`)}>{m.user.name}{me ? ' (you)' : ''}</button>
              <p className={`small ${on ? 'ink-green' : 'muted'}`}>{on ? 'Online' : m.user.lastSeen ? `Last seen ${timeAgo(m.user.lastSeen)} ago` : 'Offline'}</p></div>
            {m.role === 'creator' ? <span className="pill pill-beige">Creator</span>
              : isCreator && !me && <button type="button" className="btn btn-sm btn-danger-soft" onClick={() => removeMember(m)}>Remove</button>}
          </div>
        );
      })}
      {confirm.modal}
    </div>
  );
}

export default function GroupPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'chat';
  const { user, socket } = useAuth();
  const { toast, error } = useToast();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [group, setGroup] = useState(null);
  const [mine, setMine] = useState([]);
  const [next, setNext] = useState(null);
  const [failed, setFailed] = useState('');
  const [online, setOnline] = useState([]);
  const [editOpen, setEditOpen] = useState(false);

  const load = useCallback(() => api.get(`/api/groups/${id}`).then(setGroup).catch((e) => setFailed(e.message)), [id]);
  useEffect(() => { setGroup(null); setFailed(''); load(); }, [load]);
  useEffect(() => { api.get('/api/groups?mine=1').then((g) => setMine(g.filter((x) => !x.isSwap))).catch(() => {}); }, [id]);
  useEffect(() => { if (group?.myRole || user.role === 'admin') api.get(`/api/sessions/group/${id}`).then((l) => setNext(l.filter((s) => s.status === 'scheduled').sort((a, b) => new Date(a.sessionAt) - new Date(b.sessionAt))[0] || null)).catch(() => {}); }, [id, group?.myRole, user.role]);
  // A swap room lives on the Swaps page
  useEffect(() => { if (group?.isSwap && group.swap && user.role !== 'admin') navigate(`/swaps?room=${group.swap._id}`, { replace: true }); }, [group, navigate]);

  const isMember = !!group?.myRole;
  useEffect(() => {
    if (!socket || !group || (!isMember && user.role !== 'admin')) return undefined;
    const join = () => socket.emit('join-group', id);
    const onPresence = (p) => { if (String(p.groupId) === String(id)) setOnline(p.online); };
    const onRemoved = (r) => { if (String(r.groupId) === String(id)) { error(new Error('You were removed from this group.')); navigate('/groups'); } };
    socket.on('connect', join);
    socket.on('presence', onPresence);
    socket.on('removed', onRemoved);
    if (socket.connected) join();
    return () => { socket.emit('leave-group', id); socket.off('connect', join); socket.off('presence', onPresence); socket.off('removed', onRemoved); };
  }, [socket, id, !!group, isMember]); // eslint-disable-line react-hooks/exhaustive-deps

  if (failed) return <div className="page"><div className="card"><Empty icon={Lock} text={failed}><Link className="btn btn-sm" to="/groups">Back to groups</Link></Empty></div></div>;
  if (!group) return <Loading />;
  if (!isMember && user.role !== 'admin') {
    const join = async () => { try { const r = await api.post(`/api/groups/${id}/join`); if (r.requested) toast('Request sent. The creator will approve it.'); load(); } catch (e) { error(e); } };
    return (
      <div className="page"><div className={`tile bg-${softTone(id)}-soft`} style={{ borderRadius: 48, padding: 48, alignItems: 'center', textAlign: 'center', gap: 16 }}>
        <span className="icon-circle lg bg-surface"><BookOpen size={26} /></span>
        <h1 className="display">{group.name}</h1>
        <p className="muted">{[group.course, group.topic, group.meets, plural(group.members.length, 'member')].filter(Boolean).join(' · ')}</p>
        {group.description && <p style={{ maxWidth: 560 }}>{group.description}</p>}
        <AvatarStack users={group.members.map((m) => m.user)} size={40} max={5} />
        {group.requested ? <span className="pill lg">Request sent · waiting for the creator</span>
          : <button type="button" className="btn btn-lg" onClick={join}>{group.joinPolicy === 'approval' ? 'Ask to join' : 'Join group'} <Arrow /></button>}
      </div></div>
    );
  }
  const isCreator = group.myRole === 'creator';
  const tone = softTone(group._id);
  const doAndGo = async (question, label, fn) => {
    if (!(await confirm.ask(question, label))) return;
    try { await fn(); navigate('/groups'); } catch (e) { error(e); }
  };
  const saveEdit = async (e) => {
    e.preventDefault();
    try { await api.put(`/api/groups/${id}`, formToObject(e)); setEditOpen(false); toast('Group updated.'); load(); } catch (err) { error(err); }
  };

  return (
    <div className="page">
      <div className="layout-group">
        <aside className="col gap-8">
          <p className="strong" style={{ padding: '0 8px' }}>My groups</p>
          {mine.map((g) => {
            const t = softTone(g._id);
            const active = g._id === id;
            return (
              <Link key={g._id} to={`/groups/${g._id}`} className="row plain-link" style={{ padding: 12, borderRadius: 32, background: active ? 'var(--surface)' : 'transparent' }}>
                <span className={`icon-circle bg-${t}`} style={{ width: 46, height: 46 }}><BookOpen size={20} color="#1C1C1E" /></span>
                <span className="grow" style={{ fontWeight: active ? 500 : 400 }}>{g.name}</span>
              </Link>
            );
          })}
          <Link to="/groups?create=1" className="btn btn-outline btn-block">New group <Arrow /></Link>
        </aside>

        <section className="card" style={{ padding: 26, gap: 18 }}>
          <div className="row between wrap gap-8">
            <div className="row gap-16">
              <span className={`icon-circle lg bg-${tone}`}><BookOpen size={24} color="#1C1C1E" /></span>
              <div><h1 style={{ fontSize: 26, fontWeight: 600 }}>{group.name}</h1>
                <p className="small ink-green row gap-4"><span className="unread-dot" style={{ background: 'var(--green)', width: 8, height: 8 }} /><span id="onlineCount">{online.length}</span> online · {plural(group.members.length, 'member')}{group.course ? ` · ${group.course}` : ''}</p></div>
            </div>
            <div className="row gap-8">
              {isCreator && <button type="button" className="icon-btn sm" onClick={() => setEditOpen(true)} aria-label="Edit group" title="Edit group"><Settings size={18} /></button>}
              {(isCreator || user.role === 'admin') && <button type="button" className="icon-btn sm danger" aria-label="Delete group" title="Delete group" onClick={() => doAndGo('Delete this group with all its chat, notes and sessions?', 'Delete', () => api.del(`/api/groups/${id}`))}><Trash2 size={18} /></button>}
            </div>
          </div>
          <div className="seg on-field" role="tablist" style={{ alignSelf: 'flex-start' }}>
            {[['chat', 'Chat'], ['notes', 'Notes'], ['sessions', 'Sessions'], ['members', 'Members']].map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} id={`tab-${k}`} className={tab === k ? 'active' : ''} onClick={() => setParams(k === 'chat' ? {} : { tab: k })}>{l}</button>
            ))}
          </div>
          {tab === 'chat' && <Chat groupId={id} socket={socket} user={user} online={online} />}
          {tab === 'notes' && <Notes groupId={id} user={user} isCreator={isCreator} />}
          {tab === 'sessions' && <GroupSessions group={group} isCreator={isCreator} />}
          {tab === 'members' && <Members group={group} online={online} isCreator={isCreator} user={user} reload={load} />}
        </section>

        <aside className="col gap-20">
          <div className="tile bg-slate" style={{ borderRadius: '90px 90px 40px 40px', padding: '40px 28px 28px', gap: 10 }}>
            {next ? <>
              <p className="strong">Next session</p>
              <p style={{ fontSize: 22, fontWeight: 500, lineHeight: 1.25 }}>{next.topic}</p>
              <p className="small">{fmtWhen(next.sessionAt)}{next.location ? ` · ${next.location}` : ''}</p>
              <div className="row between"><AvatarStack users={next.responses.filter((r) => r.response === 'accepted').map((r) => r.user)} size={32} max={4} /><span className="small">{next.acceptedCount} going</span></div>
            </> : <>
              <p className="strong">No session planned</p>
              <button type="button" className="btn btn-white btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setParams({ tab: 'sessions' })}><Plus size={16} />Plan one</button>
            </>}
          </div>
          <div className="card" style={{ gap: 12 }}>
            <div className="row between"><p className="h3">Members · {group.members.length}</p><button type="button" className="link-btn" onClick={() => setParams({ tab: 'members' })}>{isCreator ? 'Manage' : 'See all'}</button></div>
            {group.members.slice(0, 5).map((m) => {
              const on = online.includes(String(m.user._id));
              return (
                <div key={m.user._id} className="row">
                  <Avatar user={m.user} size={42} online={on} />
                  <div className="grow"><p className="strong">{m.user.name}{sameId(m.user, user._id) ? ' (you)' : ''}</p><p className={`small ${on ? 'ink-green' : 'muted'}`}>{on ? 'Online' : 'Offline'}</p></div>
                  {m.role === 'creator' && <span className="pill pill-beige">Creator</span>}
                </div>
              );
            })}
            {group.myRole === 'member' && <button type="button" className="btn btn-danger-soft btn-block btn-md" onClick={() => doAndGo('Leave this group?', 'Leave', () => api.post(`/api/groups/${id}/leave`))}><LogOut size={16} />Leave group</button>}
          </div>
        </aside>
      </div>

      <Modal show={editOpen} onClose={() => setEditOpen(false)} label="Edit group">
        <form onSubmit={saveEdit} className="col gap-16">
          <div className="row-top between"><div><p className="eyebrow">Settings</p><h2 className="h2">Edit group</h2></div><CloseButton onClick={() => setEditOpen(false)} /></div>
          <label><span className="label">Name</span><input name="name" className="field" required defaultValue={group.name} maxLength={120} /></label>
          <div className="grid-2" style={{ gap: 12 }}>
            <label><span className="label">Course</span><input name="course" className="field" defaultValue={group.course || ''} /></label>
            <label><span className="label">Topic</span><input name="topic" className="field" defaultValue={group.topic || ''} /></label>
            <label><span className="label">Max members</span><input name="maxMembers" type="number" min={2} max={50} className="field" defaultValue={group.maxMembers} /></label>
            <label><span className="label">Meets</span><input name="meets" className="field" defaultValue={group.meets || ''} /></label>
          </div>
          <label><span className="label">Description</span><textarea name="description" className="field" rows={3} defaultValue={group.description || ''} /></label>
          <div className="row gap-16"><label className="check"><input type="radio" name="joinPolicy" value="open" defaultChecked={group.joinPolicy !== 'approval'} />Anyone can join</label>
            <label className="check"><input type="radio" name="joinPolicy" value="approval" defaultChecked={group.joinPolicy === 'approval'} />I approve requests</label></div>
          <button className="btn btn-block">Save <Arrow /></button>
        </form>
      </Modal>
      {confirm.modal}
    </div>
  );
}
