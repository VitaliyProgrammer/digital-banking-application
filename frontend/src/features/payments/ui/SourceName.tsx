import { Iban } from '@/shared/ui/Iban/Iban';
import type { TransferSource } from './SourcePicker';
import styles from './SourceName.module.css';

/** "Гривневий рахунок UA21 … 6001": where the money left from, on a receipt. */
export function SourceName({ source }: { source: TransferSource }) {
  return (
    <>
      {source.name}{' '}
      <span className={styles.number}>
        <Iban>{source.number}</Iban>
      </span>
    </>
  );
}
