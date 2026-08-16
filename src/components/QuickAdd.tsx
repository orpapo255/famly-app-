import { useState } from 'react';
import { Plus, CheckSquare, CalendarDays, ShieldCheck, Sparkles, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { TaskForm } from '@/components/task/TaskForm';
import { EventForm } from '@/components/event/EventForm';
import { ApprovalForm } from '@/components/approval/ApprovalForm';
import type { TabId } from '@/lib/nav';

interface QuickAddProps {
  onNavigate: (tab: TabId) => void;
}

type Sheet = 'task' | 'event' | 'approval' | null;

export function QuickAdd({ onNavigate }: QuickAddProps) {
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);

  function openSheet(s: Sheet) {
    setOpen(false);
    setTimeout(() => setSheet(s), 120);
  }

  function goAI() {
    setOpen(false);
    onNavigate('ai');
  }

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="הוספה מהירה"
        className="fixed bottom-20 sm:bottom-8 left-1/2 -translate-x-1/2 z-40 grid h-14 w-14 place-items-center rounded-full bg-coral text-white shadow-float hover:bg-coral-dark active:scale-95 transition"
      >
        {open ? <X size={26} /> : <Plus size={26} />}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30 bg-ink/20 animate-fade-in" onClick={() => setOpen(false)} />
          <div className="fixed bottom-36 sm:bottom-24 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2 animate-slide-up">
            <QuickItem icon={CheckSquare} label="משימה" color="coral" onClick={() => openSheet('task')} />
            <QuickItem icon={CalendarDays} label="אירוע" color="sky" onClick={() => openSheet('event')} />
            <QuickItem icon={ShieldCheck} label="בקשת אישור" color="grape" onClick={() => openSheet('approval')} />
            <QuickItem icon={Sparkles} label="AI" color="mint" onClick={goAI} />
          </div>
        </>
      )}

      <Modal open={sheet === 'task'} onClose={() => setSheet(null)} title="משימה חדשה">
        <TaskForm onDone={() => setSheet(null)} />
      </Modal>
      <Modal open={sheet === 'event'} onClose={() => setSheet(null)} title="אירוע חדש">
        <EventForm onDone={() => setSheet(null)} />
      </Modal>
      <Modal open={sheet === 'approval'} onClose={() => setSheet(null)} title="בקשת אישור">
        <ApprovalForm onDone={() => setSheet(null)} />
      </Modal>
    </>
  );
}

function QuickItem({
  icon: Icon,
  label,
  color,
  onClick,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  color: 'coral' | 'sky' | 'grape' | 'mint';
  onClick: () => void;
}) {
  const map = {
    coral: 'bg-coral-light text-coral-dark',
    sky: 'bg-sky-light text-sky-dark',
    grape: 'bg-grape-light text-grape-dark',
    mint: 'bg-mint-light text-mint-dark',
  };
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 rounded-full bg-surface shadow-card pl-2 pr-4 py-2 hover:scale-105 transition"
    >
      <span className={`grid h-9 w-9 place-items-center rounded-full ${map[color]}`}>
        <Icon size={18} />
      </span>
      <span className="text-sm font-semibold text-ink">{label}</span>
    </button>
  );
}
