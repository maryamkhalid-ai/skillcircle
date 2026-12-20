// Dialogs used on several pages: send a swap request, report a user, rate a partner
import { useEffect, useState } from 'react';
import { Flag, Star, Trophy, Check } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { Arrow, Avatar, CloseButton, Modal } from './ui';
import { firstName, fmtDate } from '../utils';

// person: { _id, name, avatar, theirOffers? }  me: my profile (for my skills)
export function SwapRequestModal({ person, onClose, onSent }) {
  const { toast, error } = useToast();
  const [me, setMe] = useState(null);
  const [theirs, setTheirs] = useState(person?.theirOffers || null);
  useEffect(() => {
    if (!person) return;
    api.get('/api/users/me').then(setMe).catch(() => {});
    if (!person.theirOffers) api.get(`/api/users/${person._id}`).then((p) => setTheirs(p.skills.filter((s) => s.type === 'offer').map((s) => s.name))).catch(() => {});
  }, [person]);
  if (!person) return null;
  const myOffer = me?.skills.filter((s) => s.type === 'offer').map((s) => s.name) || [];
  const myWant = (me?.skills.filter((s) => s.type === 'want').map((s) => s.name) || []).map((x) => x.toLowerCase());
  const suggestWant = (theirs || []).find((s) => myWant.includes(s.toLowerCase())) || theirs?.[0] || '';
  const send = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget).entries());
    try { await api.post('/api/swaps', { ...d, toUser: person._id }); toast('Swap request sent!'); onSent?.(); onClose(); } catch (err) { error(err); }
  };
  return (
    <Modal show onClose={onClose} label="Send a swap request">
      <div className="row-top between">
        <div className="row gap-16"><Avatar user={person} size={60} /><div><p className="eyebrow">Skill swap</p><h2 className="h2" style={{ fontSize: 26 }}>Swap with {firstName(person.name)}</h2></div></div>
        <CloseButton onClick={onClose} />
      </div>
      {!me ? <p className="muted">Loading...</p> : (
        <form onSubmit={send} className="col gap-16" key={suggestWant}>
          <div className="grid-2" style={{ gap: 12 }}>
            <label><span className="label">You teach</span><input name="offerSkill" className="field" list="myOffer" defaultValue={myOffer[0] || ''} required /></label>
            <label><span className="label">You learn</span><input name="wantSkill" className="field" list="theirOffer" defaultValue={suggestWant} required /></label>
          </div>
          <datalist id="myOffer">{myOffer.map((s) => <option key={s} value={s} />)}</datalist>
          <datalist id="theirOffer">{(theirs || []).map((s) => <option key={s} value={s} />)}</datalist>
          <label><span className="label">How many sessions?</span>
            <select name="goalSessions" className="field" defaultValue="6">{[2, 4, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n} sessions</option>)}</select></label>
          <label><span className="label">Message</span><textarea name="message" className="field" rows={3} maxLength={500} placeholder="Hi! Can we do 1 hour each, twice a week?" /></label>
          <div className="row"><button type="button" className="btn btn-soft grow" onClick={onClose}>Cancel</button><button className="btn btn-orange grow">Send swap request <Arrow /></button></div>
        </form>
      )}
    </Modal>
  );
}

