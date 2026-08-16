import { ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { useFamily } from '@/context/FamilyContext';
import { TaskCard } from '@/components/task/TaskCard';
import { Modal } from '@/components/ui/Modal';
import { TaskForm } from '@/components/task/TaskForm';
import { EventForm } from '@/components/event/EventForm';
import { ApprovalForm } from '@/components/approval/ApprovalForm';
import { EmptyState } from '@/components/ui/EmptyState';
import { Avatar } from '@/components/ui/Avatar';
import { Confetti } from '@/components/ui/Confetti';
import { colorOf, PRIORITY_META } from '@/lib/colors';
import { longHebrewDate, todayISO, dayLabel } from '@/lib/date';
import type { TabId } from '@/lib/nav';
import type { Task, FamilyEvent, FamilyMember } from '@/lib/types';

interface Props {
  onNavigate: (t: TabId) => void;
}

export function TodayScreen({ onNavigate }: Props) {
  const { family, me, members, tasks, events, approvals, goal } = useFamily();
  const [quickSheet, setQuickSheet] = useState<'task' | 'event' | 'approval' | null>(null);
  const [openTask, setOpenTask] = useState<Task | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  if (!family || !me) return null;

  const today = todayISO();
  const greeting = hourGreeting();
  const fc = colorOf(family.color);

  const urgent = tasks
    .filter((t) => t.status !== 'completed' && t.status !== 'cancelled')
    .filter((t) => t.priority === 'critical' || t.priority === 'high' || (t.due_date && t.due_date <= today))
    .slice(0, 4);

  const myTasks = tasks
    .filter((t) => t.assigned_to === me.id && t.status !== 'completed' && t.status !== 'cancelled')
    .slice(0, 5);

  const todayEvents = events.filter((e) => e.event_date === today);
  const pendingApprovals = approvals.filter(
    (a) => a.status === 'pending' && (me.is_guardian || a.requester_user_id === me.user_id),
  );

  const isNewFamily = tasks.length === 0 && events.length === 0 && members.length <= 1;
  const hasNothing = urgent.length === 0 && myTasks.length === 0 && todayEvents.length === 0 && pendingApprovals.length === 0;

  return (
    <div className="space-y-6 pb-4">
      <Confetti active={celebrate} count={30} />

      {/* Warm family header */}
      <header className="relative overflow-hidden rounded-3xl p-5" style={{ background: `linear-gradient(135deg, ${fc.soft}, ${fc.soft}60)` }}>
        <div className="absolute -top-8 -left-8 h-28 w-28 rounded-full opacity-15" style={{ background: fc.hex }} />
        <div className="relative flex items-center gap-3">
          <div
            className="grid h-12 w-12 place-items-center rounded-2xl text-white font-bold text-lg shrink-0 shadow-soft"
            style={{ background: fc.hex }}
          >
            {family.emoji ?? family.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-ink truncate">{family.name}</h1>
            <p className="text-sm text-ink-soft">{longHebrewDate()}</p>
          </div>
        </div>
        <p className="relative mt-3 text-sm font-medium" style={{ color: fc.text }}>
          {greeting}, {me.name} 💛
        </p>
      </header>

      {/* New family welcome */}
      {isNewFamily && (
        <div className="rounded-3xl bg-surface shadow-soft p-6 animate-slide-up">
          <div className="text-center mb-5">
            <div className="text-4xl mb-2">👋</div>
            <h2 className="text-lg font-bold text-ink">שלום, {family.name}</h2>
            <p className="text-sm text-ink-soft mt-1">ברוכים הבאים לבית החדש שלכם.</p>
          </div>
          <div className="space-y-2.5">
            <WelcomeAction emoji="👨‍👩‍👧" title="הזמינו את המשפחה" desc="הוסיפו את כולם לבית המשותף" onClick={() => onNavigate('family')} accent="coral" />
            <WelcomeAction emoji="📝" title="צרו משימה ראשונה" desc="מה צריך לקרות היום?" onClick={() => setQuickSheet('task')} accent="sky" />
            <WelcomeAction emoji="📅" title="הוסיפו אירוע ראשון" desc="חוג, ביקור או ארוחה משפחתית" onClick={() => setQuickSheet('event')} accent="mint" />
          </div>
          <p className="text-center text-xs text-ink-faint mt-4">✨ אפשר גם לספר ל-AI מה קורה</p>
        </div>
      )}

      {/* Calm empty state for existing families */}
      {!isNewFamily && hasNothing && (
        <div className="rounded-3xl bg-surface shadow-soft p-6">
          <EmptyState
            emoji="😌"
            title="הכול רגוע כרגע"
            subtitle="אין משימות דחופות להיום. רוצים להוסיף משהו?"
            actions={
              <>
                <button onClick={() => setQuickSheet('task')} className="btn-coral">הוסף משהו</button>
                <button onClick={() => setQuickSheet('event')} className="btn-sky">הוסף אירוע</button>
              </>
            }
          />
        </div>
      )}

      {urgent.length > 0 && (
        <Section emoji="🔴" title="צריך לטפל עכשיו">
          <div className="space-y-2.5">
            {urgent.map((t) => <TaskCard key={t.id} task={t} onOpen={setOpenTask} />)}
          </div>
        </Section>
      )}

      {myTasks.length > 0 && (
        <Section emoji="📋" title="מה אני עושה היום" onMore={() => onNavigate('tasks')}>
          <div className="space-y-2.5">
            {myTasks.map((t) => <TaskCard key={t.id} task={t} onOpen={setOpenTask} />)}
          </div>
        </Section>
      )}

      {todayEvents.length > 0 && (
        <Section emoji="👨‍👩‍👧" title="היום במשפחה" onMore={() => onNavigate('events')}>
          <FamilyTimeline events={todayEvents} members={members} tasks={tasks} />
        </Section>
      )}

      {pendingApprovals.length > 0 && (
        <Section emoji="⏳" title="מחכים לאישור" onMore={() => onNavigate('tasks')}>
          <div className="space-y-2.5">
            {pendingApprovals.slice(0, 3).map((a) => (
              <ApprovalRow key={a.id} approval={a} onApprove={() => setCelebrate(true)} />
            ))}
          </div>
        </Section>
      )}

      {members.length > 1 && (
        <Section emoji="💛" title="המשפחה" onMore={() => onNavigate('family')}>
          <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1">
            {members.map((m) => {
              const count = tasks.filter((t) => t.assigned_to === m.id && t.status !== 'completed' && t.status !== 'cancelled').length;
              return (
                <button
                  key={m.id}
                  onClick={() => onNavigate('family')}
                  className="flex flex-col items-center gap-1.5 min-w-[68px] shrink-0"
                >
                  <Avatar name={m.name} color={m.color} size={50} />
                  <span className="text-xs font-medium text-ink truncate max-w-[68px]">{m.name}</span>
                  {count > 0 ? (
                    <span className="text-[10px] text-ink-soft">{count} משימות</span>
                  ) : (
                    <span className="text-[10px] text-ink-faint">פנוי</span>
                  )}
                </button>
              );
            })}
          </div>
        </Section>
      )}

      {goal && <GoalCard onComplete={() => setCelebrate(true)} />}

      {/* Modals */}
      <Modal open={quickSheet === 'task'} onClose={() => setQuickSheet(null)} title="משימה חדשה">
        <TaskForm onDone={() => setQuickSheet(null)} />
      </Modal>
      <Modal open={quickSheet === 'event'} onClose={() => setQuickSheet(null)} title="אירוע חדש">
        <EventForm onDone={() => setQuickSheet(null)} />
      </Modal>
      <Modal open={quickSheet === 'approval'} onClose={() => setQuickSheet(null)} title="בקשת אישור">
        <ApprovalForm onDone={() => setQuickSheet(null)} />
      </Modal>
      <Modal open={!!openTask} onClose={() => setOpenTask(null)} title="פרטי משימה">
        {openTask && <TaskDetail task={openTask} />}
      </Modal>
    </div>
  );
}

function WelcomeAction({ emoji, title, desc, onClick, accent }: { emoji: string; title: string; desc: string; onClick: () => void; accent: string }) {
  const c = colorOf(accent);
  return (
    <button
      onClick={onClick}
      className="w-full text-right flex items-center gap-3 rounded-2xl bg-cream p-4 hover:bg-black/5 transition active:scale-[0.99]"
    >
      <span className="grid h-11 w-11 place-items-center rounded-xl text-xl shrink-0" style={{ background: c.soft }}>
        {emoji}
      </span>
      <div className="flex-1">
        <div className="font-semibold text-ink">{title}</div>
        <div className="text-xs text-ink-soft">{desc}</div>
      </div>
      <ChevronLeft size={18} className="text-ink-faint" />
    </button>
  );
}

function Section({ emoji, title, onMore, children }: { emoji: string; title: string; onMore?: () => void; children: React.ReactNode }) {
  return (
    <section className="animate-slide-up">
      <div className="flex items-center justify-between mb-2.5 px-1">
        <h2 className="flex items-center gap-2 text-sm font-bold text-ink-soft">
          <span>{emoji}</span>
          {title}
        </h2>
        {onMore && (
          <button onClick={onMore} className="flex items-center gap-0.5 text-xs text-coral hover:text-coral-dark transition">
            הכל
            <ChevronLeft size={14} />
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function FamilyTimeline({ events, members, tasks }: { events: FamilyEvent[]; members: FamilyMember[]; tasks: Task[] }) {
  // Build timeline items from events + completed tasks today
  const items: { time: string; label: string; emoji: string; member?: FamilyMember }[] = [];

  for (const e of events) {
    if (e.start_time) {
      const participant = members.find((m) => e.participants?.includes(m.id));
      items.push({ time: e.start_time, label: e.title, emoji: '📅', member: participant });
    } else {
      items.push({ time: '—', label: e.title, emoji: '📅' });
    }
  }

  // Add today's completed tasks
  const today = todayISO();
  for (const t of tasks) {
    if (t.status === 'completed' && t.due_date === today && t.due_time) {
      const assignee = members.find((m) => m.id === t.assigned_to);
      items.push({ time: t.due_time, label: t.title, emoji: '✅', member: assignee });
    }
  }

  items.sort((a, b) => a.time.localeCompare(b.time));

  if (items.length === 0) return null;

  return (
    <div className="relative pr-5">
      {/* Vertical line */}
      <div className="absolute top-2 bottom-2 right-2 w-0.5 bg-black/8" />
      <div className="space-y-3">
        {items.map((item, i) => {
          const c = item.member ? colorOf(item.member.color) : null;
          return (
            <div key={i} className="relative flex items-start gap-3 animate-slide-up" style={{ animationDelay: `${i * 50}ms` }}>
              {/* Dot on the line */}
              <div
                className="absolute right-0 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-surface z-10"
                style={{ background: c?.hex ?? '#A69F96' }}
              />
              <div className="flex-1 mr-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-bold text-ink tabular-nums">{item.time}</span>
                  {item.member && (
                    <span className="text-xs font-medium" style={{ color: c!.text }}>{item.member.name}</span>
                  )}
                </div>
                <p className="text-sm text-ink mt-0.5">{item.emoji} {item.label}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ApprovalRow({ approval, onApprove }: { approval: { id: string; title: string; status: string; requester_user_id: string }; onApprove: () => void }) {
  const { members, me, reloadApprovals, logActivity } = useFamily();
  const requester = members.find((m) => m.user_id === approval.requester_user_id);
  const [busy, setBusy] = useState(false);
  const canApprove = me?.is_guardian && approval.requester_user_id !== me?.user_id;

  async function resolve(status: 'approved' | 'rejected') {
    setBusy(true);
    const { supabase } = await import('@/lib/supabase');
    await supabase.from('approvals').update({
      status,
      approver_user_id: me?.user_id,
      approver_member_id: me?.id,
      resolved_at: new Date().toISOString(),
    }).eq('id', approval.id);
    await reloadApprovals();
    await logActivity(`${me?.name} ${status === 'approved' ? 'אישר' : 'דחה'} בקשה: ${approval.title}`, `approval_${status}`);
    setBusy(false);
    if (status === 'approved') onApprove();
  }

  return (
    <div className="rounded-2xl bg-surface shadow-soft p-4">
      <div className="flex items-center gap-2 mb-2">
        {requester && <Avatar name={requester.name} color={requester.color} size={28} />}
        <span className="text-sm font-medium text-ink">{requester?.name ?? 'מישהו'} מבקש</span>
      </div>
      <p className="text-sm text-ink mb-3">{approval.title}</p>
      {canApprove ? (
        <div className="flex gap-2">
          <button onClick={() => resolve('approved')} disabled={busy} className="flex-1 h-9 rounded-xl bg-mint text-white text-sm font-semibold hover:bg-mint-dark transition disabled:opacity-60">
            אישור
          </button>
          <button onClick={() => resolve('rejected')} disabled={busy} className="flex-1 h-9 rounded-xl bg-danger-light text-danger-dark text-sm font-semibold hover:bg-danger/20 transition disabled:opacity-60">
            דחייה
          </button>
        </div>
      ) : (
        <span className="text-xs text-ink-faint">ממתין לאישור הורה</span>
      )}
    </div>
  );
}

function GoalCard({ onComplete }: { onComplete: () => void }) {
  const { goal, me, reloadGoal } = useFamily();
  if (!goal) return null;
  const pct = Math.min(100, Math.round((goal.current_value / Math.max(1, goal.target)) * 100));
  const isComplete = goal.current_value >= goal.target;

  return (
    <section className="rounded-3xl bg-surface shadow-soft p-5 animate-slide-up relative overflow-hidden">
      {isComplete && <div className="absolute top-3 left-3 text-xs font-bold text-mint-dark bg-mint-light rounded-full px-2.5 py-1">🔥 איזה צוות!</div>}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">🎯</span>
        <h3 className="font-bold text-ink">{goal.title}</h3>
      </div>
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-2xl font-bold text-coral">{goal.current_value}</span>
        <span className="text-sm text-ink-soft">/ {goal.target}</span>
        {goal.reward && <span className="text-xs text-ink-faint mr-auto">פרס: {goal.reward}</span>}
      </div>
      <div className="h-2.5 rounded-full bg-cream overflow-hidden">
        <div className="h-full rounded-full bg-coral transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      {me?.is_guardian && (
        <div className="flex gap-2 mt-3">
          <GoalAdjust delta={+1} label="+1" />
          <GoalAdjust delta={+5} label="+5" />
          <GoalAdjust delta={-1} label="−1" />
        </div>
      )}
    </section>
  );

  function GoalAdjust({ delta, label }: { delta: number; label: string }) {
    const [busy, setBusy] = useState(false);
    async function adjust() {
      if (!goal) return;
      setBusy(true);
      const { supabase } = await import('@/lib/supabase');
      const newVal = Math.max(0, goal.current_value + delta);
      await supabase.from('family_goals').update({ current_value: newVal }).eq('id', goal.id);
      await reloadGoal();
      setBusy(false);
      if (newVal >= goal.target) onComplete();
    }
    return (
      <button onClick={adjust} disabled={busy} className="px-3 h-8 rounded-lg bg-cream text-sm font-medium text-ink-soft hover:bg-black/5 transition disabled:opacity-60">
        {label}
      </button>
    );
  }
}

function TaskDetail({ task }: { task: Task }) {
  const { memberById } = useFamily();
  const assignee = memberById(task.assigned_to);
  const prio = PRIORITY_META[task.priority];
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-ink">{task.title}</h3>
      {task.description && <p className="text-sm text-ink-soft">{task.description}</p>}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <Info label="אחראי" value={assignee?.name ?? '—'} />
        <Info label="עדיפות" value={prio.label} />
        <Info label="תאריך" value={task.due_date ? dayLabel(task.due_date) : '—'} />
        <Info label="שעה" value={task.due_time ?? '—'} />
        <Info label="נקודות" value={task.points ? `+${task.points}` : '—'} />
        <Info label="סטטוס" value={statusLabel(task.status)} />
      </div>
      {task.recurring && (
        <div className="rounded-xl bg-sky-light text-sky-dark text-sm px-4 py-2.5">
          חוזר: {recurringLabel(task.recurring.frequency)}
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-cream px-3 py-2">
      <div className="text-xs text-ink-faint">{label}</div>
      <div className="font-medium text-ink">{value}</div>
    </div>
  );
}

function statusLabel(s: string): string {
  return ({
    pending: 'ממתין', in_progress: 'בתהליך', completed: 'הושלם',
    waiting_for_approval: 'ממתין לאישור', overdue: 'באיחור', cancelled: 'בוטל',
  } as Record<string, string>)[s] ?? s;
}

function recurringLabel(f: string): string {
  return ({ daily: 'כל יום', weekdays: 'ימי חול', weekly: 'כל שבוע', monthly: 'כל חודש' } as Record<string, string>)[f] ?? f;
}

function hourGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'בוקר טוב';
  if (h < 17) return 'צהריים טובים';
  if (h < 20) return 'ערב טוב';
  return 'לילה טוב';
}
