import { Sparkles, Star, Trophy, Users, CalendarDays, FileText, ArrowUpDown, ShieldCheck } from 'lucide-react';

export const BADGE_LOOK = {
  'first-swap': [Sparkles, 'orange'], 'top-rated': [Star, 'yellow'], mentor: [Trophy, 'green'], 'group-starter': [Users, 'lilac'],
  'ten-sessions': [CalendarDays, 'slate'], 'note-master': [FileText, 'pink'], 'five-swaps': [ArrowUpDown, 'orange'], trusted: [ShieldCheck, 'green'],
};

export default function BadgeIcon({ badge, size = 56 }) {
  const [Icon, tone] = BADGE_LOOK[badge.key] || [Star, 'yellow'];
  return (
    <span className={`icon-circle ${badge.earned ? `bg-${tone}-soft ink-${tone}` : 'bg-field muted'}`} style={{ width: size, height: size, border: badge.earned ? 0 : '2px dashed var(--line)' }}>
      <Icon size={size * 0.42} />
    </span>
  );
}
