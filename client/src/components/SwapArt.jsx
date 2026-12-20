// The "Skills Swap" illustration: two tilted cards with arrows (home page + How it works page)
import { Image, Code } from 'lucide-react';
import { Avatar } from './ui';

export default function SwapArt({ left, right }) {
  const L = left || { name: 'Ayesha', teaches: 'UI design', avatar: 'preset:artist', _id: 'l' };
  const R = right || { name: 'Ali', teaches: 'Python', avatar: 'preset:coder', _id: 'r' };
  return (
    <div className="swap-art" aria-hidden="true">
      <svg className="swap-arrow" style={{ left: '46%', top: '2%' }} width="110" height="50" viewBox="0 0 110 50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 40C24 6 72 0 100 22" /><path d="M88 24L101 23L98 10" />
      </svg>
      <div className="swap-card bg-pink" style={{ left: '4%', top: '12%', transform: 'rotate(-4deg)' }}>
        <span className="badge-ic bg-pink"><Image size={22} color="#1C1C1E" /></span>
        <Avatar user={L} size={130} title="" />
        <div className="name-pill"><div className="strong">{L.name}</div><div className="small">Teaches {L.teaches}</div></div>
      </div>
      <div className="swap-card bg-lilac" style={{ right: '4%', top: '26%', transform: 'rotate(3deg)' }}>
        <span className="badge-ic bg-lilac"><Code size={22} color="#1C1C1E" /></span>
        <Avatar user={R} size={130} title="" />
        <div className="name-pill"><div className="strong">{R.name}</div><div className="small">Teaches {R.teaches}</div></div>
      </div>
      <svg className="swap-arrow" style={{ left: '28%', bottom: '0%' }} width="110" height="50" viewBox="0 0 110 50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M104 8C88 42 40 50 10 30" /><path d="M22 26L9 29L14 41" />
      </svg>
    </div>
  );
}
