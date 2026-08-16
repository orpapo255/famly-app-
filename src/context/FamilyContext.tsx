import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type {
  Family, FamilyMember, Task, FamilyEvent, Approval,
  AppNotification, Activity, FamilyGoal,
} from '@/lib/types';

interface FamilyContextValue {
  loading: boolean;
  families: Family[];
  familyId: string | null;
  setFamilyId: (id: string) => void;
  family: Family | null;
  me: FamilyMember | null;
  members: FamilyMember[];
  tasks: Task[];
  events: FamilyEvent[];
  approvals: Approval[];
  goal: FamilyGoal | null;
  activities: Activity[];
  notifications: AppNotification[];
  reloadMemberships: () => Promise<void>;
  reloadFamilyData: () => Promise<void>;
  reloadTasks: () => Promise<void>;
  reloadEvents: () => Promise<void>;
  reloadApprovals: () => Promise<void>;
  reloadMembers: () => Promise<void>;
  reloadGoal: () => Promise<void>;
  reloadActivity: () => Promise<void>;
  reloadNotifications: () => Promise<void>;
  logActivity: (message: string, type?: string) => Promise<void>;
  memberById: (id: string | null) => FamilyMember | null;
}

const FamilyContext = createContext<FamilyContextValue | undefined>(undefined);
const STORAGE_KEY = 'famly.currentFamily';

export function FamilyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [families, setFamilies] = useState<Family[]>([]);
  const [familyId, setFamilyIdState] = useState<string | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<FamilyEvent[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [goal, setGoal] = useState<FamilyGoal | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const setFamilyId = useCallback((id: string) => {
    localStorage.setItem(STORAGE_KEY, id);
    setFamilyIdState(id);
  }, []);

  const reloadMemberships = useCallback(async () => {
    if (!user) return;
    const { data: memberRows } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', user.id);
    const ids = (memberRows ?? []).map((r) => r.family_id);
    if (ids.length === 0) {
      setFamilies([]);
      setFamilyIdState(null);
      return;
    }
    const { data: fams } = await supabase
      .from('families')
      .select('*')
      .in('id', ids)
      .order('created_at', { ascending: true });
    const list = (fams ?? []) as Family[];
    setFamilies(list);
    const stored = localStorage.getItem(STORAGE_KEY);
    const pick = list.find((f) => f.id === stored)?.id ?? list[0]?.id ?? null;
    setFamilyIdState(pick);
    if (pick) localStorage.setItem(STORAGE_KEY, pick);
  }, [user]);

  const reloadMembers = useCallback(async () => {
    if (!familyId) return;
    const { data } = await supabase
      .from('family_members')
      .select('*')
      .eq('family_id', familyId)
      .order('created_at', { ascending: true });
    setMembers((data ?? []) as FamilyMember[]);
  }, [familyId]);

  const reloadTasks = useCallback(async () => {
    if (!familyId) return;
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('family_id', familyId)
      .order('created_at', { ascending: false });
    setTasks((data ?? []) as Task[]);
  }, [familyId]);

  const reloadEvents = useCallback(async () => {
    if (!familyId) return;
    const { data } = await supabase
      .from('events')
      .select('*')
      .eq('family_id', familyId)
      .order('event_date', { ascending: true });
    setEvents((data ?? []) as FamilyEvent[]);
  }, [familyId]);

  const reloadApprovals = useCallback(async () => {
    if (!familyId) return;
    const { data } = await supabase
      .from('approvals')
      .select('*')
      .eq('family_id', familyId)
      .order('created_at', { ascending: false });
    setApprovals((data ?? []) as Approval[]);
  }, [familyId]);

  const reloadGoal = useCallback(async () => {
    if (!familyId) return;
    const { data } = await supabase
      .from('family_goals')
      .select('*')
      .eq('family_id', familyId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    setGoal((data as FamilyGoal) ?? null);
  }, [familyId]);

  const reloadActivity = useCallback(async () => {
    if (!familyId) return;
    const { data } = await supabase
      .from('activity_log')
      .select('*')
      .eq('family_id', familyId)
      .order('created_at', { ascending: false })
      .limit(30);
    setActivities((data ?? []) as Activity[]);
  }, [familyId]);

  const reloadNotifications = useCallback(async () => {
    if (!familyId || !user) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('family_id', familyId)
      .order('created_at', { ascending: false })
      .limit(40);
    setNotifications((data ?? []) as AppNotification[]);
  }, [familyId, user]);

  const reloadFamilyData = useCallback(async () => {
    await Promise.all([
      reloadMembers(),
      reloadTasks(),
      reloadEvents(),
      reloadApprovals(),
      reloadGoal(),
      reloadActivity(),
      reloadNotifications(),
    ]);
  }, [reloadMembers, reloadTasks, reloadEvents, reloadApprovals, reloadGoal, reloadActivity, reloadNotifications]);

  const me = members.find((m) => m.user_id === user?.id) ?? null;

  const logActivity = useCallback(
    async (message: string, type = 'general') => {
      if (!familyId) return;
      await supabase.from('activity_log').insert({
        family_id: familyId,
        actor_member_id: me?.id ?? null,
        type,
        message,
      });
      await reloadActivity();
    },
    [familyId, me?.id, reloadActivity],
  );

  const memberById = useCallback(
    (id: string | null) => members.find((m) => m.id === id) ?? null,
    [members],
  );

  useEffect(() => {
    if (!user) {
      setFamilies([]);
      setFamilyIdState(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    reloadMemberships().finally(() => setLoading(false));
  }, [user, reloadMemberships]);

  useEffect(() => {
    if (familyId) reloadFamilyData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familyId]);

  const family = families.find((f) => f.id === familyId) ?? null;

  return (
    <FamilyContext.Provider
      value={{
        loading,
        families,
        familyId,
        setFamilyId,
        family,
        me,
        members,
        tasks,
        events,
        approvals,
        goal,
        activities,
        notifications,
        reloadMemberships,
        reloadFamilyData,
        reloadTasks,
        reloadEvents,
        reloadApprovals,
        reloadMembers,
        reloadGoal,
        reloadActivity,
        reloadNotifications,
        logActivity,
        memberById,
      }}
    >
      {children}
    </FamilyContext.Provider>
  );
}

export function useFamily() {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error('useFamily must be used within FamilyProvider');
  return ctx;
}
