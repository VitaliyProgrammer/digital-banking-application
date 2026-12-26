import { useEffect } from 'react';
import { usePageVisible } from '@/shared/lib/usePageVisible';
import type { TicketMessage } from '../api/supportApi';

/**
 * Tells the bank that the other side's newest message has been seen. A tab in the background has shown it to nobody,
 * so it waits until the tab is opened.
 */
export function useMarkRead(
  messages: TicketMessage[] | undefined,
  viewer: 'client' | 'staff',
  markRead: (messageId: string) => void,
) {
  const visible = usePageVisible();
  const newest = messages?.findLast(({ fromStaff }) => fromStaff === (viewer === 'client'));
  const unreadId = newest && !newest.read ? newest.id : undefined;

  useEffect(() => {
    if (visible && unreadId) {
      markRead(unreadId);
    }
  }, [visible, unreadId, markRead]);
}
