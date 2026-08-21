import { useState } from 'react';
import { Home, Users, ArrowLeft, Loader2, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useFamily } from '@/context/FamilyContext';
import { COLOR_OPTIONS, colorOf } from '@/lib/colors';
import type { Role } from '@/lib/types';

type View = 'welcome' | 'create' | 'join';

const CREATE_ROLES: { label: string; role: Role }[] = [
  { label: 'אמא', role: 'parent' },
  { label: 'אבא', role: 'parent' },
  { label: 'הורה', role: 'parent' },
  { label: 'סבא/סבתא', role: 'grandparent' },
  { label: 'אחר', role: 'custom' },
];

export function Onboarding() {
  const [view, setView] = useState<View>('welcome');

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute -top-20 -left-10 h-56 w-56 rounded-full bg-mint-light blur-2xl opacity-70" />
      <div className="absolute top-32 -right-16 h-64 w-64 rounded-full bg-coral-light blur-2xl opacity-70" />
      <div className="relative max-w-md mx-auto px-6 py-10">
        {view === 'welcome' && <Welcome onCreate={() => setView('create')} onJoin={() => setView('join')} />}
        {view === 'create' && <CreateFamily onBack={() => setView('welcome')} />}
        {view === 'join' && <JoinFamily onBack={() => setView('welcome')} />}
      </div>
    </div>
  );
}

function Welcome({ onCreate, onJoin }: { onCreate: () => void; onJoin: () => void }) {
  const { signOut } = useAuth();
  return (
    <div className="animate-slide-up">
      <div className="text-center mb-10 pt-6">
        <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-3xl bg-coral text-white shadow-float text-3xl">
          🏡
        </div>
        <h1 className="text-2xl font-bold text-ink">בואו נתחיל</h1>
        <p className="mt-2 text-ink-soft">צרו משפחה חדשה או הצטרפו למשפחה קיימת</p>
      </div>

      <button
        onClick={onCreate}
        className="w-full text-right mb-4 rounded-3xl bg-surface shadow-card p-5 flex items-center gap-4 hover:shadow-float transition active:scale-[0.99]"
      >
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-coral-light text-coral-dark">
          <Home size={24} />
        </div>
        <div className="flex-1">
          <div className="font-bold text-ink">יצירת משפחה</div>
          <div className="text-sm text-ink-soft">פתחו בית חדש והזמינו את כולם</div>
        </div>
      </button>

      <button
        onClick={onJoin}
        className="w-full text-right rounded-3xl bg-surface shadow-card p-5 flex items-center gap-4 hover:shadow-float transition active:scale-[0.99]"
      >
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-light text-sky-dark">
          <Users size={24} />
        </div>
        <div className="flex-1">
          <div className="font-bold text-ink">הצטרפות למשפחה</div>
          <div className="text-sm text-ink-soft">יש לכם קוד הזמנה? הצטרפו כאן</div>
        </div>
      </button>

      <button onClick={signOut} className="w-full text-center mt-8 text-sm text-ink-faint hover:text-ink-soft transition">
        התנתקות
      </button>
    </div>
  );
}

function BackHeader({ onBack, title }: { onBack: () => void; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-8">
      <button
        onClick={onBack}
        className="grid h-10 w-10 place-items-center rounded-full bg-surface shadow-soft text-ink-soft hover:text-ink transition"
      >
        <ArrowLeft size={18} className="rotate-180" />
      </button>
      <h1 className="text-xl font-bold text-ink">{title}</h1>
    </div>
  );
}

