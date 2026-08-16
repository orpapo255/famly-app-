import { useMemo, useState } from 'react';
import { Plus, MapPin, Clock, Users } from 'lucide-react';
import { useFamily } from '@/context/FamilyContext';
import { EventForm } from '@/components/event/EventForm';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { colorOf } from '@/lib/colors';
import { todayISO, dayLabel, shortHebrewDate, toISO, parseISO } from '@/lib/date';
import type { FamilyEvent } from '@/lib/types';

export function EventsScreen() {
  const { events, members } = useFamily();
  const [creating, setCreating] = useState(false);
  const [openEvent, setOpenEvent] = useState<FamilyEvent | null>(null);

  const today = todayISO();
  const weekEnd = toISO(new Date(Date.now() + 7 * 86400000));

  const todayEvents = events.filter((e) => e.event_date === today);
  const weekEvents = events.filter((e) => e.event_date > today && e.event_date <= weekEnd);
  const futureEvents = events.filter((e) => e.event_date > weekEnd).slice(0, 10);

  const hasAny = events.length > 0;

  return (
    <div className="space-y-5 pb-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-ink">אירועים</h1>
        <button onClick={() => setCreating(true)} className="grid h-10 w-10 place-items-center rounded-full bg-sky text-white shadow-soft hover:bg-sky-dark transition">
          <Plus size={20} />
        </button>
      </div>

      {!hasAny && (
        <EmptyState
          emoji="📅"
          title="היומן עדיין ריק"
          subtitle="יש אירוע משפחתי שמתקרב? חוג, ביקור או ארוחה משותפת?"
          actions={<button onClick={() => setCreating(true)} className="btn-sky">📅 הוסף אירוע</button>}
        />
      )}

      {hasAny && (
        <>
          <EventGroup label="היום" events={todayEvents} onOpen={setOpenEvent} />
          <EventGroup label="השבוע" events={weekEvents} onOpen={setOpenEvent} />
          {futureEvents.length > 0 && <EventGroup label="בעתיד" events={futureEvents} onOpen={setOpenEvent} />}
        </>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="אירוע חדש">
        <EventForm onDone={() => setCreating(false)} />
      </Modal>
      <Modal open={!!openEvent} onClose={() => setOpenEvent(null)} title="פרטי אירוע">
        {openEvent && <EventDetail event={openEvent} />}
      </Modal>
    </div>
  );
}

function EventGroup({ label, events, onOpen }: { label: string; events: FamilyEvent[]; onOpen: (e: FamilyEvent) => void }) {
  if (events.length === 0) return null;
  return (
    <section className="animate-slide-up">
      <h2 className="text-sm font-bold text-ink-soft mb-2.5 px-1">{label}</h2>
      <div className="space-y-2.5">
        {events.map((e) => <EventCard key={e.id} event={e} onOpen={() => onOpen(e)} />)}
      </div>
    </section>
  );
}

function EventCard({ event, onOpen }: { event: FamilyEvent; onOpen: () => void }) {
  const c = colorOf('sky');
  return (
    <button onClick={onOpen} className="w-full text-right flex items-center gap-3 rounded-2xl bg-surface shadow-soft p-4 hover:shadow-card transition">
      <div className="flex flex-col items-center justify-center h-14 w-14 rounded-2xl shrink-0" style={{ background: c.soft, color: c.text }}>
        <span className="text-lg font-bold leading-none">{parseISO(event.event_date).getDate()}</span>
        <span className="text-[10px] mt-0.5">{dayLabel(event.event_date)}</span>
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-ink truncate">{event.title}</h4>
        <p className="text-xs text-ink-soft mt-0.5">
          {event.start_time ? `${event.start_time}${event.end_time ? `–${event.end_time}` : ''}` : 'כל היום'}
          {event.location && ` · ${event.location}`}
        </p>
      </div>
    </button>
  );
}

function EventDetail({ event }: { event: FamilyEvent }) {
  const { members, tasks } = useFamily();
  const c = colorOf('sky');
  const participants = members.filter((m) => event.participants?.includes(m.id));
  const related = tasks.filter((t) => t.due_date === event.event_date && t.status !== 'completed');

  const prepStart = event.preparation_minutes > 0 && event.start_time
    ? subtractMinutes(event.start_time, event.preparation_minutes)
    : null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl p-4" style={{ background: c.soft }}>
        <h3 className="text-lg font-bold" style={{ color: c.text }}>{event.title}</h3>
        <p className="text-sm mt-1" style={{ color: c.text }}>{dayLabel(event.event_date)} · {shortHebrewDate(event.event_date)}</p>
      </div>

      {event.description && <p className="text-sm text-ink-soft">{event.description}</p>}

      <div className="space-y-2 text-sm">
        <Row icon={<Clock size={16} />} label="שעה" value={event.start_time ? `${event.start_time}${event.end_time ? `–${event.end_time}` : ''}` : 'כל היום'} />
        {event.location && <Row icon={<MapPin size={16} />} label="מיקום" value={event.location} />}
        {participants.length > 0 && (
          <div className="flex items-start gap-3">
            <Users size={16} className="text-ink-faint mt-0.5" />
            <div className="flex flex-wrap gap-1.5">
              {participants.map((p) => (
                <span key={p.id} className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: colorOf(p.color).soft, color: colorOf(p.color).text }}>
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {prepStart && (
        <div className="rounded-2xl bg-cream p-4 space-y-2">
          <h4 className="text-xs font-bold text-ink-soft">ציר זמן</h4>
          <TimelineItem time={prepStart} label="להתארגן" color="amber" />
          <TimelineItem time={event.start_time!} label="יוצאים" color="sky" />
        </div>
      )}

      {related.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-ink-faint mb-2">משימות קשורות</h4>
          <div className="space-y-1.5">
            {related.map((t) => (
              <div key={t.id} className="rounded-xl bg-cream px-3 py-2 text-sm text-ink">
                {t.title}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-ink-faint">{icon}</span>
      <span className="text-ink-soft">{label}</span>
      <span className="font-medium text-ink mr-auto">{value}</span>
    </div>
  );
}

function TimelineItem({ time, label, color }: { time: string; label: string; color: string }) {
  const c = colorOf(color);
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-bold text-ink tabular-nums w-12">{time}</span>
      <span className="h-2 w-2 rounded-full" style={{ background: c.hex }} />
      <span className="text-sm text-ink-soft">{label}</span>
    </div>
  );
}

function subtractMinutes(time: string, mins: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m - mins;
  const nh = Math.floor(total / 60);
  const nm = ((total % 60) + 60) % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}
