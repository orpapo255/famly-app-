export type MemberColor =
  | 'coral'
  | 'blue'
  | 'grape'
  | 'mint'
  | 'peach'
  | 'sky'
  | 'amber'
  | 'green';

export type Role = 'parent' | 'guardian' | 'grandparent' | 'adult' | 'teen' | 'child' | 'custom';

export type Priority = 'critical' | 'high' | 'normal' | 'low';

export type TaskStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'waiting_for_approval'
  | 'overdue'
  | 'cancelled';

export interface Family {
  id: string;
  name: string;
  color: string;
  emoji: string | null;
  avatar_url: string | null;
  created_by: string;
  created_at: string;
}

export interface FamilyMember {
  id: string;
  family_id: string;
  user_id: string | null;
  name: string;
  role: Role;
  relationship: string | null;
  color: string;
  age: number | null;
  avatar_url: string | null;
  points: number;
  is_guardian: boolean;
  pending_invite_id: string | null;
  created_at: string;
}

export interface RecurringConfig {
  frequency: 'daily' | 'weekdays' | 'weekly' | 'monthly';
  weekdays?: number[];
  time?: string;
}

export interface Task {
  id: string;
  family_id: string;
  title: string;
  description: string;
  created_by: string;
  assigned_to: string | null;
  due_date: string | null;
  due_time: string | null;
  priority: Priority;
  status: TaskStatus;
  points: number;
  requires_approval: boolean;
  requires_proof: boolean;
  recurring: RecurringConfig | null;
  created_at: string;
  updated_at: string;
}

export interface FamilyEvent {
  id: string;
  family_id: string;
  title: string;
  description: string;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  location: string;
  participants: string[];
  reminder: string | null;
  preparation_minutes: number;
  created_by: string;
  created_at: string;
}

export interface Approval {
  id: string;
  family_id: string;
  requester_member_id: string | null;
  requester_user_id: string;
  approver_member_id: string | null;
  approver_user_id: string | null;
  title: string;
  description: string;
  requested_time: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  resolved_at: string | null;
}

export interface AppNotification {
  id: string;
  family_id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  created_at: string;
}

export interface Activity {
  id: string;
  family_id: string;
  actor_member_id: string | null;
  type: string;
  message: string;
  created_at: string;
}

export interface FamilyGoal {
  id: string;
  family_id: string;
  title: string;
  target: number;
  current_value: number;
  reward: string;
  created_at: string;
}

export interface Invitation {
  id: string;
  family_id: string;
  token: string;
  code: string;
  role: Role;
  invited_by: string | null;
  expires_at: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  created_at: string;
}
