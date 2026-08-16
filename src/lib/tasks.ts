import { supabase } from '@/lib/supabase';
import { useFamily } from '@/context/FamilyContext';
import type { Task, TaskStatus, FamilyMember } from '@/lib/types';

function notifyGuardians(familyId: string, title: string, body: string) {
  // Fire-and-forget: send to all guardians in the family.
  supabase
    .from('family_members')
    .select('user_id')
    .eq('family_id', familyId)
    .eq('is_guardian', true)
    .then(({ data }) => {
      if (!data) return;
      const rows = data as Pick<FamilyMember, 'user_id'>[];
      const users = rows.filter((r) => r.user_id).map((r) => r.user_id as string);
      if (users.length === 0) return;
      supabase.from('notifications').insert(
        users.map((uid) => ({
          family_id: familyId,
          user_id: uid,
          type: 'approval_request',
          title,
          body,
        })),
      );
    });
}

export function useTaskActions() {
  const { familyId, me, memberById, reloadTasks, logActivity, reloadGoal } = useFamily();

  async function completeTask(task: Task) {
    if (!familyId) return;
    const optimistic: Task = { ...task, status: 'completed' };
    await supabase
      .from('tasks')
      .update({ status: 'completed' as TaskStatus, updated_at: new Date().toISOString() })
      .eq('id', task.id);
    if (task.points > 0 && task.assigned_to) {
      const assignee = memberById(task.assigned_to);
      if (assignee) {
        await supabase.from('family_members').update({ points: assignee.points + task.points }).eq('id', assignee.id);
        await supabase.from('points_transactions').insert({
          family_id: familyId,
          member_id: assignee.id,
          points: task.points,
          reason: `השלמת: ${task.title}`,
          task_id: task.id,
        });
      }
    }
    await reloadTasks();
    void optimistic;
    await logActivity(`${me?.name ?? 'מישהו'} השלים: ${task.title}`, 'task_completed');
    await reloadGoal();
  }

  async function updateTaskStatus(task: Task, status: TaskStatus) {
    await supabase.from('tasks').update({ status, updated_at: new Date().toISOString() }).eq('id', task.id);
    await reloadTasks();
  }

  async function deleteTask(task: Task) {
    await supabase.from('tasks').delete().eq('id', task.id);
    await reloadTasks();
  }

  async function postponeTask(task: Task) {
    if (!task.due_date) return;
    const d = new Date(task.due_date);
    d.setDate(d.getDate() + 1);
    const iso = d.toISOString().slice(0, 10);
    await supabase.from('tasks').update({ due_date: iso, updated_at: new Date().toISOString() }).eq('id', task.id);
    await reloadTasks();
  }

  async function reassignTask(task: Task, memberId: string) {
    await supabase.from('tasks').update({ assigned_to: memberId, updated_at: new Date().toISOString() }).eq('id', task.id);
    await reloadTasks();
  }

  return { completeTask, updateTaskStatus, deleteTask, postponeTask, reassignTask, notifyGuardians };
}