const REASONS = ['Fake profile or fake skills', 'No-show for sessions', 'Rude or harassing messages', 'Spam or something else'];
export function ReportModal({ person, onClose }) {
  const { toast, error } = useToast();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [block, setBlock] = useState(false);
  if (!person) return null;
  const send = async (e) => {
    e.preventDefault();
    try { const r = await api.post(`/api/users/${person._id}/report`, { category: reason, reason: details, block }); toast(r.message); onClose(); } catch (err) { error(err); }
  };
  return (
    <Modal show onClose={onClose} label="Report a user">
      <form onSubmit={send} className="col gap-16">
        <div className="row-top between">
          <div className="row gap-16"><span className="icon-circle lg bg-orange-soft ink-orange"><Flag size={24} /></span>
            <div><p className="eyebrow">Keep the circle safe</p><h2 className="h2" style={{ fontSize: 26 }}>Report {person.name}</h2></div></div>
          <CloseButton onClick={onClose} />
        </div>
        <p className="muted">Only admins see reports. {firstName(person.name)} won't know who sent it.</p>
        <div className="col gap-8" role="radiogroup">
          {REASONS.map((r) => (
            <label key={r} className={`radio-card ${reason === r ? 'selected' : ''}`}>
              <input type="radio" name="category" checked={reason === r} onChange={() => setReason(r)} />{r}
            </label>
          ))}
        </div>
        <label><span className="label">Tell us more (optional)</span><textarea className="field" rows={3} maxLength={450} value={details} onChange={(e) => setDetails(e.target.value)} /></label>
        <label className="check"><input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} />Also block this user</label>
        <div className="row"><button type="button" className="btn btn-soft grow" onClick={onClose}>Cancel</button><button className="btn btn-orange grow" style={{ flex: 1.5 }}>Send report</button></div>
      </form>
    </Modal>
  );
}

const TAGS = ['Explains clearly', 'Patient', 'On time', 'Good material'];
const WORDS = ['', 'Not great', 'Okay', 'Good', 'Really good', 'Amazing'];
// target: { sessionId, topic, sessionAt, durationMin, ratee }
export function RateModal({ target, onClose, onDone }) {
  const { toast, error } = useToast();
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState([]);
  const [review, setReview] = useState('');
  useEffect(() => { setStars(0); setTags([]); setReview(''); }, [target]);
  if (!target) return null;
  const submit = async (e) => {
    e.preventDefault();
    if (!stars) return toast('Pick 1 to 5 stars.', 'error');
    try {
      await api.post('/api/ratings', { sessionId: target.sessionId, rateeId: target.ratee._id, stars, tags, review });
      toast('Thanks for your review! +5 points'); onDone?.(); onClose();
    } catch (err) { error(err); }
  };
  const name = firstName(target.ratee.name);
  return (
    <Modal show onClose={onClose} label="Rate your partner">
      <form onSubmit={submit} className="col gap-16" id="rateForm">
        <div className="row-top between">
          <div className="row gap-16"><Avatar user={target.ratee} size={64} /><div><p className="eyebrow">Rate your partner</p><h2 className="h2" style={{ fontSize: 26 }}>How was your session with {name}?</h2></div></div>
          <CloseButton onClick={onClose} />
        </div>
        <p className="muted">{target.topic} · {fmtDate(target.sessionAt)}{target.durationMin ? ` · ${target.durationMin} min` : ''}</p>
        <div className="row center gap-8">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" className={`star-btn ${n <= stars ? 'on' : ''}`} onClick={() => setStars(n)} aria-label={`${n} stars`} data-star={n}>
              <Star size={28} fill={n <= stars ? 'currentColor' : 'none'} />
            </button>
          ))}
        </div>
        <p className="center strong ink-yellow" style={{ minHeight: 22 }}>{WORDS[stars]}</p>
        <div><span className="label">What went well?</span>
          <div className="row wrap gap-8">{TAGS.map((t) => {
            const on = tags.includes(t);
            return <button key={t} type="button" className={`chip-btn on-field ${on ? 'bg-green-soft ink-green' : ''}`} onClick={() => setTags(on ? tags.filter((x) => x !== t) : [...tags, t])}>{t}{on && <Check size={16} />}</button>;
          })}</div></div>
        <label><span className="label">Short review</span><textarea className="field" rows={3} maxLength={500} value={review} onChange={(e) => setReview(e.target.value)} placeholder="Clear examples and very patient." /></label>
        <p className="row small muted gap-8"><Trophy size={16} />{name}'s average rating on their profile updates. You earn 5 points.</p>
        <div className="row"><button type="button" className="btn btn-soft grow" onClick={onClose}>Skip</button><button className="btn grow" style={{ flex: 1.7 }}>Submit review <Arrow /></button></div>
      </form>
    </Modal>
  );
}
