import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, CalendarDays, CheckSquare, Clock, User, Plus, Pencil, X, Loader2 } from 'lucide-react';
import { useFamily } from '@/context/FamilyContext';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/ui/Toast';
import { todayISO, toISO } from '@/lib/date';
import type { FamilyMember } from '@/lib/types';

interface ParsedItem {
  kind: 'task' | 'event';
  title: string;
  person: string | null;
  personInvolved: string | null;
  date: string | null;
  time: string | null;
  location: string | null;
  missing: string[];
}

export function AIScreen() {
  const { familyId, me, members, reloadTasks, reloadEvents, logActivity } = useFamily();
  const { show } = useToast();
  const [input, setInput] = useState('');
  const [parsed, setParsed] = useState<ParsedItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [askFor, setAskFor] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [parsed, askFor]);

  function analyze(text: string): ParsedItem {
    const lower = text.toLowerCase();
    const kind: 'task' | 'event' = /אירוע|חוג|ביקור|סבתא|נוסע|יוצא|מסיבה|חתונה|טיול/.test(lower) ? 'event' : 'task';

    // date extraction
    let date: string | null = null;
    if (/היום/.test(text)) date = todayISO();
    else if (/מחר/.test(text)) date = toISO(new Date(Date.now() + 86400000));
    else if (/מחרתיים/.test(text)) date = toISO(new Date(Date.now() + 2 * 86400000));
    const dateMatch = text.match(/(\d{1,2})[/-](\d{1,2})/);
    if (dateMatch && !date) {
      const d = new Date();
      d.setDate(Number(dateMatch[1]));
      d.setMonth(Number(dateMatch[2]) - 1);
      date = toISO(d);
    }

    // time extraction
    const timeMatch = text.match(/\b(\d{1,2}):(\d{2})\b/);
    const time = timeMatch ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}` : null;

    // person extraction — match known member names
    let person: string | null = null;
    let personInvolved: string | null = null;
    for (const m of members) {
      if (text.includes(m.name)) {
        if (!person) person = m.name;
        else if (!personInvolved) personInvolved = m.name;
      }
    }
    // role-based detection
    if (!person) {
      if (/אמא|אבא|הורה/.test(text)) {
        const parent = members.find((m) => m.is_guardian);
        if (parent) person = parent.name;
      }
    }

    // title — clean up
    let title = text
      .replace(/מחרתיים|מחר|היום/g, '')
      .replace(/\d{1,2}:\d{2}/g, '')
      .replace(/\d{1,2}[/-]\d{1,2}/g, '')
      .replace(/אני|לוקח|לוקחת|הולך|הולכת|נוסע|נוסעת|צריך|צריכה/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (title.length > 50) title = title.slice(0, 50) + '…';

    const missing: string[] = [];
    if (!date) missing.push('date');
    if (!time) missing.push('time');
    if (!person && kind === 'task') missing.push('person');

    return { kind, title: title || 'פעילות חדשה', person, personInvolved, date, time, location: null, missing };
  }

  function submit() {
    if (!input.trim()) return;
    setBusy(true);
    setTimeout(() => {
      const result = analyze(input);
      setParsed(result);
      setInput('');
      setBusy(false);
      if (result.missing.length > 0) {
        setAskFor(result.missing[0]);
      }
    }, 600);
  }

  function answerQuestion(answer: string) {
    if (!parsed || !askFor) return;
    const updated = { ...parsed };
    if (askFor === 'date') {
      if (/היום/.test(answer)) updated.date = todayISO();
      else if (/מחר/.test(answer)) updated.date = toISO(new Date(Date.now() + 86400000));
      else {
        const m = answer.match(/(\d{1,2})[/-](\d{1,2})/);
        if (m) { const d = new Date(); d.setDate(Number(m[1])); d.setMonth(Number(m[2]) - 1); updated.date = toISO(d); }
      }
    } else if (askFor === 'time') {
      const m = answer.match(/(\d{1,2}):(\d{2})/);
      if (m) updated.time = `${m[1].padStart(2, '0')}:${m[2]}`;
      else if (/(\d{1,2})/.test(answer)) updated.time = `${answer}:00`;
    } else if (askFor === 'person') {
      updated.person = answer.trim();
    }
    const stillMissing = updated.missing.filter((f) => {
      if (f === 'date') return !updated.date;
      if (f === 'time') return !updated.time;
      if (f === 'person') return !updated.person;
      return false;
    });
    updated.missing = stillMissing;
    setParsed(updated);
    setAskFor(stillMissing[0] ?? null);
    setInput('');
  }

  async function confirm() {
    if (!parsed || !familyId) return;
    setBusy(true);
    const member = members.find((m) => m.name === parsed.person) ?? null;
    if (parsed.kind === 'task') {
      const { error } = await supabase.from('tasks').insert({
        family_id: familyId,
        title: parsed.title,
        assigned_to: member?.id ?? null,
        due_date: parsed.date,
        due_time: parsed.time,
        priority: 'normal',
      });
      if (error) { show('שגיאה ביצירה'); setBusy(false); return; }
      await reloadTasks();
      await logActivity(`AI יצר משימה: ${parsed.title}`, 'ai_created');
    } else {
      const { error } = await supabase.from('events').insert({
        family_id: familyId,
        title: parsed.title,
        event_date: parsed.date ?? todayISO(),
        start_time: parsed.time,
        participants: member ? [member.id] : [],
      });
      if (error) { show('שגיאה ביצירה'); setBusy(false); return; }
      await reloadEvents();
      await logActivity(`AI יצר אירוע: ${parsed.title}`, 'ai_created');
    }
    // save interaction
    await supabase.from('ai_interactions').insert({
      family_id: familyId,
      input: parsed.title,
      parsed: parsed as unknown as Record<string, unknown>,
      status: 'confirmed',
    });
    setBusy(false);
    show(parsed.kind === 'task' ? 'המשימה נוספה' : 'האירוע נוסף');
    setParsed(null);
    setAskFor(null);
  }

  return (
    <div className="flex flex-col min-h-[calc(100vh-8rem)]">
      <div className="flex items-center gap-3 mb-4">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-mint text-white shadow-soft">
          <Sparkles size={22} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">AI Inbox</h1>
          <p className="text-sm text-ink-soft">תארו מה קרה — אני אסדר את זה</p>
        </div>
      </div>

      <div className="flex-1 space-y-3">
        {!parsed && !askFor && (
          <div className="rounded-3xl bg-surface shadow-soft p-8 text-center">
            <div className="text-4xl mb-3">✨</div>
            <h3 className="font-bold text-ink mb-1">מה קרה?</h3>
            <p className="text-sm text-ink-soft max-w-xs mx-auto">כתבו בחופשיות. לדוגמה: "מחר אני לוקח את עומר לרופא ב-14:30"</p>
          </div>
        )}

        {parsed && (
          <div className="rounded-3xl bg-surface shadow-card p-5 animate-pop-in">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-bold text-mint-dark bg-mint-light rounded-full px-2.5 py-1">מצאתי משהו חדש</span>
            </div>
            <div className="flex items-center gap-2 mb-3">
              {parsed.kind === 'event' ? <CalendarDays size={18} className="text-sky" /> : <CheckSquare size={18} className="text-coral" />}
              <h3 className="text-lg font-bold text-ink">{parsed.title}</h3>
            </div>
            <div className="space-y-1.5 text-sm">
              {parsed.person && <DetailRow icon={<User size={14} />} label="אחראי" value={parsed.person} />}
              {parsed.personInvolved && <DetailRow icon={<User size={14} />} label="מעורב" value={parsed.personInvolved} />}
              {parsed.date && <DetailRow icon={<CalendarDays size={14} />} label="תאריך" value={parsed.date} />}
              {parsed.time && <DetailRow icon={<Clock size={14} />} label="שעה" value={parsed.time} />}
            </div>

            {!editing ? (
              <div className="flex gap-2 mt-4">
                <button onClick={confirm} disabled={busy} className="flex-1 h-11 rounded-xl bg-mint text-white font-semibold hover:bg-mint-dark disabled:opacity-60 flex items-center justify-center gap-1.5">
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  הוסף
                </button>
                <button onClick={() => setEditing(true)} className="h-11 px-4 rounded-xl bg-cream text-ink font-medium hover:bg-black/5 transition flex items-center gap-1.5">
                  <Pencil size={16} /> ערוך
                </button>
                <button onClick={() => { setParsed(null); setAskFor(null); }} className="h-11 px-4 rounded-xl bg-cream text-ink-soft hover:bg-black/5 transition flex items-center gap-1.5">
                  <X size={16} /> ביטול
                </button>
              </div>
            ) : (
              <EditParsed parsed={parsed} members={members} onSave={(p) => { setParsed(p); setEditing(false); }} />
            )}
          </div>
        )}

        {askFor && !editing && (
          <div className="rounded-2xl bg-mint-light p-4 animate-slide-up">
            <p className="text-sm font-medium text-mint-dark mb-2">
              {askFor === 'date' ? 'באיזה תאריך?' : askFor === 'time' ? 'באיזו שעה?' : 'מי אחראי?'}
            </p>
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && input.trim() && answerQuestion(input)}
                placeholder="הקלידו…"
                autoFocus
                className="flex-1 h-11 rounded-xl bg-surface px-4 outline-none border-0"
              />
              <button onClick={() => input.trim() && answerQuestion(input)} className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-white">
                <Send size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="sticky bottom-0 bg-cream pt-3">
        <div className="flex gap-2 rounded-2xl bg-surface shadow-card p-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (askFor && input.trim()) answerQuestion(input);
                else if (input.trim() && !parsed) submit();
              }
            }}
            placeholder={askFor ? 'תשובה…' : 'מה קרה?'}
            className="flex-1 h-12 bg-transparent px-3 outline-none text-ink"
          />
          <button
            onClick={() => { if (askFor && input.trim()) answerQuestion(input); else if (input.trim() && !parsed) submit(); }}
            disabled={busy || !input.trim()}
            className="grid h-12 w-12 place-items-center rounded-xl bg-mint text-white disabled:opacity-50 transition"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
        <div ref={endRef} />
      </div>
    </div>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 text-ink-soft">
      <span className="text-ink-faint">{icon}</span>
      <span>{label}:</span>
      <span className="font-medium text-ink mr-auto">{value}</span>
    </div>
  );
}

function EditParsed({ parsed, members, onSave }: { parsed: ParsedItem; members: FamilyMember[]; onSave: (p: ParsedItem) => void }) {
  const [title, setTitle] = useState(parsed.title);
  const [date, setDate] = useState(parsed.date ?? '');
  const [time, setTime] = useState(parsed.time ?? '');
  const [person, setPerson] = useState(parsed.person ?? '');

  return (
    <div className="space-y-3 mt-4">
      <input value={title} onChange={(e) => setTitle(e.target.value)} className="form-input" placeholder="כותרת" />
      <div className="grid grid-cols-2 gap-2">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="form-input" />
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="form-input" />
      </div>
      <select value={person} onChange={(e) => setPerson(e.target.value)} className="form-input">
        <option value="">ללא אחראי</option>
        {members.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
      </select>
      <button
        onClick={() => onSave({ ...parsed, title, date: date || null, time: time || null, person: person || null })}
        className="w-full h-11 rounded-xl bg-ink text-cream font-medium hover:bg-ink/90 transition"
      >
        שמירה
      </button>
    </div>
  );
}
