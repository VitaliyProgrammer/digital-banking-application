import { useTranslation } from 'react-i18next';
import type { Card } from '@/features/cards/api/cardsApi';
import { cn } from '@/shared/lib/cn';
import styles from './CardSwitcher.module.css';

interface CardSwitcherProps {
  cards: Card[];
  selectedId: string;
  onSelect: (cardId: string) => void;
}

/** The client's cards in miniature: the chosen one fills the home screen. */
export function CardSwitcher({ cards, selectedId, onSelect }: CardSwitcherProps) {
  const { t } = useTranslation();

  return (
    <div className={styles.switcher} role="group" aria-label={t('home.card.choose')}>
      {cards.map((card) => {
        const chosen = card.id === selectedId;
        const digits = card.maskedNumber.slice(-4);
        const name = `${t(`cards.types.${card.type}`)} •• ${digits}`;
        return (
          <button
            key={card.id}
            type="button"
            className={cn(styles.card, chosen && styles.chosen)}
            aria-pressed={chosen}
            aria-label={name}
            title={name}
            onClick={() => onSelect(card.id)}
          >
            <span data-card-type={card.type} className={styles.thumb} aria-hidden="true" />
            {digits}
          </button>
        );
      })}
    </div>
  );
}
