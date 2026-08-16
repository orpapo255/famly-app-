import type { Priority } from '@/lib/types';

export interface ColorStyle {
  hex: string;
  soft: string;
  text: string;
}

export const MEMBER_COLORS: Record<string, ColorStyle> = {
  coral: { hex: '#FF6F5E', soft: '#FFE4DC', text: '#E24B39' },
  blue: { hex: '#5B7CFA', soft: '#DEE7FF', text: '#3D5BD9' },
  grape: { hex: '#9A7BF0', soft: '#EBE2FF', text: '#7A56D9' },
  mint: { hex: '#3FCF8E', soft: '#D6F5E6', text: '#26A96C' },
  peach: { hex: '#FFA45B', soft: '#FFEAD6', text: '#E8822F' },
  sky: { hex: '#4DB2F5', soft: '#DCF0FF', text: '#2A8FD4' },
  amber: { hex: '#FFC531', soft: '#FFF3D1', text: '#C99400' },
  green: { hex: '#3FCF8E', soft: '#D6F5E6', text: '#26A96C' },
};

export const COLOR_OPTIONS = Object.keys(MEMBER_COLORS);

export function colorOf(color: string | null | undefined): ColorStyle {
  return MEMBER_COLORS[color || 'coral'] ?? MEMBER_COLORS.coral;
}

export const PRIORITY_META: Record<Priority, { label: string; hex: string; soft: string; text: string }> = {
  critical: { label: 'קריטי', hex: '#F0453E', soft: '#FFE0DE', text: '#CC2E28' },
  high: { label: 'גבוה', hex: '#FF9F1C', soft: '#FFEFD1', text: '#E08600' },
  normal: { label: 'רגיל', hex: '#4DB2F5', soft: '#DCF0FF', text: '#2A8FD4' },
  low: { label: 'נמוך', hex: '#A69F96', soft: '#EEEAE3', text: '#6B655E' },
};

export const ROLE_LABELS: Record<string, string> = {
  parent: 'הורה',
  guardian: 'אפוטרופוס',
  grandparent: 'סבא/סבתא',
  adult: 'בן משפחה בוגר',
  teen: 'נער/ה',
  child: 'ילד/ה',
  custom: 'אחר',
};

export const RELATIONSHIP_OPTIONS = [
  'בן', 'בת', 'בן זוג', 'בת זוג', 'אח', 'אחות', 'אבא', 'אמא', 'סבא', 'סבתא',
  'בן משפחה', 'אחר',
];

export const ROLE_GROUPS: { id: string; label: string; roles: string[]; emoji: string }[] = [
  { id: 'parents', label: 'הורים', roles: ['parent', 'guardian'], emoji: '👨‍👩‍👧' },
  { id: 'teens', label: 'בני נוער', roles: ['teen'], emoji: '🧑' },
  { id: 'children', label: 'ילדים', roles: ['child'], emoji: '👦' },
  { id: 'extended', label: 'משפחה מורחבת', roles: ['grandparent', 'adult', 'custom'], emoji: '👵' },
];

export const ROLE_EMOJI: Record<string, string> = {
  parent: '👩',
  guardian: '🧑',
  grandparent: '👵',
  adult: '👤',
  teen: '🧑',
  child: '👦',
  custom: '👤',
};

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] || '') + (parts[1][0] || '');
}
