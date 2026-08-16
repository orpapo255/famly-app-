import { useState } from 'react';
import { Award, Bell, LogOut, Shield, Pencil } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useFamily } from '@/context/FamilyContext';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase';
import { ROLE_LABELS, COLOR_OPTIONS, colorOf } from '@/lib/colors';
import type { Role } from '@/lib/types';

const ROLES: { id: Role; label: string }[] = [
  { id: 'parent', label: 'הורה' },
  { id: 'teen', label: 'נער/ה' },
  { id: 'child', label: 'ילד/ה' },
  { id: 'grandparent', label: 'סבא/סבתא' },
];

export function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { me, family, reloadMembers } = useFamily();
  const { show } = useToast();
  const [editOpen, setEditOpen] = useState(false);

  if (!me) return null;

  const doneCount = 0; // simplified

  return (
    <div className="space-y-4 pb-4">
      <h1 className="text-xl font-bold text-ink">הפרופיל שלי</h1>

      <div className="rounded-3xl bg-surface shadow-soft p-6 text-center">
        <Avatar name={me.name} color={me.color} size={80} />
        <h2 className="text-lg font-bold text-ink mt-3">{me.name}</h2>
        <p className="text-sm text-ink-soft">{ROLE_LABELS[me.role]}</p>
        {user?.email && <p className="text-xs text-ink-faint mt-1" dir="ltr">{user.email}</p>}
        <button onClick={() => setEditOpen(true)} className="mt-4 inline-flex items-center gap-1.5 text-sm text-coral hover:text-coral-dark transition">
          <Pencil size={14} /> עריכה
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={<Award size={20} className="text-amber" />} value={me.points} label="נקודות" />
        <StatCard icon={<Shield size={20} className="text-coral" />} value={me.is_guardian ? 'הורה' : 'חבר'} label="הרשאות" />
      </div>

      <div className="rounded-2xl bg-surface shadow-soft divide-y divide-black/5">
        <Row icon={<Bell size={18} />} label="הגדרות התראות" value="פעילות" />
        <Row icon={<Award size={18} />} label="היסטוריית נקודות" value={`${me.points} נק׳`} />
        <Row icon={<Shield size={18} />} label="פרטיות" value="ברירת מחדל" />
      </div>

      {family && (
        <div className="rounded-2xl bg-surface shadow-soft p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl text-white font-bold" style={{ background: colorOf(family.color).hex }}>
            {family.name.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-medium text-ink">{family.name}</p>
            <p className="text-xs text-ink-faint">המשפחה שלך</p>
          </div>
        </div>
      )}

      <button onClick={signOut} className="w-full h-12 rounded-xl bg-cream text-ink-soft font-medium hover:bg-black/5 transition flex items-center justify-center gap-2">
        <LogOut size={18} /> התנתקות
      </button>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="עריכת פרופיל">
        <EditProfile onDone={() => setEditOpen(false)} />
      </Modal>
    </div>
  );
}

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-2xl bg-surface shadow-soft p-4">
      <div className="mb-2">{icon}</div>
      <div className="text-xl font-bold text-ink">{value}</div>
      <div className="text-xs text-ink-faint">{label}</div>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <span className="text-ink-faint">{icon}</span>
      <span className="text-sm text-ink-soft">{label}</span>
      <span className="text-sm font-medium text-ink mr-auto">{value}</span>
    </div>
  );
}

function EditProfile({ onDone }: { onDone: () => void }) {
  const { me, reloadMembers } = useFamily();
  const { show } = useToast();
  const [name, setName] = useState(me?.name ?? '');
  const [color, setColor] = useState(me?.color ?? 'coral');
  const [role, setRole] = useState<Role>(me?.role ?? 'child');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!me) return;
    setBusy(true);
    const { error } = await supabase.from('family_members').update({ name, color, role }).eq('id', me.id);
    setBusy(false);
    if (error) { show('שגיאה בשמירה'); return; }
    await reloadMembers();
    show('הפרופיל עודכן');
    onDone();
  }

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="block text-sm font-medium text-ink-soft mb-1.5">שם</span>
        <input value={name} onChange={(e) => setName(e.target.value)} className="form-input" />
      </label>
      <div>
        <span className="block text-sm font-medium text-ink-soft mb-2">צבע זיהוי</span>
        <div className="flex flex-wrap gap-3">
          {COLOR_OPTIONS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className="h-9 w-9 rounded-full transition"
              style={{ background: colorOf(c).hex, boxShadow: color === c ? `0 0 0 3px #FFF, 0 0 0 5px ${colorOf(c).hex}` : undefined }}
            />
          ))}
        </div>
      </div>
      <div>
        <span className="block text-sm font-medium text-ink-soft mb-2">תפקיד</span>
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <button
              key={r.id}
              onClick={() => setRole(r.id)}
              className={`px-3.5 h-9 rounded-full text-sm font-medium transition ${
                role === r.id ? 'bg-coral text-white' : 'bg-cream text-ink-soft'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <button onClick={save} disabled={busy} className="w-full h-12 rounded-xl bg-coral text-white font-semibold shadow-float hover:bg-coral-dark disabled:opacity-60">
        שמירה
      </button>
    </div>
  );
}
