import { useState } from 'react';
import { ArrowLeft, Check, Copy, Loader2, Share2, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useFamily } from '@/context/FamilyContext';
import { useToast } from '@/components/ui/Toast';
import { COLOR_OPTIONS, colorOf, ROLE_LABELS, RELATIONSHIP_OPTIONS, ROLE_EMOJI } from '@/lib/colors';
import type { Role } from '@/lib/types';

interface AddMemberWizardProps {
  open: boolean;
  onClose: () => void;
}

type Step = 'role' | 'name' | 'relationship' | 'age' | 'color' | 'permissions' | 'invite';

const ROLE_PRESETS: { id: Role; emoji: string; label: string; desc: string; guardian: boolean }[] = [
  { id: 'parent', emoji: '👨‍👩‍👧', label: 'הורה / אפוטרופוס', desc: 'שליטה מלאה במשפחה', guardian: true },
  { id: 'teen', emoji: '🧑', label: 'בן נוער', desc: 'משימות + בקשות אישור', guardian: false },
  { id: 'child', emoji: '👦', label: 'ילד', desc: 'משימות בסיסיות + בקשות', guardian: false },
  { id: 'grandparent', emoji: '👵', label: 'סבא / סבתא', desc: 'צפייה + עידוד', guardian: false },
  { id: 'custom', emoji: '👤', label: 'בן משפחה אחר', desc: 'התאמה אישית', guardian: false },
];

