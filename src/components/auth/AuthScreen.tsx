import { useState } from 'react';
import { Home, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('הסיסמה חייבת להכיל לפחות 6 תווים.');
      return;
    }
    setBusy(true);
   const fn = mode === 'signup' ? signUp : signIn;
const { error } = await fn(email.trim(), password);

setBusy(false);

if (error) {
  setError(error);
  return;
}

if (mode === 'signup') {
  setEmailSent(true);
}
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="relative flex-1 flex flex-col items-center justify-center px-6 py-12 overflow-hidden">
        <div className="absolute -top-16 -right-10 h-56 w-56 rounded-full bg-coral-light blur-2xl opacity-70" />
        <div className="absolute top-24 -left-16 h-64 w-64 rounded-full bg-sky-light blur-2xl opacity-70" />
        <div className="absolute bottom-0 right-1/3 h-52 w-52 rounded-full bg-amber-light blur-2xl opacity-60" />

        <div className="relative w-full max-w-md">
          <div className="text-center mb-8">
            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-coral text-white shadow-float">
              <Home size={30} />
            </div>
            <h1 className="text-3xl font-bold text-ink">ברוכים הבאים ל-Famly</h1>
            <p className="mt-2 text-ink-soft">בית אחד. משפחה אחת. הכול מתואם.</p>
          </div>

          <div className="rounded-3xl bg-surface shadow-card p-6">
            <div className="grid grid-cols-2 gap-1 p-1 bg-cream rounded-2xl mb-5">
              <button
                onClick={() => { setMode('signup'); setError(null); }}
                className={`h-10 rounded-xl text-sm font-semibold transition ${
                  mode === 'signup' ? 'bg-surface text-ink shadow-soft' : 'text-ink-soft'
                }`}
              >
                יצירת חשבון
              </button>
              <button
                onClick={() => { setMode('signin'); setError(null); }}
                className={`h-10 rounded-xl text-sm font-semibold transition ${
                  mode === 'signin' ? 'bg-surface text-ink shadow-soft' : 'text-ink-soft'
                }`}
              >
                כניסה
              </button>
            </div>
{emailSent && (
  <div className="mb-5 rounded-2xl bg-sky-light p-5 text-center">
    <div className="text-4xl mb-3">📧</div>

    <h2 className="text-xl font-bold text-ink">
      בדוק את האימייל שלך
    </h2>

    <p className="mt-2 text-sm text-ink-soft">
      שלחנו לך קישור לאימות החשבון.
    </p>

    <p className="mt-2 text-sm text-ink-faint" dir="ltr">
      {email}
    </p>

    <button
      type="button"
      onClick={() => {
        setEmailSent(false);
        setMode('signin');
        setError(null);
      }}
      className="mt-4 text-sm font-semibold text-coral"
    >
      אימתי את האימייל — עבור להתחברות
    </button>
  </div>
)}
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink-soft mb-1.5">אימייל</label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-12 rounded-xl border border-black/10 bg-cream/50 px-4 text-ink outline-none focus:border-coral focus:ring-2 focus:ring-coral/20 transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink-soft mb-1.5">סיסמה</label>
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="לפחות 6 תווים"
                  className="w-full h-12 rounded-xl border border-black/10 bg-cream/50 px-4 text-ink outline-none focus:border-coral focus:ring-2 focus:ring-coral/20 transition"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-danger-light text-danger-dark text-sm px-4 py-3">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-12 rounded-xl bg-coral text-white font-semibold shadow-float hover:bg-coral-dark active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy && <Loader2 size={18} className="animate-spin" />}
                {mode === 'signup' ? 'המשך' : 'כניסה לחשבון'}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-ink-faint mt-6">
            הצטרפות למשפחה מתבצעת רק דרך הזמנה מבן משפחה.
          </p>
        </div>
      </div>
    </div>
  );
}
