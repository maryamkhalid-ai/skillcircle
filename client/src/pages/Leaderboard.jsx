// Leaderboard: points this month or all time, podium for the top 3, and my badges
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Empty, Loading, PageHead } from '../components/ui';
import BadgeIcon from '../components/BadgeIcon';
import { firstName, sameId } from '../utils';

const PODIUM = [ // shown in the order 2nd, 1st, 3rd
  { i: 1, tone: 'lilac', h: 150 }, { i: 0, tone: 'orange', h: 200 }, { i: 2, tone: 'green', h: 115 },
];

function Line({ r, rank, me }) {
  return (
    <Link to={`/profile/${r._id}`} className={`row gap-16 ${me ? 'bg-orange-soft' : ''}`} style={{ padding: '12px 16px', borderRadius: 24, color: 'inherit', textDecoration: 'none' }}>
      <span className="strong" style={{ width: 28, textAlign: 'center' }}>{rank}</span>
      <Avatar user={r} size={44} />
      <span className="grow"><span className="strong">{r.name}{me ? ' (you)' : ''}</span>
        <span className="small muted" style={{ display: 'block' }}>{r.taught} taught · {r.joined} joined · {r.reviews} reviews{r.avgRating ? ` · ★ ${r.avgRating}` : ''}</span></span>
      <span className="pill pill-white strong">{r.points} pts</span>
    </Link>
  );
}

export default function Leaderboard() {
  const { user } = useAuth();
  const { error } = useToast();
  const [period, setPeriod] = useState('month');
  const [data, setData] = useState(null);
  useEffect(() => { setData(null); api.get(`/api/matches/leaderboard?period=${period}`).then(setData).catch(error); }, [period, error]);

  const seg = (
    <div className="seg" role="tablist">
      {[['month', 'This month'], ['all', 'All time']].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={period === k} className={period === k ? 'active' : ''} onClick={() => setPeriod(k)}>{l}</button>)}
    </div>
  );
  if (!data) return <div className="page"><PageHead eyebrow="Top helpers" title="Leaderboard">{seg}</PageHead><Loading /></div>;
  const rows = data.rows.filter((r) => r.points > 0);
  const top = rows.slice(0, 3);
  const rest = rows.slice(3);
  const mine = data.rows.find((r) => sameId(r, user._id));
  const P = data.points;

  return (
    <div className="page">
      <PageHead eyebrow="Top helpers" title="Leaderboard" sub={`${P.taught} points for each session you teach, ${P.joined} for each one you join, ${P.review} for each review you write.`}>{seg}</PageHead>
      <div className="layout-split">
        <div className="card col gap-20">
          {top.length ? (
            <div className="podium" id="podium">
              {PODIUM.map(({ i, tone, h }) => {
                const r = top[i];
                if (!r) return <div key={i} />;
                return (
                  <Link key={r._id} to={`/profile/${r._id}`} className="col" style={{ alignItems: 'center', gap: 10, color: 'inherit', textDecoration: 'none' }}>
                    <Avatar user={r} size={i === 0 ? 84 : 68} />
                    <span className="strong center">{firstName(r.name)}</span>
                    <span className="small muted">{r.points} pts</span>
                    <div className={`block bg-${tone}`} style={{ height: h, width: '100%' }}>{i + 1}</div>
                  </Link>
                );
              })}
            </div>
          ) : <Empty icon={Trophy} text={period === 'month' ? 'No points yet this month. Teach or join a session to be first!' : 'No points yet.'} />}
          {rest.length > 0 && <div className="col gap-4">{rest.map((r, k) => <Line key={r._id} r={r} rank={k + 4} me={sameId(r, user._id)} />)}</div>}
          {user.role === 'student' && data.myRank > 0 && (data.myRank > rows.length || !mine?.points) && (
            <p className="small muted center">You are #{data.myRank}. Join or teach a session to climb up.</p>
          )}
        </div>

        <div className="col gap-20">
          {user.role === 'student' && (
            <div className="tile bg-lilac blob-a" style={{ padding: 30, minHeight: 180, justifyContent: 'space-between' }}>
              <Trophy size={28} />
              <div><div style={{ fontSize: 64, fontWeight: 300, lineHeight: 1 }}>{mine ? mine.points : 0}</div><p>your points {period === 'month' ? 'this month' : 'all time'}{data.myRank ? ` · rank #${data.myRank}` : ''}</p></div>
            </div>
          )}
          {data.badges.length > 0 && (
            <div className="card col gap-16">
              <div className="row between"><h2 className="h2">Your badges</h2><span className="pill pill-beige">{data.badges.filter((b) => b.earned).length}/{data.badges.length}</span></div>
              <div className="grid-2" style={{ gap: 12 }}>
                {data.badges.map((b) => (
                  <div key={b.key} className={`badge-card ${b.earned ? 'bg-field' : 'locked'}`} title={b.desc}>
                    <BadgeIcon badge={b} size={48} />
                    <span className="strong">{b.name}</span>
                    <span className="tiny muted">{b.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
