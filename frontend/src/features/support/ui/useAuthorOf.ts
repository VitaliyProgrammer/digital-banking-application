import { useTranslation } from 'react-i18next';
import type { TicketMessage } from '../api/supportApi';
import { supportAgentOf } from '../model/supportAgent';

/** Who is looking at the conversation. */
export type Viewer = 'client' | 'staff';

/** Who wrote a message. The specialist has the same name in both windows, so the employee knows it too. */
export function useAuthorOf(viewer: Viewer, ticketId: string) {
  const { t } = useTranslation();

  return ({ fromStaff }: TicketMessage) => {
    if (fromStaff) {
      return t(`support.agents.${supportAgentOf(ticketId)}`);
    }
    return viewer === 'client' ? t('support.conversation.you') : t('support.conversation.client');
  };
}
