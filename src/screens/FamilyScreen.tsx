import { useState, useEffect } from 'react';
import { Check, Copy, Plus, Settings, Trash2, X, RefreshCw } from 'lucide-react';
import { useFamily } from '@/context/FamilyContext';
import { useAuth } from '@/context/AuthContext';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { colorOf, COLOR_OPTIONS, ROLE_LABELS, ROLE_GROUPS, ROLE_EMOJI } from '@/lib/colors';
import { supabase } from '@/lib/supabase';
import { AddMemberWizard } from '@/components/family/AddMemberWizard';
import type { FamilyMember, Invitation } from '@/lib/types';

export function FamilyScreen() {
  const { family, members, me, tasks, approvals, reloadMembers } = useFamily();
  const [openMember, setOpenMember] = useState<FamilyMember | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [invitesOpen, setInvitesOpen] = useState(false);

  if (!family || !me) return null;

  const pendingInvites = members.filter((m) => m.pending_invite_id && !m.user_id);

  // Group members by role
  const grouped = ROLE_GROUPS.map((g) => ({
    ...g,
    members: members.filter((m) => g.roles.includes(m.role)),
  })).filter((g) => g.members.length > 0);

  const fc = colorOf(family.color);

  return (
    <div className="space-y-5 pb-4">
      {/* Warm family header */}
      <header
        className="rounded-3xl p-5 relative overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${fc.soft}, ${fc.soft}80)` }}
      >
        <div className="absolute -top-6 -left-6 h-24 w-24 rounded-full opacity-20" style={{ background: fc.hex }} />
        <div className="relative flex items-center gap-4">
          <div
            className="grid h-16 w-16 place-items-center rounded-3xl text-white font-bold text-2xl shrink-0 shadow-soft"
            style={{ background: fc.hex }}
          >
            {family.emoji ?? family.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-ink truncate">{family.name}</h1>
            <p className="text-sm text-ink-soft">
              {members.length} חברים{pendingInvites.length > 0 ? ` · ${pendingInvites.length} ממתינים` : ''}
            </p>
          </div>
          {me.is_guardian && (
            <button onClick={() => setSettingsOpen(true)} className="grid h-10 w-10 place-items-center rounded-full bg-surface/70 text-ink-soft hover:text-ink transition shadow-soft">
              <Settings size={18} />
            </button>
          )}
        </div>
      </header>

      {/* Add member button — very visible */}
      {me.is_guardian && (
        <button
          onClick={() => setAddOpen(true)}
          className="w-full rounded-2xl border-2 border-dashed border-coral/30 bg-coral-light/30 p-4 flex items-center gap-3 text-coral-dark hover:bg-coral-light/50 transition active:scale-[0.99]"
        >
          <div className="grid h-10 w-10 place-items-center rounded-full bg-coral text-white shrink-0">
            <Plus size={20} />
          </div>
          <div className="text-right">
            <div className="font-bold">הוסף בן משפחה</div>
            <div className="text-xs text-coral-dark/70">הזמינו מישהו חדש למשפחה</div>
          </div>
        </button>
      )}

      {/* Empty state when only 1 member */}
      {members.length <= 1 && (
        <div className="rounded-3xl bg-surface shadow-soft p-2">
          <EmptyState
            emoji="👨‍👩‍👧"
            title="המשפחה עדיין מתאספת"
            subtitle="הזמינו את בני המשפחה כדי להתחיל לתאם יחד."
            actions={
              me.is_guardian ? (
                <button onClick={() => setAddOpen(true)} className="btn-coral">הוסף בן משפחה</button>
              ) : undefined
            }
          />
        </div>
      )}

      {/* Hierarchy groups */}
      {members.length > 1 && (
        <div className="space-y-5">
          {grouped.map((g) => (
            <section key={g.id} className="animate-slide-up">
              <h2 className="flex items-center gap-2 text-sm font-bold text-ink-soft mb-2.5 px-1">
                <span>{g.emoji}</span>
                {g.label}
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {g.members.map((m) => (
                  <MemberCard
                    key={m.id}
                    member={m}
                    taskCount={tasks.filter((t) => t.assigned_to === m.id && t.status !== 'completed' && t.status !== 'cancelled').length}
                    pendingCount={approvals.filter((a) => a.requester_user_id === m.user_id && a.status === 'pending').length}
                    onClick={() => setOpenMember(m)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Single member when only one */}
      {members.length === 1 && (
        <div className="grid gap-2.5">
          {members.map((m) => (
            <MemberCard
              key={m.id}
              member={m}
              taskCount={tasks.filter((t) => t.assigned_to === m.id && t.status !== 'completed' && t.status !== 'cancelled').length}
              pendingCount={0}
              onClick={() => setOpenMember(m)}
            />
          ))}
        </div>
      )}

      {/* Invitations management */}
      {me.is_guardian && pendingInvites.length > 0 && (
        <button onClick={() => setInvitesOpen(true)} className="w-full text-center text-sm text-coral hover:text-coral-dark transition pt-2">
          {pendingInvites.length} הזמנות ממתינות →
        </button>
      )}

      {/* Modals */}
      <Modal open={!!openMember} onClose={() => setOpenMember(null)} title="פרטי חבר">
        {openMember && <MemberDetail member={openMember} />}
      </Modal>
      <AddMemberWizard open={addOpen} onClose={() => setAddOpen(false)} />
      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="הגדרות משפחה">
        <FamilySettings onDone={() => setSettingsOpen(false)} />
      </Modal>
      <Modal open={invitesOpen} onClose={() => setInvitesOpen(false)} title="הזמנות">
        <InvitesManager />
      </Modal>
    </div>
  );
}

function MemberCard({
  member, taskCount, pendingCount, onClick,
}: {
  member: FamilyMember;
  taskCount: number;
  pendingCount: number;
  onClick: () => void;
}) {
  const isPending = !member.user_id && member.pending_invite_id;
  const c = colorOf(member.color);

  return (
    <button
      onClick={onClick}
      className="text-right flex items-center gap-3 rounded-2xl bg-surface shadow-soft p-4 hover:shadow-card transition active:scale-[0.99]"
    >
      <div className="relative shrink-0">
        <Avatar name={member.name} color={member.color} size={48} />
        {isPending && (
          <span className="absolute -bottom-0.5 -left-0.5 h-3.5 w-3.5 rounded-full bg-amber border-2 border-surface" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-ink truncate">{member.name}</h4>
        <p className="text-xs text-ink-soft">
          {ROLE_EMOJI[member.role]} {ROLE_LABELS[member.role]}
          {member.relationship && ` · ${member.relationship}`}
          {member.age && ` · גיל ${member.age}`}
        </p>
        <div className="flex gap-2.5 mt-1 text-xs">
          {!isPending ? (
            <>
              {taskCount > 0 && <span className="text-ink-soft">{taskCount} משימות</span>}
              {pendingCount > 0 && <span className="text-amber-dark font-medium">{pendingCount} ממתינות</span>}
              {member.points > 0 && <span className="text-amber-dark font-medium">{member.points} נק׳</span>}
              {taskCount === 0 && pendingCount === 0 && member.points === 0 && <span className="text-ink-faint">פנוי כעת</span>}
            </>
          ) : (
            <span className="text-amber-dark font-medium">🟡 ממתין להצטרפות</span>
          )}
        </div>
      </div>
    </button>
  );
}

function MemberDetail({ member }: { member: FamilyMember }) {
  const { tasks, events, approvals, me, reloadMembers, family } = useFamily();
  const { signOut } = useAuth();
  const { show } = useToast();
  const isSelf = member.user_id === me?.user_id;
  const canSeeAll = me?.is_guardian || isSelf;
  const isPending = !member.user_id && member.pending_invite_id;

  const active = tasks.filter((t) => t.assigned_to === member.id && t.status !== 'completed' && t.status !== 'cancelled');
  const done = tasks.filter((t) => t.assigned_to === member.id && t.status === 'completed');
  const memberEvents = events.filter((e) => e.participants?.includes(member.id));
  const memberApprovals = approvals.filter((a) => a.requester_user_id === member.user_id && a.status === 'pending');

  async function removeMember() {
    if (!confirm(`להסיר את ${member.name} מהמשפחה?`)) return;
    await supabase.from('family_members').delete().eq('id', member.id);
    await reloadMembers();
    show('החבר הוסר');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Avatar name={member.name} color={member.color} size={64} />
        <div>
          <h3 className="text-lg font-bold text-ink">{member.name}</h3>
          <p className="text-sm text-ink-soft">
            {ROLE_EMOJI[member.role]} {ROLE_LABELS[member.role]}
            {member.relationship && ` · ${member.relationship}`}
          </p>
          {member.age && <p className="text-xs text-ink-faint">גיל {member.age}</p>}
        </div>
      </div>

      {isPending && (
        <div className="rounded-xl bg-amber-light text-amber-dark text-sm px-4 py-3 flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber" />
          ממתין להצטרפות — שתפו את קוד ההזמנה
        </div>
      )}

      {!isPending && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat value={active.length} label="פעילות" />
          <Stat value={done.length} label="הושלמו" />
          <Stat value={member.points} label="נקודות" />
        </div>
      )}

      {!isPending && canSeeAll && active.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-ink-faint mb-2">משימות פעילות</h4>
          <div className="space-y-1.5">
            {active.slice(0, 5).map((t) => (
              <div key={t.id} className="rounded-xl bg-cream px-3 py-2 text-sm text-ink">{t.title}</div>
            ))}
          </div>
        </div>
      )}

      {!isPending && memberApprovals.length > 0 && canSeeAll && (
        <div>
          <h4 className="text-xs font-bold text-ink-faint mb-2">בקשות ממתינות</h4>
          <div className="space-y-1.5">
            {memberApprovals.slice(0, 3).map((a) => (
              <div key={a.id} className="rounded-xl bg-grape-light text-grape-dark px-3 py-2 text-sm">{a.title}</div>
            ))}
          </div>
        </div>
      )}

      {!isPending && memberEvents.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-ink-faint mb-2">אירועים</h4>
          <div className="space-y-1.5">
            {memberEvents.slice(0, 5).map((e) => (
              <div key={e.id} className="rounded-xl bg-cream px-3 py-2 text-sm text-ink">{e.title}</div>
            ))}
          </div>
        </div>
      )}

      {/* Parent-only: permissions view */}
      {!isPending && me?.is_guardian && !isSelf && (
        <div className="rounded-xl bg-cream p-3">
          <h4 className="text-xs font-bold text-ink-faint mb-2">הרשאות</h4>
          <div className="flex flex-wrap gap-1.5">
            {member.is_guardian ? (
              <span className="rounded-full bg-grape-light text-grape-dark text-xs px-2.5 py-1 font-medium">שליטה מלאה</span>
            ) : (
              <>
                <span className="rounded-full bg-mint-light text-mint-dark text-xs px-2.5 py-1 font-medium">משימות</span>
                <span className="rounded-full bg-sky-light text-sky-dark text-xs px-2.5 py-1 font-medium">בקשות</span>
              </>
            )}
          </div>
        </div>
      )}

      {isSelf && (
        <button onClick={signOut} className="w-full h-11 rounded-xl bg-cream text-ink-soft font-medium hover:bg-black/5 transition">
          התנתקות
        </button>
      )}
      {me?.is_guardian && !isSelf && (
        <button onClick={removeMember} className="w-full h-11 rounded-xl bg-danger-light text-danger-dark font-medium hover:bg-danger/20 transition flex items-center justify-center gap-2">
          <Trash2 size={16} /> {isPending ? 'ביטול הזמנה' : 'הסרה מהמשפחה'}
        </button>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl bg-cream py-3">
      <div className="text-xl font-bold text-ink">{value}</div>
      <div className="text-xs text-ink-faint">{label}</div>
    </div>
  );
}

function InvitesManager() {
  const { familyId } = useFamily();
  const { show } = useToast();
  const [invites, setInvites] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!familyId) return;
    const { data } = await supabase.from('invitations').select('*').eq('family_id', familyId).order('created_at', { ascending: false });
    setInvites((data as Invitation[]) ?? []);
    setLoading(false);
  }

  useEffect(() => { void load(); }, [familyId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function revoke(id: string) {
    await supabase.from('invitations').update({ status: 'revoked' }).eq('id', id);
    void load();
    show('ההזמנה בוטלה');
  }

  async function resend(inv: Invitation) {
    const newCode = 'FAM-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    await supabase.from('invitations').insert({
      family_id: familyId,
      code: newCode,
      role: inv.role,
    });
    await supabase.from('invitations').update({ status: 'revoked' }).eq('id', inv.id);
    void load();
    show('ההזמנה נשלחה מחדש: ' + newCode);
  }

  async function copy(code: string) {
    await navigator.clipboard.writeText(code);
    show('הקוד הועתק');
  }

  if (loading) return <p className="text-sm text-ink-soft text-center py-6">טוען…</p>;

  return (
    <div className="space-y-2.5">
      {invites.length === 0 && <p className="text-sm text-ink-faint text-center py-6">אין הזמנות עדיין</p>}
      {invites.map((inv) => {
        const expired = new Date(inv.expires_at) < new Date();
        const statusMeta = inv.status === 'pending' && expired
          ? { label: 'פג תוקף', color: 'bg-danger-light text-danger-dark', dot: 'bg-danger' }
          : inv.status === 'pending'
          ? { label: 'ממתין', color: 'bg-amber-light text-amber-dark', dot: 'bg-amber' }
          : inv.status === 'accepted'
          ? { label: 'הצטרף', color: 'bg-mint-light text-mint-dark', dot: 'bg-mint' }
          : { label: 'בוטל', color: 'bg-black/5 text-ink-faint', dot: 'bg-ink-faint' };

        return (
          <div key={inv.id} className="rounded-2xl bg-cream p-4">
            <div className="flex items-center gap-3 mb-2">
              <code className="font-bold text-ink tracking-wide">{inv.code}</code>
              <span className="text-xs text-ink-soft">{ROLE_LABELS[inv.role]}</span>
              <span className={`text-xs mr-auto px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1.5 ${statusMeta.color}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                {statusMeta.label}
              </span>
            </div>
            {inv.status === 'pending' && !expired && (
              <div className="flex gap-2">
                <button onClick={() => copy(inv.code)} className="flex-1 h-8 rounded-lg bg-surface text-xs font-medium text-ink-soft hover:text-ink transition flex items-center justify-center gap-1.5">
                  <Copy size={13} /> העתק
                </button>
                <button onClick={() => resend(inv)} className="flex-1 h-8 rounded-lg bg-surface text-xs font-medium text-ink-soft hover:text-ink transition flex items-center justify-center gap-1.5">
                  <RefreshCw size={13} /> שלח מחדש
                </button>
                <button onClick={() => revoke(inv.id)} className="h-8 px-3 rounded-lg bg-surface text-xs font-medium text-danger hover:bg-danger/10 transition flex items-center gap-1.5">
                  <X size={13} />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function FamilySettings({ onDone }: { onDone: () => void }) {
  const { family, reloadMemberships } = useFamily();
  const { show } = useToast();
  const [name, setName] = useState(family?.name ?? '');
  const [emoji, setEmoji] = useState(family?.emoji ?? '');
  const [color, setColor] = useState(family?.color ?? 'coral');
  const [busy, setBusy] = useState(false);

  const EMOJI_CHOICES = ['🏡', '🌳', '💛', '⭐', '🌸', '🌈', '🏆', '🏰'];

  async function save() {
    if (!family) return;
    setBusy(true);
    const { error } = await supabase.from('families').update({ name, color, emoji: emoji || null }).eq('id', family.id);
    setBusy(false);
    if (error) { show('שגיאה בשמירה'); return; }
    await reloadMemberships();
    show('ההגדרות נשמרו');
    onDone();
  }

  return (
    <div className="space-y-5">
      <label className="block">
        <span className="block text-sm font-medium text-ink-soft mb-1.5">שם המשפחה</span>
        <input value={name} onChange={(e) => setName(e.target.value)} className="form-input" />
      </label>

      <div>
        <span className="block text-sm font-medium text-ink-soft mb-2">אימוג'י של המשפחה</span>
        <div className="flex flex-wrap gap-2">
          {EMOJI_CHOICES.map((e) => (
            <button
              key={e}
              onClick={() => setEmoji(e)}
              className={`h-11 w-11 rounded-xl text-xl grid place-items-center transition ${
                emoji === e ? 'bg-coral-light ring-2 ring-coral' : 'bg-cream hover:bg-black/5'
              }`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="block text-sm font-medium text-ink-soft mb-2">צבע המשפחה</span>
        <div className="flex flex-wrap gap-3">
          {COLOR_OPTIONS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className="h-10 w-10 rounded-full grid place-items-center transition"
              style={{ background: colorOf(c).hex, boxShadow: color === c ? `0 0 0 3px #FFF, 0 0 0 5px ${colorOf(c).hex}` : undefined }}
            >
              {color === c && <Check size={18} className="text-white" />}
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
