import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useFamily } from '@/context/FamilyContext';
import { useToast } from '@/components/ui/Toast';
import { todayISO } from '@/lib/date';
import type { Priority, RecurringConfig } from '@/lib/types';

interface TaskFormProps {
  onDone: () => void;
  presetDate?: string;
}

const PRIORITIES: { id: Priority; label: string }[] = [
  { id: 'critical', label: 'קריטי' },
  { id: 'high', label: 'גבוה' },
  { id: 'normal', label: 'רגיל' },
  { id: 'low', label: 'נמוך' },
];

const RECUR_OPTIONS: { id: RecurringConfig['frequency']; label: string }[] = [
  { id: 'daily', label: 'כל יום' },
  { id: 'weekdays', label: 'ימי חול' },
  { id: 'weekly', label: 'כל שבוע' },
  { id: 'monthly', label: 'כל חודש' },
];

export function TaskForm({ onDone, presetDate }: TaskFormProps) {
  const { familyId, me, members, reloadTasks, logActivity } = useFamily();
  const { show } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState<string>(me?.id ?? '');
  const [dueDate, setDueDate] = useState(presetDate ?? todayISO());
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<Priority>('normal');
  const [points, setPoints] = useState(0);
  const [recurring, setRecurring] = useState<RecurringConfig['frequency'] | ''>('');
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [requiresProof, setRequiresProof] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!familyId || !title.trim()) return;
    setBusy(true);
    setError(null);
    const recurringConfig: RecurringConfig | null = recurring
      ? { frequency: recurring, time: dueTime || undefined }
      : null;
    const { error: insErr } = await supabase.from('tasks').insert({
      family_id: familyId,
      title: title.trim(),
      description: description.trim(),
      assigned_to: assignedTo || null,
      due_date: dueDate || null,
      due_time: dueTime || null,
      priority,
      points,
      recurring: recurringConfig,
      requires_approval: requiresApproval,
      requires_proof: requiresProof,
    });
    setBusy(false);
    if (insErr) {
      setError('לא הצלחנו ליצור את המשימה, נסו שוב.');
      return;
    }
    await reloadTasks();
    await logActivity(`נוספה משימה: ${title.trim()}`, 'task_created');
    show('המשימה נוצרה');
    onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="כותרת">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="מה צריך לעשות?"
          autoFocus
          className="form-input"
        />
      </Field>

      <Field label="תיאור">
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="פרטים נוספים (לא חובה)"
          className="form-input resize-none"
        />
      </Field>

      <Field label="אחראי">
        <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className="form-input">
          <option value="">ללא אחראי</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="תאריך">
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="form-input" />
        </Field>
        <Field label="שעה">
          <input type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} className="form-input" />
        </Field>
      </div>

      <Field label="עדיפות">
        <div className="flex gap-2 flex-wrap">
          {PRIORITIES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPriority(p.id)}
              className={`px-3.5 h-9 rounded-full text-sm font-medium transition ${
                priority === p.id ? 'bg-ink text-cream' : 'bg-cream text-ink-soft'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="נקודות">
          <input
            type="number"
            min={0}
            value={points}
            onChange={(e) => setPoints(Number(e.target.value))}
            className="form-input"
          />
        </Field>
        <Field label="חזרתיות">
          <select
            value={recurring}
            onChange={(e) => setRecurring(e.target.value as RecurringConfig['frequency'] | '')}
            className="form-input"
          >
            <option value="">חד פעמי</option>
            {RECUR_OPTIONS.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="flex gap-4">
        <Toggle label="דרוש אישור" value={requiresApproval} onChange={setRequiresApproval} />
        <Toggle label="דרושה הוכחה" value={requiresProof} onChange={setRequiresProof} />
      </div>

      {error && <div className="rounded-xl bg-danger-light text-danger-dark text-sm px-4 py-3">{error}</div>}

      <button
        type="submit"
        disabled={busy || !title.trim()}
        className="w-full h-12 rounded-xl bg-coral text-white font-semibold shadow-float hover:bg-coral-dark active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {busy && <Loader2 size={18} className="animate-spin" />}
        צור משימה
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-ink-soft mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="flex items-center gap-2.5"
    >
      <span
        className={`relative h-6 w-11 rounded-full transition ${value ? 'bg-mint' : 'bg-black/15'}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            value ? 'right-0.5' : 'right-[22px]'
          }`}
        />
      </span>
      <span className="text-sm font-medium text-ink">{label}</span>
    </button>
  );
}
