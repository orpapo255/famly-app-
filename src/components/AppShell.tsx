import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useFamily } from '@/context/FamilyContext';
import { useAuth } from '@/context/AuthContext';
import { TABS, type TabId } from '@/lib/nav';
import { TodayScreen } from '@/screens/TodayScreen';
import { TasksScreen } from '@/screens/TasksScreen';
import { EventsScreen } from '@/screens/EventsScreen';
import { FamilyScreen } from '@/screens/FamilyScreen';
import { AIScreen } from '@/screens/AIScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { QuickAdd } from '@/components/QuickAdd';
import { NotificationsPanel } from '@/components/NotificationsPanel';

export function AppShell() {
  const [tab, setTab] = useState<TabId>('today');
  const [showProfile, setShowProfile] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const { family, me, notifications, families, setFamilyId, familyId } = useFamily();
  const { signOut } = useAuth();

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-cream flex">
      {/* Desktop side nav */}
      <aside className="hidden sm:flex flex-col w-60 shrink-0 border-l border-black/5 bg-surface/50 backdrop-blur sticky top-0 h-screen p-4">
        <div className="flex items-center gap-2 mb-8 px-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-coral text-white">🏠</div>
          <span className="font-bold text-ink">Famly</span>
        </div>
        <nav className="flex flex-col gap-1 flex-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-3 h-11 px-3 rounded-xl text-sm font-medium transition ${
                  active ? 'bg-coral text-white shadow-soft' : 'text-ink-soft hover:bg-cream'
                }`}
              >
                <Icon size={18} />
                {t.label}
              </button>
            );
          })}
        </nav>
        <button onClick={() => setShowProfile(true)} className="flex items-center gap-3 h-11 px-3 rounded-xl text-sm text-ink-soft hover:bg-cream transition">
          <div className="grid h-7 w-7 place-items-center rounded-full bg-cream text-ink text-xs font-bold">
            {me?.name?.charAt(0) ?? '?'}
          </div>
          {me?.name ?? 'פרופיל'}
        </button>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="sm:hidden sticky top-0 z-20 bg-cream/80 backdrop-blur px-4 py-3 flex items-center gap-3">
          <button onClick={() => setShowProfile(true)} className="grid h-9 w-9 place-items-center rounded-full bg-surface shadow-soft text-xs font-bold text-ink">
            {me?.name?.charAt(0) ?? '?'}
          </button>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-ink text-sm truncate">{family?.name ?? 'Famly'}</p>
          </div>
          {families.length > 1 && (
            <select
              value={familyId ?? ''}
              onChange={(e) => setFamilyId(e.target.value)}
              className="h-8 rounded-full bg-surface shadow-soft px-2 text-xs text-ink-soft border-0 outline-none max-w-[100px]"
            >
              {families.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          )}
          <button onClick={() => setShowNotif(true)} className="relative grid h-9 w-9 place-items-center rounded-full bg-surface shadow-soft text-ink-soft">
            <Bell size={17} />
            {unread > 0 && <span className="absolute -top-0.5 -left-0.5 h-4 w-4 rounded-full bg-coral text-white text-[9px] grid place-items-center font-bold">{unread}</span>}
          </button>
        </header>

        {/* Desktop top bar */}
        <header className="hidden sm:flex sticky top-0 z-20 bg-cream/80 backdrop-blur px-6 py-3 items-center gap-4 border-b border-black/5">
          <h1 className="text-lg font-bold text-ink">{TABS.find((t) => t.id === tab)?.label}</h1>
          <div className="mr-auto flex items-center gap-3">
            {families.length > 1 && (
              <select
                value={familyId ?? ''}
                onChange={(e) => setFamilyId(e.target.value)}
                className="h-9 rounded-full bg-surface shadow-soft px-3 text-sm text-ink-soft border-0 outline-none"
              >
                {families.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            )}
            <button onClick={() => setShowNotif(true)} className="relative grid h-9 w-9 place-items-center rounded-full bg-surface shadow-soft text-ink-soft">
              <Bell size={17} />
              {unread > 0 && <span className="absolute -top-0.5 -left-0.5 h-4 w-4 rounded-full bg-coral text-white text-[9px] grid place-items-center font-bold">{unread}</span>}
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 px-4 sm:px-6 py-4 pb-28 sm:pb-8 max-w-3xl w-full mx-auto">
          {tab === 'today' && <TodayScreen onNavigate={setTab} />}
          {tab === 'tasks' && <TasksScreen />}
          {tab === 'family' && <FamilyScreen />}
          {tab === 'events' && <EventsScreen />}
          {tab === 'ai' && <AIScreen />}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur border-t border-black/5 px-2 py-1.5 flex justify-around">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-col items-center gap-0.5 py-1.5 px-2 rounded-xl transition ${
                active ? 'text-coral' : 'text-ink-faint'
              }`}
            >
              <Icon size={20} />
              <span className="text-[10px] font-medium">{t.label}</span>
            </button>
          );
        })}
      </nav>

      <QuickAdd onNavigate={setTab} />
      <NotificationsPanel open={showNotif} onClose={() => setShowNotif(false)} />

      {showProfile && (
        <div className="fixed inset-0 z-50 bg-cream overflow-y-auto animate-fade-in">
          <div className="max-w-md mx-auto px-4 py-6">
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => setShowProfile(false)} className="text-sm text-coral">חזרה</button>
              <button onClick={signOut} className="text-sm text-ink-faint">התנתק</button>
            </div>
            <ProfileScreen />
          </div>
        </div>
      )}
    </div>
  );
}