export function AddMemberWizard({ open, onClose }: AddMemberWizardProps) {
  const { familyId, family, reloadMembers } = useFamily();
  const { show } = useToast();
  const [step, setStep] = useState<Step>('role');
  const [role, setRole] = useState<Role>('child');
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [age, setAge] = useState('');
  const [color, setColor] = useState('mint');
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setStep('role');
    setRole('child');
    setName('');
    setRelationship('');
    setAge('');
    setColor('mint');
    setInviteCode('');
    setError(null);
  }

  function close() {
    reset();
    onClose();
  }

  const steps: Step[] = ['role', 'name', 'relationship', 'age', 'color', 'permissions', 'invite'];
  const stepIdx = steps.indexOf(step);

  async function generateInvite() {
    if (!familyId) return;
    setBusy(true);
    setError(null);
    const code = 'FAM-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const { data: inv, error: invErr } = await supabase
      .from('invitations')
.insert({ family_id: familyId, invite_code: code, role })      .select()
      .single();
    setBusy(false);
    if (invErr || !inv) {
      setError('לא הצלחנו ליצור הזמנה, נסו שוב.');
      return;
    }
    setInviteCode(code);
    setStep('invite');
    await reloadMembers();
    show('ההזמנה נוצרה');
  }

  async function copyCode() {
    await navigator.clipboard.writeText(inviteCode);
    show('הקוד הועתק');
  }

  async function shareInvite() {
    const text = `הוזמנת למשפחת ${family?.name ?? ''} ב-Famly! קוד הזמנה: ${inviteCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'הזמנה ל-Famly', text });
      } catch { /* user cancelled */ }
    } else {
      await navigator.clipboard.writeText(text);
      show('ההזמנה הועתקה לשיתוף');
    }
  }

  function next() {
    setError(null);
    if (step === 'role') setStep('name');
    else if (step === 'name') {
      if (!name.trim()) { setError('נא להזין שם'); return; }
      setStep('relationship');
    } else if (step === 'relationship') setStep('age');
    else if (step === 'age') {
      if ((role === 'child' || role === 'teen') && !age) { /* encourage but don't block */ }
      setStep('color');
    } else if (step === 'color') setStep('permissions');
    else if (step === 'permissions') generateInvite();
  }

  function back() {
    setError(null);
    if (stepIdx > 0) setStep(steps[stepIdx - 1]);
  }

  const canNext = step !== 'name' || name.trim().length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-ink/40 animate-fade-in" onClick={close} aria-hidden />
      <div className="relative w-full max-w-lg bg-surface shadow-card rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto animate-sheet-up sm:animate-pop-in">
        {/* Header with progress */}
        <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur px-5 pt-5 pb-3 border-b border-black/5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-ink">הוספת בן משפחה</h2>
            <button onClick={close} className="text-sm text-ink-faint hover:text-ink transition">סגירה</button>
          </div>
          {step !== 'invite' && (
            <div className="flex gap-1">
              {steps.slice(0, -1).map((s, i) => (
                <div
                  key={s}
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    i <= stepIdx ? 'bg-coral' : 'bg-black/8'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="px-5 pb-6 pt-4">
          {/* STEP: role */}
          {step === 'role' && (
            <StepWrap title="את מי אתם רוצים להוסיף?" subtitle="בחרו את התפקיד שלו/שלה במשפחה">
              <div className="space-y-2.5">
                {ROLE_PRESETS.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => { setRole(r.id); setColor(r.id === 'parent' ? 'blue' : r.id === 'teen' ? 'grape' : 'mint'); }}
                    className={`w-full text-right flex items-center gap-3 rounded-2xl p-4 transition border-2 ${
                      role === r.id ? 'border-coral bg-coral-light/40' : 'border-transparent bg-cream hover:bg-black/5'
                    }`}
                  >
                    <span className="text-2xl">{r.emoji}</span>
                    <div className="flex-1">
                      <div className="font-semibold text-ink">{r.label}</div>
                      <div className="text-xs text-ink-soft">{r.desc}</div>
                    </div>
                    {role === r.id && <Check size={18} className="text-coral" />}
                  </button>
                ))}
              </div>
            </StepWrap>
          )}

          {/* STEP: name */}
          {step === 'name' && (
            <StepWrap title="מה השם שלו/שלה?" subtitle="כך יופיע במשפחה">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="לדוגמה: יובל"
                autoFocus
                className="form-input text-center text-lg"
                onKeyDown={(e) => e.key === 'Enter' && canNext && next()}
              />
            </StepWrap>
          )}

          {/* STEP: relationship */}
          {step === 'relationship' && (
            <StepWrap title="מה הקשר אליך?" subtitle="עוזר לארגן את המשפחה">
              <div className="flex flex-wrap gap-2">
                {RELATIONSHIP_OPTIONS.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRelationship(r)}
                    className={`px-4 h-10 rounded-full text-sm font-medium transition ${
                      relationship === r ? 'bg-coral text-white' : 'bg-cream text-ink-soft hover:bg-black/5'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </StepWrap>
          )}

          {/* STEP: age */}
          {step === 'age' && (
            <StepWrap
              title="מה הגיל?"
              subtitle={role === 'child' || role === 'teen' ? 'מומלץ למלא לילדים ובני נוער' : 'לא חובה למבוגרים'}
            >
              <input
                type="number"
                min={0}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="גיל"
                autoFocus
                className="form-input text-center text-lg w-32 mx-auto"
              />
            </StepWrap>
          )}

          {/* STEP: color */}
          {step === 'color' && (
            <StepWrap title="צבע זיהוי" subtitle="בחרו צבע שיזהה אותו/ה בכל האפליקציה">
              <div className="flex flex-wrap justify-center gap-3">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    aria-label={c}
                    className="h-11 w-11 rounded-full grid place-items-center transition active:scale-90"
                    style={{ background: colorOf(c).hex, boxShadow: color === c ? `0 0 0 3px #FFF, 0 0 0 5px ${colorOf(c).hex}` : undefined }}
                  >
                    {color === c && <Check size={18} className="text-white" />}
                  </button>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-center gap-2.5">
                <span className="text-sm text-ink-soft">תצוגה מקדימה:</span>
                <span
                  className="grid h-9 w-9 place-items-center rounded-full text-xs font-bold text-white"
                  style={{ background: colorOf(color).hex }}
                >
                  {(name || '?').charAt(0)}
                </span>
                <span className="font-medium text-ink">{name || 'שם'}</span>
              </div>
            </StepWrap>
          )}

          {/* STEP: permissions */}
          {step === 'permissions' && (
            <StepWrap title="מה הוא/היא יוכלו לעשות?" subtitle="ניתן לשנות גם בעתיד">
              <div className="rounded-2xl p-4" style={{ background: colorOf(role === 'parent' ? 'grape' : role === 'teen' ? 'sky' : 'mint').soft }}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">{ROLE_EMOJI[role]}</span>
                  <div>
                    <div className="font-bold text-ink">{ROLE_LABELS[role]}</div>
                    <div className="text-xs text-ink-soft">
                      {role === 'parent' || role === 'guardian' ? 'שליטה מלאה — ניהול, הזמנות, אישורים' : ''}
                      {role === 'teen' ? 'משימות אישיות + בקשות אישור' : ''}
                      {role === 'child' ? 'משימות בסיסיות + בקשות' : ''}
                      {role === 'grandparent' ? 'צפייה במשפחה + עידוד' : ''}
                      {role === 'custom' ? 'הרשאות בסיסיות' : ''}
                    </div>
                  </div>
                </div>
              </div>
            </StepWrap>
          )}

          {/* STEP: invite result */}
          {step === 'invite' && (
            <div className="text-center space-y-5 animate-pop-in">
              <div className="text-5xl">🎉</div>
              <div>
                <h3 className="text-xl font-bold text-ink">כמעט שם!</h3>
                <p className="text-sm text-ink-soft mt-1">שלחו ל{name} הזמנה להצטרף למשפחת {family?.name}</p>
              </div>
              <div className="rounded-2xl bg-cream p-5">
                <p className="text-xs text-ink-faint mb-2">קוד ההזמנה</p>
                <div className="flex items-center gap-2 justify-center">
                  <code className="text-2xl font-bold tracking-widest text-ink">{inviteCode}</code>
                  <button onClick={copyCode} className="grid h-11 w-11 place-items-center rounded-xl bg-coral text-white hover:bg-coral-dark transition active:scale-95">
                    <Copy size={18} />
                  </button>
                </div>
              </div>
              <button onClick={shareInvite} className="w-full h-12 rounded-xl bg-sky text-white font-semibold shadow-soft hover:bg-sky-dark transition flex items-center justify-center gap-2">
                <Share2 size={18} /> שתפו הזמנה
              </button>
              <button onClick={close} className="w-full h-11 rounded-xl bg-cream text-ink font-medium hover:bg-black/5 transition">
                סיום
              </button>
            </div>
          )}

          {/* Navigation */}
          {step !== 'invite' && (
            <div className="flex gap-2 mt-6">
              {stepIdx > 0 && (
                <button onClick={back} className="grid h-12 w-12 place-items-center rounded-xl bg-cream text-ink-soft hover:bg-black/5 transition">
                  <ArrowLeft size={18} className="rotate-180" />
                </button>
              )}
              <button
                onClick={next}
                disabled={busy || !canNext}
                className="flex-1 h-12 rounded-xl bg-coral text-white font-semibold shadow-float hover:bg-coral-dark active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {busy && <Loader2 size={18} className="animate-spin" />}
                {step === 'permissions' ? (
                  <><Sparkles size={16} /> צור הזמנה</>
                ) : (
                  'המשך'
                )}
              </button>
            </div>
          )}

          {error && <div className="mt-4 rounded-xl bg-danger-light text-danger-dark text-sm px-4 py-3 text-center">{error}</div>}
        </div>
      </div>
    </div>
  );
}

function StepWrap({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="animate-slide-up">
      <h3 className="text-lg font-bold text-ink text-center">{title}</h3>
      {subtitle && <p className="text-sm text-ink-soft text-center mt-1 mb-5">{subtitle}</p>}
      {!subtitle && <div className="mb-5" />}
      {children}
    </div>
  );
}
