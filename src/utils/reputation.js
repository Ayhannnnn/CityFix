import { FilePlus2, Flame, HeartHandshake, Wrench, ShieldCheck } from 'lucide-react';

// Display metadata only. Whether a badge is earned is decided by the
// database (get_user_reputation), never by the browser.
export const BADGES = [
  { key: 'first_report', icon: FilePlus2, tone: 'blue' },
  { key: 'active_citizen', icon: Flame, tone: 'orange' },
  { key: 'community_helper', icon: HeartHandshake, tone: 'green' },
  { key: 'problem_solver', icon: Wrench, tone: 'indigo' },
  { key: 'city_guardian', icon: ShieldCheck, tone: 'purple' },
];

export const POINT_RULES = [
  { action: 'report_validated', points: 10 },
  { action: 'report_resolved', points: 5 },
  { action: 'community_support', points: 5 },
];

export const LEVELS = ['newcomer', 'contributor', 'active', 'champion', 'legend'];

export function levelProgress(total, level) {
  if (!level || level.next == null) return 100;
  const span = level.next - level.min;
  return Math.max(0, Math.min(100, Math.round(((total - level.min) / span) * 100)));
}

// Votes per week for each level. Display only: the database enforces it
// (public.vote_allowance in 010_vote_allowance.sql).
export const VOTE_ALLOWANCE = { newcomer: 5, contributor: 10, active: 20, champion: 35, legend: 50 };
export const LEVEL_MIN_POINTS = { newcomer: 0, contributor: 30, active: 100, champion: 250, legend: 500 };
