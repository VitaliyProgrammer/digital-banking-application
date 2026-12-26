import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import type { TicketDetails } from '../api/supportApi';
import styles from './ConversationPanel.module.css';
import { MessageList } from './MessageList';
import { TicketStatusPill } from './TicketStatusPill';

interface ConversationPanelProps {
  details: TicketDetails | undefined;
  failed: boolean;
  viewer: 'client' | 'staff';
  /** What can be done with the ticket, under its messages. */
  children?: ReactNode;
}

/** A ticket as a chat, the same for the client and for the employee. */
export function ConversationPanel({ details, failed, viewer, children }: ConversationPanelProps) {
  const { t } = useTranslation();

  if (!details) {
    return (
      <Panel className={styles.panel}>
        {failed ? (
          <PanelMessage>{t('support.conversation.loadFailed')}</PanelMessage>
        ) : (
          <BrandLoader area="section" />
        )}
      </Panel>
    );
  }

  return (
    <Panel className={styles.panel}>
      <div className={styles.header}>
        <PanelTitle className={styles.subject}>{details.ticket.subject}</PanelTitle>
        <TicketStatusPill status={details.ticket.status} />
      </div>
      <MessageList messages={details.messages} viewer={viewer} />
      {children}
    </Panel>
  );
}
