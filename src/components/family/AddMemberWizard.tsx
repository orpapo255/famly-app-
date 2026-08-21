import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useFamily } from '@/context/FamilyContext';
import { useToast } from '@/components/ui/Toast';
import { ROLE_LABELS, ROLE_EMOJI } from '@/lib/colors';
import type { Role } from '@/lib/types';

interface AddMemberWizardProps {
  open: boolean;
  onClose: () => void;
}

type Step = 'role' | 'permissions' | 'invite';

const ROLE_PRESETS: {
  id: Role;
  emoji: string;
  label: string;
  desc: string;
}[] = [
  {
    id: 'parent',
    emoji: '👨‍👩‍👧',
    label: 'הורה / אפוטרופוס',
    desc: 'שליטה מלאה במשפחה',
  },
  {
    id: 'teen',
    emoji: '🧑',
    label: 'בן נוער',
    desc: 'משימות + בקשות אישור',
  },
  {
    id: 'child',
    emoji: '👦',
    label: 'ילד',
    desc: 'משימות בסיסיות + בקשות',
  },
  {
    id: 'grandparent',
    emoji: '👵',
    label: 'סבא / סבתא',
    desc: 'צפייה + עידוד',
  },
  {
    id: 'custom',
    emoji: '👤',
    label: 'בן משפחה אחר',
    desc: 'התאמה אישית',
  },
];

