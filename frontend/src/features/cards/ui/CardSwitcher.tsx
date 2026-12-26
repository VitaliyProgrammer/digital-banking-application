import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import type { Card } from '../api/cardsApi';
import styles from './CardSwitcher.module.css';

interface CardSwitcherProps {
  cards: Card[];
  selectedId: string | undefined;
  /** Names beside the digits: where the client may not remember which card it is. */
  named?: boolean;
  disabled?: boolean;
  className?: string;
  'aria-label': string;
  onSelect: (cardId: string) => void;
}

/** The client's cards in miniature, one of them chosen. */
export function CardSwitcher({
  cards,
  selectedId,
  onSelect,
  named = false,
  disabled,
  className,
  'aria-label': ariaLabel,
}: CardSwitcherProps) {
  const { t } = useTranslation();

  return (
    <div className={cn(styles.switcher, className)} role="group" aria-label={ariaLabel}>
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
            disabled={disabled}
            onClick={() => onSelect(card.id)}
          >
            <span data-card-type={card.type} className={styles.thumb} aria-hidden="true" />
            {named ? name : digits}
          </button>
        );
      })}
    </div>
  );
}
