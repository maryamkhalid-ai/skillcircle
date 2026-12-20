// Small reusable pieces used on every page
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PresetAvatar } from './avatars';
import { initials, toneFor } from '../utils';

// Logo: the orange + pink "S". The dark version is used in dark mode.
export function Logo({ height = 38 }) {
  const { theme } = useAuth();
  return <img src={theme === 'dark' ? '/brand/logo-full-dark.svg' : '/brand/logo-full.svg'} alt="SkillCircle" style={{ height }} />;
}
export function LogoMark({ size = 32 }) {
  const { theme } = useAuth();
  return <img src={theme === 'dark' ? '/brand/logo-mark-dark.svg' : '/brand/logo-mark.svg'} alt="" style={{ width: size, height: size }} />;
}

// The design's "double arrow" used on call-to-action buttons
export function Arrow({ size = 18 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9h14M3 15h14M15 5l5 7-5 7" />
    </svg>
  );
}

// Profile picture: uploaded photo, a built-in avatar, or coloured initials
export function Avatar({ user, size = 44, online = false, className = '', title }) {
  const u = user || {};
  const [bg, fg] = toneFor(u._id);
  const a = u.avatar || '';
  let inner;
  if (a.startsWith('photo:')) inner = <img src={`/api/users/${u._id}/photo?v=${a.slice(6)}`} alt={title || u.name || ''} loading="lazy" />;
  else if (a.startsWith('preset:')) inner = <PresetAvatar k={a.slice(7)} title={title || u.name} />;
  else inner = <span aria-hidden="true">{initials(u.name)}</span>;
  return (
    <span className={`av ${className}`} title={title ?? u.name} style={{ width: size, height: size, fontSize: Math.max(11, size * 0.34), background: a ? 'transparent' : bg, color: fg }}>
      <span className="av-inner">{inner}</span>
      {online && <span className="online" aria-label="online" />}
    </span>
  );
}

export function AvatarStack({ users = [], max = 3, size = 32, total }) {
  const shown = users.slice(0, max);
  const extra = (total ?? users.length) - shown.length;
  return (
    <span className="av-stack">
      {shown.map((u) => <Avatar key={u._id} user={u} size={size} />)}
      {extra > 0 && <span className="av av-more" style={{ width: size, height: size }}>+{extra}</span>}
    </span>
  );
}

export function Stars({ value, size }) {
  const n = Math.round(Number(value) || 0);
  return <span className="stars" style={size ? { fontSize: size } : undefined} aria-label={`${n} of 5 stars`}>{'★'.repeat(n)}<span style={{ opacity: .3 }}>{'★'.repeat(5 - n)}</span></span>;
}

// Dotted progress ring from the design (e.g. 77%)
export function DotRing({ value = 0, size = 128, dots = 24, color = '#1C1C1E', label, sub, fontSize }) {
  const r = size / 2 - 5;
  const on = Math.round((Math.min(100, Math.max(0, value)) / 100) * dots);
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg aria-hidden="true" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {Array.from({ length: dots }, (_, i) => {
          const a = (i / dots) * Math.PI * 2 - Math.PI / 2;
          return <circle key={i} cx={size / 2 + r * Math.cos(a)} cy={size / 2 + r * Math.sin(a)} r={size > 90 ? 2.5 : 1.8} fill={color} opacity={i < on ? 1 : .25} />;
        })}
      </svg>
      <div className="ring-label" style={{ color }}>
        <span style={{ fontSize: fontSize || size * 0.22, fontWeight: 300, lineHeight: 1 }}>{label ?? `${Math.round(value)}%`}</span>
        {sub && <span className="tiny" style={{ marginTop: 4 }}>{sub}</span>}
      </div>
    </div>
  );
}

// Solid score ring (match %)
export function ScoreRing({ value, size = 52 }) {
  return (
    <div className="score-ring" style={{ width: size, height: size, background: `conic-gradient(var(--ink) 0 ${value}%, var(--field) 0)` }}>
      <div style={{ width: size - 10, height: size - 10, fontSize: size * 0.25 }}>{value}%</div>
    </div>
  );
}

export function Empty({ icon: Icon, text, children }) {
  return (
    <div className="empty">
      {Icon && <div className="ic"><Icon size={26} /></div>}
      <p>{text}</p>
      {children}
    </div>
  );
}

export function Loading() {
  return <div className="spinner" role="status" aria-label="Loading" />;
}

// Rounded modal dialog. Closes on Escape and on a click outside the card.
export function Modal({ show, onClose, size = '', children, label }) {
  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [show, onClose]);
  if (!show) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal-card ${size}`} role="dialog" aria-modal="true" aria-label={label}>{children}</div>
    </div>
  );
}
export function CloseButton({ onClick }) {
  return <button type="button" className="icon-btn" onClick={onClick} aria-label="Close"><X size={20} /></button>;
}

// const confirm = useConfirm(); ... if (await confirm.ask('Delete?')) {...}; render {confirm.modal}
export function useConfirm() {
  const [state, setState] = useState(null);
  const ask = (message, okLabel = 'Yes', danger = true) => new Promise((resolve) => setState({ message, okLabel, danger, resolve }));
  const done = (v) => { state?.resolve(v); setState(null); };
  const modal = (
    <Modal show={!!state} onClose={() => done(false)} size="sm" label="Please confirm">
      <p className="h3">{state?.message}</p>
      <div className="row">
        <button type="button" className="btn btn-soft grow" onClick={() => done(false)}>Cancel</button>
        <button type="button" className={`btn grow ${state?.danger ? 'btn-orange' : ''}`} onClick={() => done(true)}>{state?.okLabel}</button>
      </div>
    </Modal>
  );
  return { ask, modal };
}

// Turns a <form> submit event into a plain object
export const formToObject = (e) => Object.fromEntries(new FormData(e.currentTarget).entries());

export function PageHead({ eyebrow, title, sub, children }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="display">{title}</h1>
        {sub && <p className="muted" style={{ fontSize: 16 }}>{sub}</p>}
      </div>
      {children && <div className="row wrap">{children}</div>}
    </div>
  );
}
