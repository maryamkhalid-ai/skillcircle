import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Search, Menu, User, Pencil, Moon, Sun, LogOut, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import { Avatar, Logo } from './ui';

const STUDENT_LINKS = [['/dashboard', 'Dashboard'], ['/matches', 'Matches'], ['/groups', 'Groups'], ['/sessions', 'Sessions'], ['/swaps', 'Swaps'], ['/leaderboard', 'Leaderboard']];
const ADMIN_LINKS = [['/admin', 'Overview'], ['/admin/users', 'Users'], ['/admin/reports', 'Reports'], ['/admin/groups', 'Groups']];

function UserMenu() {
  const { user, logout, theme, toggleTheme } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const go = (to) => { setOpen(false); navigate(to); };
  return (
    <div className="dropdown" ref={ref}>
      <button type="button" onClick={() => setOpen(!open)} aria-label="Account menu" aria-expanded={open} id="userMenu">
        <Avatar user={user} size={46} title="" />
      </button>
      {open && (
        <div className="dropdown-menu">
          <div className="who"><div className="strong">{user.name}</div><div className="small muted">{user.email}</div></div>
          {user.role !== 'admin' && <>
            <button type="button" onClick={() => go('/profile')}><User size={18} />My profile</button>
            <button type="button" onClick={() => go('/profile/edit')}><Pencil size={18} />Edit profile and avatar</button>
          </>}
          <button type="button" onClick={() => go('/notifications')}><Bell size={18} />Notifications</button>
          <button type="button" onClick={() => { toggleTheme(); setOpen(false); }}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
          <button type="button" onClick={() => go('/how-it-works')}><Info size={18} />How skill swap works</button>
          <button type="button" className="danger" onClick={async () => { setOpen(false); await logout(); navigate('/'); }}><LogOut size={18} />Log out</button>
        </div>
      )}
    </div>
  );
}

export default function NavBar() {
  const { user, unread } = useAuth();
  const { toast, error } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [location.pathname]);

  if (!user) return null; // guest pages (home, sign in, sign up) have their own header
  const links = user.role === 'admin' ? ADMIN_LINKS : STUDENT_LINKS;
  const resend = async () => { try { toast((await api.post('/api/auth/resend-verification')).message); } catch (e) { error(e); } };
  const search = (e) => { e.preventDefault(); if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`); };

  return (
    <>
      <header className="site-header">
        <div className="bar">
          <div className="row gap-8">
            <button type="button" className="icon-btn sm menu-toggle" onClick={() => setMenu(!menu)} aria-label="Menu"><Menu size={20} /></button>
            <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="brand">
              <Logo />{user.role === 'admin' && <span className="admin-tag">Admin</span>}
            </Link>
          </div>
          <nav className={`main-nav ${menu ? 'open' : ''}`} aria-label="Main">
            {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/admin'}>{label}</NavLink>)}
          </nav>
          <div className="header-tools">
            <form className="header-search" onSubmit={search} role="search">
              <Search size={18} aria-hidden="true" />
              <input placeholder="Search" aria-label="Search people, skills and groups" value={q} onChange={(e) => setQ(e.target.value)} />
            </form>
            <Link to="/notifications" className="icon-btn white bell" aria-label={`Notifications${unread ? `, ${unread} new` : ''}`} id="bell">
              <Bell size={20} />{unread > 0 && <span className="dot" id="bellCount" />}
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>
      {!user.isVerified && user.role !== 'admin' && (
        <div className="verify-banner">
          <div className="alert alert-warn">
            <span>Your profile is not verified yet, so you can't create or join groups or send swap requests. Use your university email link or wait for admin approval.{' '}
              <button type="button" className="link-btn" onClick={resend}>Resend email</button></span>
          </div>
        </div>
      )}
    </>
  );
}
