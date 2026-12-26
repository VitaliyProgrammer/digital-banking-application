import { useTranslation } from 'react-i18next';
import type { TicketMessage } from '../api/supportApi';

/** Who is looking at the conversation. */
export type Viewer = 'client' | 'staff';

/** Who wrote a message, in the words of the one who is looking. */
export function useAuthorOf(viewer: Viewer) {
  const { t } = useTranslation();

  return ({ fromStaff }: TicketMessage) => {
    if (fromStaff === (viewer === 'staff')) {
      return t('support.conversation.you');
    }
    return fromStaff ? t('support.conversation.bank') : t('support.conversation.client');
  };
}