function CreateFamily({ onBack }: { onBack: () => void }) {
  const { user } = useAuth();
  const { reloadMemberships, setFamilyId } = useFamily();
  const [familyName, setFamilyName] = useState('');
  const [myName, setMyName] = useState('');
  const [roleIdx, setRoleIdx] = useState(2);
  const [color, setColor] = useState('coral');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    if (!user) return;
    console.log('USER:', user);
console.log('USER ID:', user?.id);
    if (!familyName.trim() || !myName.trim()) {
      setError('נא למלא את שם המשפחה ואת השם שלך.');
      return;
    }
    setBusy(true);
    setError(null);
    const { data: fam, error: famErr } = await supabase
      .from('families')
      .insert({
  name: familyName.trim(),
  color,
  created_by: user.id,
})
      .select()
      .single();
    if (famErr || !fam) {
      setBusy(false);
      setError('לא הצלחנו ליצור את המשפחה, נסו שוב.');
      return;
    }
    const { error: memErr } = await supabase.from('family_members').insert({
      family_id: fam.id,
      user_id: user.id,
      name: myName.trim(),
      role: CREATE_ROLES[roleIdx].role,
      color,
      is_guardian: true,
    });
    if (memErr) {
      setBusy(false);
      setError('לא הצלחנו להשלים את ההרשמה, נסו שוב.');
      return;
    }
    await reloadMemberships();
    setFamilyId(fam.id);
    setBusy(false);
  }

  return (
    <div className="animate-slide-up">
      <BackHeader onBack={onBack} title="יצירת משפחה" />

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-ink mb-2">מה שם המשפחה שלכם?</label>
          <input
            value={familyName}
            onChange={(e) => setFamilyName(e.target.value)}
            placeholder="לדוגמה: משפחת כהן"
            className="w-full h-12 rounded-xl border border-black/10 bg-surface px-4 outline-none focus:border-coral focus:ring-2 focus:ring-coral/20 transition"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink mb-2">מה השם שלך?</label>
          <input
            value={myName}
            onChange={(e) => setMyName(e.target.value)}
            placeholder="השם שלך"
            className="w-full h-12 rounded-xl border border-black/10 bg-surface px-4 outline-none focus:border-coral focus:ring-2 focus:ring-coral/20 transition"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink mb-2">מה התפקיד שלך במשפחה?</label>
          <div className="flex flex-wrap gap-2">
            {CREATE_ROLES.map((r, i) => (
              <button
                key={r.label}
                onClick={() => setRoleIdx(i)}
                className={`px-4 h-10 rounded-full text-sm font-medium transition ${
                  roleIdx === i ? 'bg-coral text-white shadow-soft' : 'bg-surface text-ink-soft border border-black/10'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink mb-2">צבע המשפחה</label>
          <div className="flex flex-wrap gap-3">
            {COLOR_OPTIONS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                aria-label={c}
                className="h-10 w-10 rounded-full grid place-items-center transition"
                style={{ background: colorOf(c).hex, boxShadow: color === c ? `0 0 0 3px #FFF, 0 0 0 5px ${colorOf(c).hex}` : undefined }}
              >
                {color === c && <Check size={18} className="text-white" />}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="rounded-xl bg-danger-light text-danger-dark text-sm px-4 py-3">{error}</div>}

        <button
          onClick={create}
          disabled={busy}
          className="w-full h-12 rounded-xl bg-coral text-white font-semibold shadow-float hover:bg-coral-dark active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {busy && <Loader2 size={18} className="animate-spin" />}
          יצירת המשפחה
        </button>
      </div>
    </div>
  );
}

function JoinFamily({ onBack }: { onBack: () => void }) {
  const { reloadMemberships, setFamilyId } = useFamily();
  const [code, setCode] = useState('');
  const [myName, setMyName] = useState('');
  const [preview, setPreview] = useState<{ family_id: string; family_name: string; family_color: string; role: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function lookup() {
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    const { data, error: rpcErr } = await supabase.rpc('preview_invite', { invite_code: code.trim() });
    setBusy(false);
  if (rpcErr || !data) {
  console.error('JOIN ERROR:', rpcErr);
  console.error('JOIN DATA:', data);
  setError(rpcErr?.message ?? 'לא הצלחנו לצרף אתכם, נסו שוב.');
  return;
}
    setPreview(data[0]);
  }

  async function join() {
    if (!preview || !myName.trim()) {
      setError('נא להזין את השם שלך.');
      return;
    }
    setBusy(true);
    setError(null);
    const { data, error: rpcErr } = await supabase.rpc('join_family_with_code', {
      invite_code: code.trim(),
      member_name: myName.trim(),
    });
    setBusy(false);
    if (rpcErr || !data) {
      setError('לא הצלחנו לצרף אתכם, נסו שוב.');
      return;
    }
    await reloadMemberships();
    setFamilyId(data as string);
  }

  return (
    <div className="animate-slide-up">
      <BackHeader onBack={onBack} title="הצטרפות למשפחה" />

      {!preview ? (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-ink mb-2">קוד הזמנה</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="לדוגמה: FAM-8XK2"
              dir="ltr"
              className="w-full h-12 rounded-xl border border-black/10 bg-surface px-4 text-center tracking-widest font-semibold outline-none focus:border-sky focus:ring-2 focus:ring-sky/20 transition"
            />
          </div>
          {error && <div className="rounded-xl bg-danger-light text-danger-dark text-sm px-4 py-3">{error}</div>}
          <button
            onClick={lookup}
            disabled={busy || !code.trim()}
            className="w-full h-12 rounded-xl bg-sky text-white font-semibold shadow-soft hover:bg-sky-dark active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {busy && <Loader2 size={18} className="animate-spin" />}
            בדיקת הקוד
          </button>
        </div>
      ) : (
        <div className="space-y-6 animate-pop-in">
          <div className="rounded-3xl bg-surface shadow-card p-6 text-center">
            <div className="text-4xl mb-3">🏡</div>
            <div className="text-sm text-ink-soft">הוזמנתם למשפחת</div>
            <div className="text-xl font-bold text-ink">{preview.family_name}</div>
            <p className="text-xs text-ink-faint mt-2">אתם עומדים להצטרף למרחב המשפחתי שלכם.</p>
            <div className="inline-flex items-center gap-1.5 mt-3 rounded-full bg-cream px-3 py-1 text-xs text-ink-soft">
              <span className="h-2 w-2 rounded-full" style={{ background: colorOf(preview.family_color).hex }} />
              תפקיד: {preview.role === 'parent' ? 'הורה' : preview.role === 'teen' ? 'נער/ה' : preview.role === 'child' ? 'ילד/ה' : preview.role === 'grandparent' ? 'סבא/סבתא' : 'בן משפחה'}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink mb-2">איך קוראים לך?</label>
            <input
              value={myName}
              onChange={(e) => setMyName(e.target.value)}
              placeholder="השם שלך"
              className="w-full h-12 rounded-xl border border-black/10 bg-surface px-4 outline-none focus:border-sky focus:ring-2 focus:ring-sky/20 transition"
            />
          </div>
          {error && <div className="rounded-xl bg-danger-light text-danger-dark text-sm px-4 py-3">{error}</div>}
          <button
            onClick={join}
            disabled={busy}
            className="w-full h-12 rounded-xl bg-mint text-white font-semibold shadow-soft hover:bg-mint-dark active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {busy && <Loader2 size={18} className="animate-spin" />}
            🎉 הצטרף למשפחה
          </button>
          <button
            onClick={onBack}
            className="w-full text-center text-sm text-ink-faint hover:text-ink-soft transition"
          >
            לא עכשיו
          </button>
        </div>
      )}
    </div>
  );
}
