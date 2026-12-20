// Schedule a study session (used on the Sessions page, group pages and swap rooms)
import { useState } from 'react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

const pad = (n) => String(n).padStart(2, '0');
const localDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function ScheduleForm({ groups, groupId, onDone, inline = true, defaultDate }) {
  const { toast, error } = useToast();
  const [remind, setRemind] = useState(true);
  const tomorrow = new Date(Date.now() + 864e5);
  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form).entries());
    const at = new Date(`${d.date}T${d.time}`); // the browser's local time
    if (isNaN(at)) return error(new Error('Pick a date and time.'));
    try {
      await api.post('/api/sessions', { groupId: groupId || d.groupId, topic: d.topic, location: d.location, durationMin: Number(d.durationMin), sessionAt: at.toISOString(), remind });
      form.reset(); toast('Session scheduled. Members were notified.'); onDone?.();
    } catch (err) { error(err); }
  };
  const cols = inline ? 'repeat(auto-fit, minmax(170px, 1fr))' : '1fr';
  return (
    <form onSubmit={submit} className="col gap-16" id="sessionForm">
      <div className="grid" style={{ gridTemplateColumns: cols, gap: 14 }}>
        <label><span className="label">Topic</span><input name="topic" className="field" required maxLength={200} placeholder="Normalization practice" /></label>
        {!groupId && <label><span className="label">Group</span>
          <select name="groupId" className="field" required defaultValue="">{[<option key="" value="" disabled>Choose a group</option>, ...(groups || []).map((g) => <option key={g._id} value={g._id}>{g.isSwap ? g.name.replace('Swap: ', 'Swap room: ') : g.name}</option>)]}</select></label>}
        <label><span className="label">Date</span><input name="date" type="date" className="field" required min={localDate(new Date())} defaultValue={defaultDate || localDate(tomorrow)} /></label>
        <label><span className="label">Time</span><input name="time" type="time" className="field" required defaultValue="16:00" /></label>
        <label><span className="label">Length</span><select name="durationMin" className="field" defaultValue="60">{[30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m} min</option>)}</select></label>
        <label><span className="label">Place or link</span><input name="location" className="field" maxLength={255} placeholder="Library room 3" /></label>
      </div>
      <div className="row between wrap">
        <label className="check"><input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} />Remind members 1 hour before by email and in the bell</label>
        <button className="btn btn-green btn-lg">Send invite to group</button>
      </div>
    </form>
  );
}
