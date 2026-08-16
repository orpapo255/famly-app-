import { CalendarDays, CheckSquare, Home, Sparkles, Users } from 'lucide-react';
import type { ComponentType } from 'react';

export type TabId = 'today' | 'tasks' | 'family' | 'events' | 'ai';

export interface TabDef {
  id: TabId;
  label: string;
  icon: ComponentType<{ size?: number | string; className?: string }>;
}

export const TABS: TabDef[] = [
  { id: 'today', label: 'היום', icon: Home },
  { id: 'tasks', label: 'משימות', icon: CheckSquare },
  { id: 'family', label: 'משפחה', icon: Users },
  { id: 'events', label: 'אירועים', icon: CalendarDays },
  { id: 'ai', label: 'AI', icon: Sparkles },
];
