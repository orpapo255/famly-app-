import { useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useFamily } from '@/context/FamilyContext';
import { supabase } from '@/lib/supabase';
import { Modal } from '@/components/ui/Modal';
import { relativeTime } from '@/lib/date';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function NotificationsPanel({ open, onClose }: Props) {
  const { notifications, reloadNotifications, me } = useFamily();

  useEffect(() => {
    if (open && notifications.some((n) => !n.read)) {
      const ids = notifications.filter((n) => !n.read).map((n) => n.id);
      supabase.from('notifications').update({ read: true }).in('id', ids).then(() => reloadNotifications());
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal open={open} onClose={onClose} title="הודעות" maxWidth="max-w-md">
      {notifications.length === 0 ? (
        <div className="text-center py-10">
          <Bell size={32} className="mx-auto text-ink-faint mb-3" />
          <p className="text-sm text-ink-soft">אין הודעות חדשות</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div key={n.id} className={`rounded-xl p-3 ${n.read ? 'bg-cream' : 'bg-coral-light/50'}`}>
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-semibold text-ink">{n.title}</h4>
                <span className="text-[10px] text-ink-faint shrink-0">{relativeTime(n.created_at)}</span>
              </div>
              {n.body && <p className="text-xs text-ink-soft mt-0.5">{n.body}</p>}
            </div>
          ))}
        </div>
      )}
      {me && (
        <p className="text-[10px] text-ink-faint text-center mt-4">ההודעות מתעדכנות בכל כניסה למשפחה</p>
      )}
    </Modal>
  );
}
