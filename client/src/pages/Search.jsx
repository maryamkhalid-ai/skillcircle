// Search from the header: people (by name, skill, course, department) and study groups
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, Users, BadgeCheck } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { Avatar, Empty, Loading, PageHead } from '../components/ui';
import { cardTone, plural } from '../utils';

export default function Search() {
  const { error } = useToast();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [text, setText] = useState(q);
  const [res, setRes] = useState(null);
  useEffect(() => {
    setText(q);
    if (!q.trim()) { setRes({ people: [], groups: [] }); return; }
    setRes(null);
    api.get(`/api/users/search?q=${encodeURIComponent(q)}`).then(setRes).catch(error);
  }, [q, error]);

  return (
    <div className="page">
      <PageHead eyebrow="Search" title={q ? `Results for "${q}"` : 'Search SkillCircle'} />
      <form className="field-icon" style={{ maxWidth: 560, marginBottom: 24 }} onSubmit={(e) => { e.preventDefault(); setParams(text.trim() ? { q: text.trim() } : {}); }}>
        <SearchIcon size={20} />
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search people, skills, courses or groups" aria-label="Search" />
      </form>
      {!res ? <Loading /> : (
        <div className="layout-split">
          <section className="card col gap-12">
            <h2 className="h2">People <span className="muted small">{res.people.length}</span></h2>
            {res.people.length ? res.people.map((p) => {
              const hit = p.skills?.filter((s) => s.name.toLowerCase().includes(q.toLowerCase())).slice(0, 3) || [];
              return (
                <Link key={p._id} to={`/profile/${p._id}`} className="row gap-16 note-item" style={{ flexDirection: 'row', alignItems: 'center', textDecoration: 'none' }}>
                  <Avatar user={p} size={48} />
                  <span className="grow"><span className="strong row gap-4">{p.name}{p.isVerified && <BadgeCheck size={16} className="ink-green" aria-label="verified" />}</span>
                    <span className="small muted">{[p.department, p.semester && `Semester ${p.semester}`].filter(Boolean).join(' · ')}</span></span>
                  <span className="row wrap gap-4">{hit.map((s) => <span key={s.name} className={`pill ${s.type === 'offer' ? 'bg-green-soft ink-green' : 'bg-lilac-soft ink-lilac'}`}>{s.type === 'offer' ? 'Teaches' : 'Wants'} {s.name}</span>)}</span>
                </Link>
              );
            }) : <Empty icon={SearchIcon} text={q ? 'No people found.' : 'Type a name or a skill.'} />}
          </section>
          <section className="col gap-12">
            <h2 className="h2">Groups <span className="muted small">{res.groups.length}</span></h2>
            {res.groups.length ? res.groups.map((g) => (
              <Link key={g._id} to={`/groups/${g._id}`} className={`tile bg-${cardTone(g._id)}`} style={{ borderRadius: 30 }}>
                <span className="strong" style={{ fontSize: 18 }}>{g.name}</span>
                <span className="small">{[g.course, g.topic].filter(Boolean).join(' · ') || 'Study group'}</span>
                <span className="small row gap-4"><Users size={16} />{plural(g.memberCount, 'member')} of {g.maxMembers}</span>
              </Link>
            )) : <div className="card card-sm"><Empty icon={Users} text="No groups found." /></div>}
          </section>
        </div>
      )}
    </div>
  );
}
