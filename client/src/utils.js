export const initials = (name = '?') => name.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
export const firstName = (name = '') => name.split(' ')[0];

// Soft background + strong text for initials avatars (same tints as the design)
const TONES = [
  ['var(--green-soft)', 'var(--green-ink)'], ['var(--pink-soft)', 'var(--pink-ink)'], ['var(--lilac-soft)', 'var(--lilac-ink)'],
  ['var(--yellow-soft)', 'var(--yellow-ink)'], ['var(--slate-soft)', 'var(--slate-ink)'], ['var(--orange-soft)', 'var(--orange-ink)'],
];
const hash = (id = '') => [...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0);
export const toneFor = (id) => TONES[hash(id) % TONES.length];

// Colourful card backgrounds, picked by id so a group keeps its colour
export const CARD_TONES = ['lilac', 'pink', 'slate', 'orange', 'green', 'beige'];
export const cardTone = (id) => CARD_TONES[hash(id) % CARD_TONES.length];
export const SOFT_TONES = ['lilac', 'pink', 'green', 'orange', 'slate', 'yellow'];
export const softTone = (id) => SOFT_TONES[hash(id) % SOFT_TONES.length];

export const fmtDateTime = (d) => new Date(d).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const fmtDate = (d) => new Date(d).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtTime = (d) => new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const fmtDay = (d) => {
  const date = new Date(d); const today = new Date();
  const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return date.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
};
export const fmtWhen = (d) => `${fmtDay(d)}, ${fmtTime(d)}`;

export function timeAgo(d) {
  const sec = Math.max(1, (Date.now() - new Date(d).getTime()) / 1000);
  if (sec < 60) return 'just now';
  if (sec < 3600) return `${Math.floor(sec / 60)} min`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} h`;
  if (sec < 172800) return 'yesterday';
  return `${Math.floor(sec / 86400)} days`;
}
// "in 2 h", "in 3 days"
export function timeUntil(d) {
  const sec = (new Date(d).getTime() - Date.now()) / 1000;
  if (sec < 0) return 'now';
  if (sec < 3600) return `in ${Math.max(1, Math.round(sec / 60))} min`;
  if (sec < 86400) return `in ${Math.round(sec / 3600)} h`;
  return `in ${Math.round(sec / 86400)} days`;
}

export const sameId = (a, b) => String(a?._id ?? a) === String(b?._id ?? b);
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
