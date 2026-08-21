import { AuthProvider, useAuth } from '@/context/AuthContext';
import { FamilyProvider, useFamily } from '@/context/FamilyContext';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { Onboarding } from '@/components/onboarding/Onboarding';
import { AppShell } from '@/components/AppShell';
import { Skeleton } from '@/components/ui/Skeleton';

function Gate() {
  const { user, loading } = useAuth();
  const { loading: familyLoading, families } = useFamily();

  if (loading || familyLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-cream">
        <div className="w-full max-w-sm space-y-3 px-6">
          <Skeleton className="h-12 w-12 rounded-2xl mx-auto" />
          <Skeleton className="h-4 w-32 mx-auto" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!user) return <AuthScreen />;
  if (families.length === 0) return <Onboarding />;
return (
    <AppShell />
  );
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <FamilyProvider>
          <Gate />
        </FamilyProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
