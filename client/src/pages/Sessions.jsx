// Module 6 + 7: sessions calendar, sessions on the chosen day, rating partners, scheduling a new session
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Star, CalendarDays } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { Avatar, Empty, Loading, PageHead, Arrow } from '../components/ui';
import SessionCard from '../components/SessionCard';
import ScheduleForm from '../components/ScheduleForm';
import { RateModal } from '../components/Modals';
import { fmtDate, plural } from '../utils';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };

// Colour of a session's dot on the calendar
function dotColor(s) {
  if (s.status === 'completed') return 'var(--slate)';
  if (s.status === 'cancelled') return 'var(--beige)';
  if (s.group?.isSwap) return 'var(--pink)';
  if (s.myResponse === 'accepted') return 'var(--green)';
  return 'var(--orange)';
}

function Calendar({ sessions, selected, onSelect }) {
  const [month, setMonth] = useState(() => { const d = new Date(`${selected}T12:00`); d.setDate(1); return d; });
  const first = (month.getDay() + 6) % 7; // weeks start on Monday
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const byDay = useMemo(() => {
    const m = {};
    sessions.forEach((s) => { (m[dayKey(s.sessionAt)] ||= []).push(s); });
    return m;
  }, [sessions]);
  const shift = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const today = dayKey(new Date());
  return (
    <div className="card">
      <div className="row between" style={{ marginBottom: 14 }}>
        <h2 className="h2" style={{ fontSize: 26, fontWeight: 500 }}>{month.toLocaleString([], { month: 'long', year: 'numeric' })}</h2>
        <div className="row gap-8">
          <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={20} /></button>
          <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={20} /></button>
        </div>
      </div>
      <div className="cal" id="calendar">
        {DOW.map((d) => <div key={d} className="dow">{d}</div>)}
        {Array.from({ length: first }, (_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
          const k = dayKey(date);
          const items = byDay[k] || [];
          const cls = [k === selected ? 'selected' : '', k === today ? 'today' : ''].join(' ');
          return (
            <button key={k} type="button" className={cls} onClick={() => onSelect(k)} aria-label={`${fmtDate(date)}${items.length ? `, ${plural(items.length, 'session')}` : ''}`} aria-pressed={k === selected}>
              {i + 1}
              <span className="dots">{items.slice(0, 3).map((s) => <i key={s._id} style={{ background: dotColor(s) }} />)}</span>
            </button>
          );
        })}
      </div>
      <div className="legend" style={{ marginTop: 18 }}>
        <span><i style={{ background: 'var(--green)' }} />Going</span>
        <span><i style={{ background: 'var(--orange)' }} />Needs your reply</span>
        <span><i style={{ background: 'var(--pink)' }} />Skill swap</span>
        <span><i style={{ background: 'var(--slate)' }} />Done</span>
      </div>
    </div>
  );
}

export default function Sessions() {
  const { error } = useToast();
  const [data, setData] = useState(null);
  const [pending, setPending] = useState([]);
  const [groups, setGroups] = useState([]);
  const [rate, setRate] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = useCallback(() => Promise.all([api.get('/api/sessions'), api.get('/api/sessions?scope=past'), api.get('/api/ratings/pending')])
    .then(([upcoming, past, p]) => {
      setData({ upcoming, past }); setPending(p);
      // Start on the day of the next session, so the right side is not empty
      setSelected((cur) => cur || dayKey(upcoming[0]?.sessionAt || new Date()));
    }).catch(error), [error]);
  useEffect(() => {
    load();
    api.get('/api/groups?mine=1').then(setGroups).catch(() => {});
  }, [load]);

  if (!data || !selected) return <Loading />;
  const all = [...data.upcoming, ...data.past];
  const onDay = all.filter((s) => dayKey(s.sessionAt) === selected).sort((a, b) => new Date(a.sessionAt) - new Date(b.sessionAt));
  const next = data.upcoming.slice(0, 4);
  const p0 = pending[0];
  const todayKey = dayKey(new Date());

  return (
    <div className="page">
      <PageHead eyebrow="Plan your week" title="Sessions" sub={`${plural(data.upcoming.length, 'upcoming session')} · ${plural(data.past.filter((s) => s.status === 'completed').length, 'session')} done`}>
        <a className="btn btn-outline" href="/api/sessions/ics/all" download><Download size={18} />Export all (.ics)</a>
        <a className="btn btn-cta" href="#schedule">Schedule a session <Arrow /></a>
      </PageHead>

      <div className="layout-split">
        <Calendar sessions={all} selected={selected} onSelect={setSelected} />
        <div className="col gap-16">
          <div className="row between"><h2 className="h2">{selected === todayKey ? 'Today' : fmtDate(`${selected}T12:00`)}</h2><span className="muted small">{plural(onDay.length, 'session')}</span></div>
          {onDay.length ? onDay.map((s, i) => <SessionCard key={s._id} s={s} tone={['lilac', 'green', 'pink', 'slate'][i % 4]} onChange={load} compact />)
            : (
              <div className="card card-sm">
                <Empty icon={CalendarDays} text="Nothing on this day." />
                {next.length > 0 && <div className="col gap-8">
                  <span className="label">Coming up</span>
                  {next.map((s) => (
                    <button key={s._id} type="button" className="note-item bg-field" onClick={() => setSelected(dayKey(s.sessionAt))}>
                      <span className="strong">{s.topic}</span><span className="small muted">{fmtDate(s.sessionAt)} · {s.group?.name}</span>
                    </button>
                  ))}
                </div>}
              </div>
            )}

          {p0 && (
            <div className="tile bg-yellow-soft" style={{ borderRadius: 32 }} id="rate">
              <div className="row gap-16">
                <Avatar user={p0.ratee} size={52} />
                <div className="grow"><p className="strong">How was "{p0.topic}" with {p0.ratee.name}?</p><p className="small muted">{fmtDate(p0.sessionAt)}{pending.length > 1 ? ` · ${pending.length - 1} more to rate` : ''}</p></div>
              </div>
              <button type="button" className="btn btn-sm" style={{ alignSelf: 'flex-start' }} data-rate onClick={() => setRate(p0)}><Star size={16} />Rate {p0.ratee.name.split(' ')[0]}</button>
            </div>
          )}
        </div>
      </div>

      <section className="card" id="schedule" style={{ marginTop: 24 }}>
        <p className="eyebrow">New session</p>
        <h2 className="display" style={{ fontSize: 34, marginBottom: 18 }}>Schedule a session</h2>
        {groups.length ? <ScheduleForm key={selected} groups={groups} defaultDate={selected >= todayKey ? selected : undefined} onDone={load} />
          : <p className="muted">Join a study group or accept a skill swap first. Then you can plan sessions here.</p>}
      </section>

      {data.past.length > 0 && (
        <section style={{ marginTop: 24 }}>
          <h2 className="h2" style={{ marginBottom: 14 }}>Past sessions</h2>
          <div className="grid-auto">{data.past.slice(0, 6).map((s) => <SessionCard key={s._id} s={s} tone="beige" onChange={load} compact />)}</div>
        </section>
      )}
      <RateModal target={rate} onClose={() => setRate(null)} onDone={load} />
    </div>
  );
}
