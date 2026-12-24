import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { CheckIcon } from '@/shared/ui/icons';
import type { HomeService } from '../model/billsSchema';
import { CategoryIcon } from './CategoryIcon';
import styles from './ServicePicker.module.css';

interface ServicePickerProps {
  services: HomeService[];
  chosen: HomeService[];
  onToggle: (service: HomeService) => void;
}

/** What the client pays for this time: a tap adds a bill, one more takes it away. */
export function ServicePicker({ services, chosen, onToggle }: ServicePickerProps) {
  const { t } = useTranslation();

  return (
    <div className={styles.tiles}>
      {services.map((service) => {
        const isChosen = chosen.includes(service);
        return (
          <button
            key={service}
            type="button"
            className={cn(styles.tile, isChosen && styles.chosen)}
            aria-pressed={isChosen}
            onClick={() => onToggle(service)}
          >
            <CategoryIcon category={service} size="large" />
            {t(`payments.categories.${service}`)}
            {isChosen && (
              <span className={styles.check}>
                <CheckIcon size={12} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
