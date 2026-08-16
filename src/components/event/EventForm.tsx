import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useFamily } from '@/context/FamilyContext';
import { useToast } from '@/components/ui/Toast';
import { todayISO } from '@/lib/date';

interface EventFormProps {
  onDone: () => void;
  presetDate?: string;
}

export function EventForm({ onDone, presetDate }: EventFormProps) {
  const { familyId, members, reloadEvents, logActivity } = useFamily();
  const { show } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(presetDate ?? todayISO());
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');
  const [participants, setParticipants] = useState<string[]>([]);
  const [preparation, setPreparation] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!familyId || !title.trim()) return;
    setBusy(true);
    setError(null);
    const { error: insErr } = await supabase.from('events').insert({
      family_id: familyId,
      title: title.trim(),
      description: description.trim(),
      event_date: date,
      start_time: startTime || null,
      end_time: endTime || null,
      location: location.trim(),
      participants,
      preparation_minutes: preparation,
    });
    setBusy(false);
    if (insErr) {
      setError('לא הצלחנו ליצור את האירוע, נסו שוב.');
      return;
    }
    await reloadEvents();
    await logActivity(`נוסף אירוע: ${title.trim()}`, 'event_created');
    show('האירוע נוצר');
    onDone();
  }

  function toggleParticipant(id: string) {
    setParticipants((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="כותרת">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="שם האירוע" autoFocus className="form-input" />
      </Field>
      <Field label="תיאור">
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="פרטים נוספים (לא חובה)" className="form-input resize-none" />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="תאריך">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="form-input" />
        </Field>
        <Field label="התחלה">
          <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="form-input" />
        </Field>
        <Field label="סיום">
          <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="form-input" />
        </Field>
      </div>
      <Field label="מיקום">
        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="לדוגמה: בית סבתא" className="form-input" />
      </Field>
      <Field label="זמן התארגנות (דקות)">
        <input type="number" min={0} value={preparation} onChange={(e) => setPreparation(Number(e.target.value))} className="form-input" />
      </Field>
      <Field label="משתתפים">
        <div className="flex flex-wrap gap-2">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => toggleParticipant(m.id)}
              className={`px-3 h-8 rounded-full text-sm transition ${
                participants.includes(m.id) ? 'bg-sky text-white' : 'bg-cream text-ink-soft'
              }`}
            >
              {m.name}
            </button>
          ))}
          {members.length === 0 && <span className="text-sm text-ink-faint">אין עדיין חברי משפחה</span>}
        </div>
      </Field>
      {error && <div className="rounded-xl bg-danger-light text-danger-dark text-sm px-4 py-3">{error}</div>}
      <button
        type="submit"
        disabled={busy || !title.trim()}
        className="w-full h-12 rounded-xl bg-sky text-white font-semibold shadow-soft hover:bg-sky-dark active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {busy && <Loader2 size={18} className="animate-spin" />}
        צור אירוע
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