export function AddMemberWizard({
  open,
  onClose,
}: AddMemberWizardProps) {
  const { familyId, family } = useFamily();
  const { show } = useToast();

  const [step, setStep] = useState<Step>('role');
  const [role, setRole] = useState<Role>('child');

  // ההרשאה שתישמר בתוך invitations.permissions
  const [requiresApproval, setRequiresApproval] = useState(true);

  const [inviteCode, setInviteCode] = useState('');
  const [inviteLink, setInviteLink] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function reset() {
    setStep('role');
    setRole('child');
    setRequiresApproval(true);
    setInviteCode('');
    setInviteLink('');
    setError(null);
    setBusy(false);
  }

  function close() {
    reset();
    onClose();
  }

  async function generateInvite() {
    if (!familyId) {
      setError('לא נמצאה משפחה.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const code =
        'FAM-' +
        Math.random()
          .toString(36)
          .slice(2, 8)
          .toUpperCase();

      const expiresAt = new Date(
        Date.now() + 15 * 60 * 1000
      ).toISOString();

      const { data: inv, error: invErr } = await supabase
        .from('invitations')
        .insert({
          family_id: familyId,
          invite_code: code,
          role,
          expires_at: expiresAt,
        })
        .select()
        .single();

      if (invErr || !inv) {
        console.error('Invitation error:', invErr);

        setError(
          'לא הצלחנו ליצור הזמנה. בדוק את השגיאה ב-Console.'
        );

        return;
      }

      const link =
        `${window.location.origin}/join/${code}`;

      setInviteCode(code);
      setInviteLink(link);
      setStep('invite');

      show('ההזמנה נוצרה בהצלחה 🎉');
    } catch (err) {
      console.error('Generate invite error:', err);
      setError('אירעה שגיאה ביצירת ההזמנה.');
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!inviteLink) return;

    try {
      await navigator.clipboard.writeText(inviteLink);
      show('הקישור הועתק 📋');
    } catch {
      setError('לא הצלחנו להעתיק את הקישור.');
    }
  }

  async function shareInvite() {
    if (!inviteLink) return;

    const text =
      `הוזמנת להצטרף למשפחת ${family?.name ?? ''} ב-Famly! 👨‍👩‍👧‍👦\n\n` +
      `לחץ על הקישור כדי להצטרף:\n${inviteLink}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'הזמנה ל-Famly',
          text,
          url: inviteLink,
        });

        return;
      } catch {
        // המשתמש ביטל את השיתוף
      }
    }

    const whatsappUrl =
      `https://wa.me/?text=${encodeURIComponent(text)}`;

    window.open(
      whatsappUrl,
      '_blank',
      'noopener,noreferrer'
    );
  }

  function next() {
    setError(null);

    if (step === 'role') {
      setStep('permissions');
      return;
    }

    if (step === 'permissions') {
      generateInvite();
    }
  }

  function back() {
    setError(null);

    if (step === 'permissions') {
      setStep('role');
    }
  }

  const stepIndex =
    step === 'role'
      ? 0
      : step === 'permissions'
        ? 1
        : 2;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* רק לחיצה על הרקע סוגרת */}
      <div
        className="absolute inset-0 bg-ink/40 animate-fade-in"
        onClick={close}
        aria-hidden
      />

      <div className="relative w-full max-w-lg bg-surface shadow-card rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto animate-sheet-up sm:animate-pop-in">

        {/* HEADER */}
        <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur px-5 pt-5 pb-3 border-b border-black/5">
          <div className="flex items-center justify-between mb-3">
            <button
  type="button"
  onClick={close}
  aria-label="סגירה"
  className="w-10 h-10 rounded-full flex items-center justify-center text-ink-faint hover:text-ink hover:bg-black/5 active:scale-95 transition"
>
  <X size={20} />
</button>

  <h2 className="text-lg font-bold text-ink">
    הוספת בן משפחה
  </h2>

  <div className="w-10" />
</div>

          {step !== 'invite' && (
            <div className="flex gap-1">
              {[0, 1].map((index) => (
                <div
                  key={index}
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    index <= stepIndex
                      ? 'bg-coral'
                      : 'bg-black/8'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="px-5 pb-6 pt-4">

          {/* STEP 1 — ROLE */}
          {step === 'role' && (
            <StepWrap
              title="איזה תפקיד יש לבן המשפחה?"
              subtitle="התפקיד יקבע את ההרשאות הבסיסיות"
            >
              <div className="space-y-2.5">
                {ROLE_PRESETS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={`w-full text-right flex items-center gap-3 rounded-2xl p-4 transition border-2 ${
                      role === r.id
                        ? 'border-coral bg-coral-light/40'
                        : 'border-transparent bg-cream hover:bg-black/5'
                    }`}
                  >
                    <span className="text-2xl">
                      {r.emoji}
                    </span>

                    <div className="flex-1">
                      <div className="font-semibold text-ink">
                        {r.label}
                      </div>

                      <div className="text-xs text-ink-soft">
                        {r.desc}
                      </div>
                    </div>

                    {role === r.id && (
                      <Check
                        size={18}
                        className="text-coral"
                      />
                    )}
                  </button>
                ))}
              </div>
            </StepWrap>
          )}

          {/* STEP 2 — PERMISSIONS */}
          {step === 'permissions' && (
            <StepWrap
              title="הרשאות"
              subtitle="בחרו אילו פעולות ידרשו אישור"
            >
              <div className="rounded-2xl p-4 mb-4 bg-cream">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">
                    {ROLE_EMOJI[role]}
                  </span>

                  <div>
                    <div className="font-bold text-ink">
                      {ROLE_LABELS[role]}
                    </div>

                    <div className="text-xs text-ink-soft mt-1">
                      התפקיד שנבחר להזמנה
                    </div>
                  </div>
                </div>
              </div>

              {role !== 'parent' && (
                <button
                  type="button"
                  onClick={() =>
                    setRequiresApproval(
                      !requiresApproval
                    )
                  }
                  className={`w-full flex items-center gap-3 rounded-2xl p-4 border-2 transition text-right ${
                    requiresApproval
                      ? 'border-coral bg-coral-light/40'
                      : 'border-transparent bg-cream'
                  }`}
                >
                  <div
                    className={`h-6 w-6 rounded-md flex items-center justify-center border-2 ${
                      requiresApproval
                        ? 'bg-coral border-coral'
                        : 'border-black/20 bg-white'
                    }`}
                  >
                    {requiresApproval && (
                      <Check
                        size={16}
                        className="text-white"
                      />
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="font-semibold text-ink">
                      דורש אישור
                    </div>

                    <div className="text-xs text-ink-soft mt-1">
                      פעולות שמצריכות אישור יצטרכו אישור
                      של הורה/אפוטרופוס.
                    </div>
                  </div>
                </button>
              )}

              {role === 'parent' && (
                <div className="rounded-2xl bg-cream p-4 text-center">
                  <div className="text-2xl mb-2">
                    🔐
                  </div>

                  <div className="font-semibold text-ink">
                    הרשאות מלאות
                  </div>

                  <div className="text-sm text-ink-soft mt-1">
                    הורה / אפוטרופוס מקבל שליטה מלאה
                    במשפחה.
                  </div>
                </div>
              )}
            </StepWrap>
          )}

          {/* STEP 3 — INVITE */}
          {step === 'invite' && (
            <div className="text-center space-y-5 animate-pop-in">

              <div className="text-5xl">
                🎉
              </div>

              <div>
                <h3 className="text-xl font-bold text-ink">
                  ההזמנה מוכנה!
                </h3>

                <p className="text-sm text-ink-soft mt-1">
                  שלחו את הקישור לבן המשפחה.
                </p>
              </div>

              <div className="rounded-2xl bg-cream p-5">
                <p className="text-xs text-ink-faint mb-2">
                  קישור הזמנה
                </p>

                <div className="bg-white rounded-xl p-3 break-all text-sm font-medium text-ink">
                  {inviteLink}
                </div>

                <button
                  type="button"
                  onClick={copyLink}
                  className="mt-3 w-full h-11 rounded-xl bg-coral text-white font-semibold hover:bg-coral-dark transition flex items-center justify-center gap-2"
                >
                  <Copy size={18} />
                  העתק קישור
                </button>
              </div>

              <button
                type="button"
                onClick={shareInvite}
                className="w-full h-12 rounded-xl bg-sky text-white font-semibold shadow-soft hover:bg-sky-dark transition flex items-center justify-center gap-2"
              >
                <Share2 size={18} />
                שלח / שתף בוואטסאפ
              </button>

              <div className="rounded-xl bg-cream px-4 py-3 text-xs text-ink-soft">
                ⏱️ הקישור תקף ל־15 דקות.
              </div>

              <button
                type="button"
                onClick={close}
                className="w-full h-11 rounded-xl bg-cream text-ink font-medium hover:bg-black/5 transition"
              >
                סיום
              </button>
            </div>
          )}

          {/* NAVIGATION */}
          {step !== 'invite' && (
            <div className="flex gap-2 mt-6">

              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={back}
                  className="grid h-12 w-12 place-items-center rounded-xl bg-cream text-ink-soft hover:bg-black/5 transition"
                >
                  <ArrowLeft
                    size={18}
                    className="rotate-180"
                  />
                </button>
              )}

              <button
                type="button"
                onClick={next}
                disabled={busy}
                className="flex-1 h-12 rounded-xl bg-coral text-white font-semibold shadow-float hover:bg-coral-dark active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {busy && (
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />
                )}

                {step === 'permissions' ? (
                  <>
                    <Sparkles size={16} />
                    צור קישור הזמנה
                  </>
                ) : (
                  'המשך'
                )}
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl bg-danger-light text-danger-dark text-sm px-4 py-3 text-center">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StepWrap({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="animate-slide-up">
      <h3 className="text-lg font-bold text-ink text-center">
        {title}
      </h3>

      {subtitle && (
        <p className="text-sm text-ink-soft text-center mt-1 mb-5">
          {subtitle}
        </p>
      )}

      {!subtitle && <div className="mb-5" />}

      {children}
    </div>
  );
}