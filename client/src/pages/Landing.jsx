// Public home page
import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, Users, FileText, ArrowUpDown, CalendarDays, Star } from 'lucide-react';
import { Arrow, Avatar, DotRing, Logo } from '../components/ui';
import SwapArt from '../components/SwapArt';
import Footer from '../components/Footer';

const FEATURES = [
  [Sparkles, 'orange', 'Smart matching', 'A match score with clear reasons: same course, same topic, free time that overlaps, and skills that fit.'],
  [Users, 'lilac', 'Study groups', 'Create or search groups by course. Join or leave anytime; the creator can remove members.'],
  [FileText, 'green', 'Live chat and shared notes', 'Real-time group chat with typing and online status, plus notes every member can add and edit.'],
  [ArrowUpDown, 'pink', 'Skill swaps', 'Send a swap request. Once accepted, you two get a private swap room.'],
  [CalendarDays, 'slate', 'Sessions and reminders', 'Set a date, time and topic. Members accept or decline, get reminders and an .ics calendar file.'],
  [Star, 'yellow', 'Ratings, badges and trust', 'Reviews after each session, verified profiles, badges, a leaderboard and a report button.'],
];

export function GuestHeader() {
  return (
    <header className="site-header">
      <div className="bar">
        <Link to="/" className="brand"><Logo /></Link>
        <nav className="main-nav" aria-label="Main">
          <a href="/#how">How it works</a><a href="/#features">Features</a><Link to="/how-it-works">Skill swap</Link>
        </nav>
        <div className="header-tools">
          <Link to="/login" className="btn btn-soft btn-md">Sign in</Link>
          <Link to="/register" className="btn btn-md">Get started</Link>
        </div>
      </div>
    </header>
  );
}

export default function Landing() {
  return (
    <>
      <GuestHeader />
      <div className="page" style={{ gap: 64 }}>
        <section className="grid-2" style={{ alignItems: 'center', paddingTop: 24 }}>
          <div className="col gap-24">
            <p className="eyebrow">Hello, future mentor</p>
            <h1 className="display-xl">Learn by<br />swapping<br />skills.</h1>
            <p className="muted" style={{ fontSize: 18, maxWidth: 500 }}>SkillCircle matches university students by course, topic, free time and skills. Find study groups, chat, share notes, and teach what you know to learn what you love.</p>
            <div className="row wrap">
              <Link to="/register" className="btn btn-lg">Start now <Arrow /></Link>
              <Link to="/login" className="btn btn-outline btn-lg">Sign in</Link>
            </div>
            <p className="row small muted gap-8"><ShieldCheck size={16} /> Verified with your university email</p>
          </div>
          <div className="hero-tiles" aria-hidden="true">
            <div className="col gap-16">
              <div className="card card-sm" style={{ gap: 10 }}>
                <Avatar user={{ _id: 'ar', name: 'Ali Raza', avatar: 'preset:coder' }} size={40} />
                <span className="small muted">Ali</span><span className="strong">Teaching<br />Python basics</span>
                <span className="pill pill-beige" style={{ width: '100%' }}>5 / 10</span>
              </div>
              <div className="card card-sm" style={{ gap: 10 }}>
                <Avatar user={{ _id: 'ak', name: 'Ayesha', avatar: 'preset:artist' }} size={40} />
                <span className="small muted">Ayesha</span><span className="strong">Learning<br />UI design</span>
                <span className="pill pill-beige" style={{ width: '100%' }}>9 / 15</span>
              </div>
            </div>
            <div className="tile bg-slate blob-b" style={{ padding: '30px 20px', minHeight: 330 }}>
              <span className="strong small">Courses</span><span className="small">Learning<br />Databases</span>
              <span className="small">2 / 10</span>
              <div className="divider" style={{ background: 'rgba(28,28,30,.18)' }} />
              <span className="strong small" style={{ textAlign: 'center' }}>React basics</span>
              <div className="row center"><DotRing value={77} size={100} /></div>
            </div>
            <div className="col gap-16">
              <div className="tile bg-orange blob-a" style={{ alignItems: 'flex-end', textAlign: 'right', padding: 24 }}>
                <span className="big-num" style={{ fontSize: 48 }}>5</span><span className="small">Students<br />in your circle</span>
              </div>
              <Link to="/register" className="btn btn-green btn-block">Add skills <Arrow /></Link>
              <div className="tile bg-beige small"><span className="tiny">Free forever</span>No fees. Just students helping students.</div>
            </div>
          </div>
        </section>

        <section id="how" className="card card-pad-lg grid-2" style={{ alignItems: 'center', borderRadius: 48 }}>
          <div className="col gap-20">
            <p className="eyebrow">How it works?</p>
            <h2 className="display" style={{ fontSize: 40 }}>Skills Swap</h2>
            <p className="muted" style={{ fontSize: 16, maxWidth: 440 }}>Learn together, inspire each other's growth. You teach Python, they teach design. No money changes hands.</p>
            <div className="col gap-16">
              {[['1', 'orange', 'Add your courses, free time and skills'], ['2', 'lilac', 'Get matched with study and swap partners'], ['3', 'green', 'Meet, learn, then rate each other']].map(([n, t, s]) => (
                <div key={n} className="row gap-16"><span className={`step-num bg-${t}-soft`}>{n}</span><span>{s}</span></div>
              ))}
            </div>
            <Link to="/register" className="btn btn-soft btn-lg" style={{ width: 'fit-content', minWidth: 220, justifyContent: 'space-between' }}>Start now <Arrow /></Link>
          </div>
          <SwapArt />
        </section>

        <section id="features" className="col gap-24">
          <div className="col gap-8"><p className="eyebrow">Features</p><h2 className="display" style={{ maxWidth: 560 }}>Everything a study circle needs, in one place</h2></div>
          <div className="grid-3">
            {FEATURES.map(([Icon, tone, title, text]) => (
              <div key={title} className="card card-sm">
                <span className={`icon-circle bg-${tone}-soft ink-${tone}`}><Icon size={22} /></span>
                <h3 className="h3">{title}</h3>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="tile bg-orange row wrap between" style={{ borderRadius: 48, padding: '44px 48px' }}>
          <div className="col gap-8"><h2 className="display" style={{ fontSize: 38 }}>Ready to find your circle?</h2><p>Make a profile in two minutes and see your first matches right away.</p></div>
          <div className="row wrap"><Link to="/register" className="btn btn-lg" style={{ background: '#1C1C1E', color: '#fff' }}>Create free account <Arrow /></Link><Link to="/login" className="btn btn-white btn-lg">Sign in</Link></div>
        </section>
      </div>
      <Footer />
    </>
  );
}
