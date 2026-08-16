import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useFamily } from '@/context/FamilyContext';
import { useToast } from '@/components/ui/Toast';

interface ApprovalFormProps {
  onDone: () => void;
}

export function ApprovalForm({ onDone }: ApprovalFormProps) {
  const { familyId, me, reloadApprovals, logActivity } = useFamily();
  const { show } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requestedTime, setRequestedTime] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!familyId || !title.trim() || !me) return;
    setBusy(true);
    setError(null);
    const { error: insErr } = await supabase.from('approvals').insert({
      family_id: familyId,
      requester_member_id: me.id,
      requester_user_id: me.user_id,
      title: title.trim(),
      description: description.trim(),
      requested_time: requestedTime || null,
      status: 'pending',
    });
    setBusy(false);
    if (insErr) {
      setError('לא הצלחנו לשלוח את הבקשה, נסו שוב.');
      return;
    }
    // notify guardians
    const { data: guardians } = await supabase
      .from('family_members')
      .select('user_id')
      .eq('family_id', familyId)
      .eq('is_guardian', true);
    if (guardians) {
      const uids = guardians.map((g) => g.user_id).filter(Boolean) as string[];
      if (uids.length) {
        await supabase.from('notifications').insert(
          uids.map((uid) => ({
            family_id: familyId,
            user_id: uid,
            type: 'approval_request',
            title: `${me.name} מבקש אישור`,
            body: title.trim(),
          })),
        );
      }
    }
    await reloadApprovals();
    await logActivity(`${me.name} ביקש אישור: ${title.trim()}`, 'approval_requested');
    show('הבקשה נשלחה לאישור');
    onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="מה מבקשים?">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="לדוגמה: ללכת לאיתי" autoFocus className="form-input" />
      </Field>
      <Field label="פרטים (לא חובה)">
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="הסבר נוסף" className="form-input resize-none" />
      </Field>
      <Field label="מתי?">
        <input value={requestedTime} onChange={(e) => setRequestedTime(e.target.value)} placeholder="לדוגמה: 13:00" className="form-input" />
      </Field>
      {error && <div className="rounded-xl bg-danger-light text-danger-dark text-sm px-4 py-3">{error}</div>}
      <button
        type="submit"
        disabled={busy || !title.trim()}
        className="w-full h-12 rounded-xl bg-grape text-white font-semibold shadow-soft hover:bg-grape-dark active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {busy && <Loader2 size={18} className="animate-spin" />}
        שלח בקשה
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
