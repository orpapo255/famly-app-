import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useFamily } from '@/context/FamilyContext';
import { TaskCard } from '@/components/task/TaskCard';
import { TaskForm } from '@/components/task/TaskForm';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Task } from '@/lib/types';

type Section = 'mine' | 'family' | 'approvals' | 'done';

export function TasksScreen() {
  const { tasks, me, members, approvals } = useFamily();
  const [section, setSection] = useState<Section>('mine');
  const [sort, setSort] = useState<'date' | 'priority'>('date');
  const [filterMember, setFilterMember] = useState<string>('all');
  const [creating, setCreating] = useState(false);
  const [openTask, setOpenTask] = useState<Task | null>(null);

  const filtered = useMemo(() => {
    let list = tasks;
    if (section === 'mine') list = tasks.filter((t) => t.assigned_to === me?.id && t.status !== 'completed' && t.status !== 'cancelled');
    else if (section === 'family') list = tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
    else if (section === 'done') list = tasks.filter((t) => t.status === 'completed');
    else return []; // approvals handled separately

    if (filterMember !== 'all') list = list.filter((t) => t.assigned_to === filterMember);

    const prioRank = { critical: 0, high: 1, normal: 2, low: 3 };
    list = [...list].sort((a, b) => {
      if (sort === 'priority') return prioRank[a.priority] - prioRank[b.priority];
      const da = a.due_date ?? '9999';
      const db = b.due_date ?? '9999';
      return da.localeCompare(db);
    });
    return list;
  }, [tasks, section, me, filterMember, sort]);

  const pendingApprovals = approvals.filter((a) => a.status === 'pending');

  const tabs: { id: Section; label: string; count?: number }[] = [
    { id: 'mine', label: 'שלי' },
    { id: 'family', label: 'למשפחה' },
    { id: 'approvals', label: 'ממתין לאישור', count: pendingApprovals.length },
    { id: 'done', label: 'שהושלמו' },
  ];

  return (
    <div className="space-y-4 pb-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-ink">משימות</h1>
        <button onClick={() => setCreating(true)} className="grid h-10 w-10 place-items-center rounded-full bg-coral text-white shadow-soft hover:bg-coral-dark transition">
          <Plus size={20} />
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSection(t.id)}
            className={`shrink-0 h-9 px-4 rounded-full text-sm font-medium transition flex items-center gap-1.5 ${
              section === t.id ? 'bg-ink text-cream' : 'bg-surface text-ink-soft shadow-soft'
            }`}
          >
            {t.label}
            {t.count ? <span className="rounded-full bg-coral text-white text-[10px] px-1.5 py-0.5">{t.count}</span> : null}
          </button>
        ))}
      </div>

      {section !== 'approvals' && (
        <div className="flex gap-2 flex-wrap">
          <select value={filterMember} onChange={(e) => setFilterMember(e.target.value)} className="h-9 rounded-full bg-surface shadow-soft px-3 text-sm text-ink-soft border-0 outline-none">
            <option value="all">כולם</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <div className="flex gap-1.5">
            {(['date', 'priority'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSort(s)}
                className={`h-9 px-3.5 rounded-full text-sm font-medium transition ${
                  sort === s ? 'bg-cream text-ink' : 'bg-surface text-ink-soft shadow-soft'
                }`}
              >
                {s === 'date' ? 'לפי תאריך' : 'לפי עדיפות'}
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'approvals' ? (
        <ApprovalsSection />
      ) : filtered.length === 0 ? (
        <EmptyState
          emoji={section === 'done' ? '🎉' : '📋'}
          title={section === 'done' ? 'עדיין לא השלמתם משימות' : section === 'mine' ? 'אין לך כרגע משימות' : 'אין משימות כרגע'}
          subtitle={section === 'done' ? 'משימות שהושלמו יופיעו כאן.' : section === 'mine' ? 'נראה שהכול רגוע. רוצה להוסיף משהו?' : 'הוסיפו משימה ראשונה כדי להתחיל.'}
          actions={section !== 'done' && <button onClick={() => setCreating(true)} className="btn-coral">➕ הוסף משימה</button>}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((t) => <TaskCard key={t.id} task={t} onOpen={setOpenTask} />)}
        </div>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="משימה חדשה">
        <TaskForm onDone={() => setCreating(false)} />
      </Modal>
      <Modal open={!!openTask} onClose={() => setOpenTask(null)} title="פרטי משימה">
        {openTask && <TaskDetailSimple task={openTask} />}
      </Modal>
    </div>
  );
}

function TaskDetailSimple({ task }: { task: Task }) {
  const { memberById } = useFamily();
  const a = memberById(task.assigned_to);
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold text-ink">{task.title}</h3>
      {task.description && <p className="text-sm text-ink-soft">{task.description}</p>}
      <div className="text-sm text-ink-soft space-y-1">
        <p>אחראי: {a?.name ?? '—'}</p>
        <p>עדיפות: {task.priority}</p>
        <p>נקודות: {task.points}</p>
      </div>
    </div>
  );
}

function ApprovalsSection() {
  const { approvals, members, me, reloadApprovals, logActivity } = useFamily();
  const [busyId, setBusyId] = useState<string | null>(null);
  const pending = approvals.filter((a) => a.status === 'pending');
  const resolved = approvals.filter((a) => a.status !== 'pending').slice(0, 10);

  async function resolve(id: string, status: 'approved' | 'rejected', title: string) {
    setBusyId(id);
    const { supabase } = await import('@/lib/supabase');
    await supabase.from('approvals').update({
      status,
      approver_user_id: me?.user_id,
      approver_member_id: me?.id,
      resolved_at: new Date().toISOString(),
    }).eq('id', id);
    await reloadApprovals();
    await logActivity(`${me?.name} ${status === 'approved' ? 'אישר' : 'דחה'}: ${title}`, `approval_${status}`);
    setBusyId(null);
  }

  if (pending.length === 0 && resolved.length === 0) {
    return <EmptyState emoji="✅" title="אין בקשות אישור" subtitle="בקשות של בני משפחה יופיעו כאן." />;
  }

  return (
    <div className="space-y-4">
      {pending.length > 0 && (
        <div className="space-y-2.5">
          {pending.map((a) => {
            const requester = members.find((m) => m.user_id === a.requester_user_id);
            const canApprove = me?.is_guardian && a.requester_user_id !== me?.user_id;
            return (
              <div key={a.id} className="rounded-2xl bg-surface shadow-soft p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-ink-faint">{requester?.name}</span>
                  {a.requested_time && <span className="text-xs text-ink-faint">· {a.requested_time}</span>}
                </div>
                <p className="text-sm font-medium text-ink mb-3">{a.title}</p>
                {canApprove ? (
                  <div className="flex gap-2">
                    <button onClick={() => resolve(a.id, 'approved', a.title)} disabled={busyId === a.id} className="flex-1 h-9 rounded-xl bg-mint text-white text-sm font-semibold hover:bg-mint-dark disabled:opacity-60">אישור</button>
                    <button onClick={() => resolve(a.id, 'rejected', a.title)} disabled={busyId === a.id} className="flex-1 h-9 rounded-xl bg-danger-light text-danger-dark text-sm font-semibold hover:bg-danger/20 disabled:opacity-60">דחייה</button>
                  </div>
                ) : (
                  <span className="text-xs text-ink-faint">{a.requester_user_id === me?.user_id ? 'ממתין לאישור הורה' : ''}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
      {resolved.length > 0 && (
        <div>
          <h3 className="text-xs font-bold text-ink-faint mb-2 px-1">היסטוריה</h3>
          <div className="space-y-2">
            {resolved.map((a) => {
              const approver = members.find((m) => m.user_id === a.approver_user_id);
              return (
                <div key={a.id} className="rounded-xl bg-surface shadow-soft p-3 flex items-center gap-3">
                  <span className={`h-2 w-2 rounded-full ${a.status === 'approved' ? 'bg-mint' : 'bg-danger'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-ink truncate">{a.title}</p>
                    <p className="text-xs text-ink-faint">
                      {a.status === 'approved' ? 'אושר' : 'נדחה'}{approver ? ` על ידי ${approver.name}` : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
