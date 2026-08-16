import { Check, Clock, MoreVertical, RotateCcw, Trash2, User } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import type { Task } from '@/lib/types';
import { PRIORITY_META, colorOf } from '@/lib/colors';
import { useFamily } from '@/context/FamilyContext';
import { useTaskActions } from '@/lib/tasks';
import { useToast } from '@/components/ui/Toast';
import { dayLabel, isOverdue } from '@/lib/date';

interface TaskCardProps {
  task: Task;
  onOpen?: (task: Task) => void;
  compact?: boolean;
}

export function TaskCard({ task, onOpen, compact }: TaskCardProps) {
  const { memberById, me } = useFamily();
  const { completeTask, postponeTask, deleteTask, reassignTask } = useTaskActions();
  const { show } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [completing, setCompleting] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const assignee = memberById(task.assigned_to);
  const c = colorOf(assignee?.color);
  const prio = PRIORITY_META[task.priority];
  const overdue = task.status !== 'completed' && isOverdue(task.due_date, task.due_time);
  const isDone = task.status === 'completed';
  const canManage = me?.is_guardian || task.created_by === me?.user_id || task.assigned_to === me?.id;

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node) && btnRef.current && !btnRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [menuOpen]);

  function openMenu() {
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const menuW = 180;
      const left = Math.min(rect.left - menuW + rect.width, window.innerWidth - menuW - 8);
      setMenuPos({ top: rect.bottom + 6, left: Math.max(8, left) });
    }
    setMenuOpen((v) => !v);
  }

  async function handleComplete() {
    if (isDone) return;
    setCompleting(true);
    await completeTask(task);
    setCompleting(false);
    show('💪 אחד פחות!');
  }

  return (
    <div
      className={`group relative rounded-2xl bg-surface shadow-soft p-4 transition hover:shadow-card ${
        isDone ? 'opacity-60' : ''
      } ${overdue ? 'ring-1 ring-danger/30' : ''} ${completing ? 'scale-[0.98]' : ''}`}
    >
      {/* Priority bar — subtle left accent (right in RTL) */}
      {!isDone && task.priority !== 'normal' && task.priority !== 'low' && (
        <div
          className="absolute top-0 bottom-0 right-0 w-1 rounded-l-2xl"
          style={{ background: prio.hex }}
        />
      )}

      <div className="flex items-start gap-3">
        <button
          onClick={handleComplete}
          disabled={isDone || completing}
          aria-label="השלמה"
          className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition active:scale-90 ${
            isDone
              ? 'bg-mint border-mint text-white'
              : 'border-black/15 text-transparent hover:border-mint hover:bg-mint/10'
          }`}
        >
          {completing ? (
            <span className="h-3 w-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
          ) : (
            <Check size={15} className={isDone ? 'animate-pop-in' : 'opacity-0'} />
          )}
        </button>

        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onOpen?.(task)}>
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className={`font-semibold text-ink ${isDone ? 'line-through' : ''}`}>{task.title}</h4>
            {task.points > 0 && (
              <span className="rounded-full bg-amber-light text-amber-dark text-xs font-bold px-2 py-0.5">
                🏆 {task.points}
              </span>
            )}
            {task.recurring && (
              <span className="rounded-full bg-sky-light text-sky-dark text-xs font-medium px-2 py-0.5">חוזר</span>
            )}
          </div>
          {!compact && task.description && (
            <p className="text-sm text-ink-soft mt-1 line-clamp-2">{task.description}</p>
          )}
          <div className="flex items-center gap-3 mt-2 text-xs text-ink-soft flex-wrap">
            {assignee && (
              <span className="flex items-center gap-1.5" style={{ color: c.text }}>
                <span className="h-2 w-2 rounded-full" style={{ background: c.hex }} />
                {assignee.name}
              </span>
            )}
            {task.due_date && (
              <span className={`flex items-center gap-1 ${overdue ? 'text-danger font-medium' : ''}`}>
                <Clock size={12} />
                {dayLabel(task.due_date)}{task.due_time ? ` · ${task.due_time}` : ''}
              </span>
            )}
            {task.priority !== 'normal' && task.priority !== 'low' && (
              <span className="flex items-center gap-1" style={{ color: prio.text }}>
                <span className="h-2 w-2 rounded-full" style={{ background: prio.hex }} />
                {prio.label}
              </span>
            )}
          </div>
        </div>

        {canManage && (
          <div className="relative">
            <button
              ref={btnRef}
              onClick={openMenu}
              aria-label="פעולות"
              className="grid h-8 w-8 place-items-center rounded-full text-ink-faint hover:bg-cream transition"
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && menuPos && (
              <div
                ref={menuRef}
                className="fixed z-50 w-44 rounded-2xl bg-surface shadow-card border border-black/5 py-1.5 animate-pop-in"
                style={{ top: menuPos.top, left: menuPos.left }}
              >
                {!isDone && (
                  <button
                    onClick={() => { postponeTask(task); setMenuOpen(false); }}
                    className="w-full text-right px-4 py-2.5 text-sm hover:bg-cream flex items-center gap-2 text-ink"
                  >
                    <RotateCcw size={14} /> דחייה למחר
                  </button>
                )}
                {me?.is_guardian && (
                  <ReassignMenu task={task} onDone={() => setMenuOpen(false)} reassign={reassignTask} />
                )}
                <button
                  onClick={() => { deleteTask(task); setMenuOpen(false); }}
                  className="w-full text-right px-4 py-2.5 text-sm hover:bg-cream flex items-center gap-2 text-danger"
                >
                  <Trash2 size={14} /> מחירה
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ReassignMenu({
  task,
  onDone,
  reassign,
}: {
  task: Task;
  onDone: () => void;
  reassign: (t: Task, id: string) => void;
}) {
  const { members } = useFamily();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full text-right px-4 py-2.5 text-sm hover:bg-cream flex items-center gap-2 text-ink"
      >
        <User size={14} /> העברת אחריות
      </button>
      {open && (
        <div className="pr-4 py-1">
          {members.map((m) => (
            <button
              key={m.id}
              onClick={() => { reassign(task, m.id); onDone(); }}
              className="block w-full text-right py-1.5 text-sm text-ink-soft hover:text-ink"
            >
              {m.name}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
