// "How skill swap works": open to guests and logged-in students
import { Link } from 'react-router-dom';
import { Search, Send, MessageCircle, CalendarCheck, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GuestHeader } from './Landing';
import SwapArt from '../components/SwapArt';
import { Arrow } from '../components/ui';

const STEPS = [
  { icon: Search, tone: 'pink', title: 'Find a partner', text: 'Add skills you can teach and skills you want. Matches shows students whose skills fit yours, with a match % and why.' },
  { icon: Send, tone: 'lilac', title: 'Send a swap request', text: 'Pick what you teach and what you learn, and how many sessions. They accept or decline. Nothing is shared until they say yes.' },
  { icon: MessageCircle, tone: 'green', title: 'Meet in your swap room', text: 'A private room opens for the two of you: chat, plan sessions with reminders, and track progress, like 3 of 8 sessions done.' },
];

export default function SwapHow() {
  const { user } = useAuth();
  return (
    <>
      {!user && <GuestHeader />}
      <div className="page">
        <section className="card grid-2" style={{ alignItems: 'center', padding: 40, gap: 32 }}>
          <div className="col gap-20">
            <p className="eyebrow">Skills swap</p>
            <h1 className="display-xl" style={{ fontSize: 'clamp(44px, 6vw, 76px)' }}>Teach what you know. Learn what you need.</h1>
            <p className="muted" style={{ fontSize: 18 }}>A skill swap is a fair trade between two students. You teach one skill, your partner teaches one back. No money, just time and good notes.</p>
            <div className="row wrap">
              {user ? <Link to="/matches?tab=swap" className="btn btn-lg">Find a swap partner <Arrow /></Link>
                : <Link to="/register" className="btn btn-lg">Create your profile <Arrow /></Link>}
              {user && <Link to="/swaps" className="btn btn-outline btn-lg">My swaps</Link>}
            </div>
          </div>
          <SwapArt />
        </section>

        <section className="grid-3" style={{ marginTop: 24 }}>
          {STEPS.map((s, i) => (
            <div key={s.title} className={`tile bg-${s.tone} blob-${i === 1 ? 'b' : 'a'}`} style={{ padding: 32, gap: 14, minHeight: 280 }}>
              <div className="row between"><span className="step-num" style={{ background: "rgba(255,255,255,.75)", color: "#1C1C1E" }}>{i + 1}</span><s.icon size={28} /></div>
              <h2 style={{ fontSize: 28, fontWeight: 500 }}>{s.title}</h2>
              <p>{s.text}</p>
            </div>
          ))}
        </section>

        <section className="grid-2" style={{ marginTop: 24 }}>
          <div className="card row-top gap-16"><span className="icon-circle bg-green-soft ink-green"><CalendarCheck size={22} /></span>
            <div><h3 className="h3">Sessions count automatically</h3><p className="muted">When a session in your swap room is marked done, your progress ring moves and you both earn points on the leaderboard.</p></div></div>
          <div className="card row-top gap-16"><span className="icon-circle bg-yellow-soft ink-yellow"><Star size={22} /></span>
            <div><h3 className="h3">Rate each other</h3><p className="muted">After each session you can give stars and a short review. Good ratings help others trust you. Problems? Report or block from the room.</p></div></div>
        </section>
      </div>
    </>
  );
}
