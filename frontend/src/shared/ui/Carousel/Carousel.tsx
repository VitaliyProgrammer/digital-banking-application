import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { prefersReducedMotion } from '@/shared/lib/prefersReducedMotion';
import { ChevronIcon } from '../icons';
import styles from './Carousel.module.css';

interface CarouselProps {
  'aria-label': string;
  /** The place of the chosen item: the row moves until the whole of it is seen. */
  current: number;
  /** The items, each one an <li>. */
  children: ReactNode;
}

/** A pixel of tolerance: with a zoomed page the browser scrolls to fractions of a pixel. */
const TOLERANCE = 1;

function behavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}

/** One row of items that never wraps: what does not fit is reached with the arrows, a swipe or the keyboard. */
export function Carousel({ 'aria-label': ariaLabel, current, children }: CarouselProps) {
  const { t } = useTranslation();
  const row = useRef<HTMLUListElement>(null);
  const [hidden, setHidden] = useState({ before: false, after: false });

  const measure = () => {
    const list = row.current;
    if (!list) {
      return;
    }
    const before = list.scrollLeft > TOLERANCE;
    const after = list.scrollLeft + list.clientWidth < list.scrollWidth - TOLERANCE;
    // The same object while nothing changes, so scrolling does not render the row again on every frame.
    setHidden((was) => (was.before === before && was.after === after ? was : { before, after }));
  };

  // The width of the row changes with the window, the width of its content with the number of the items.
  useEffect(() => {
    const list = row.current;
    if (!list || typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    for (const item of list.children) {
      observer.observe(item);
    }
    return () => observer.disconnect();
  }, [children]);

  // Not scrollIntoView: it would move the page up or down too.
  const shown = useRef(false);
  useEffect(() => {
    const list = row.current;
    const item = list?.children[current];
    if (!list || !item) {
      return;
    }
    const gutter = parseFloat(getComputedStyle(list).paddingLeft) || 0;
    const view = list.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    const tooFarLeft = box.left - (view.left + gutter);
    const tooFarRight = box.right - (view.right - gutter);
    const shift = tooFarLeft < 0 ? tooFarLeft : Math.max(tooFarRight, 0);
    if (Math.abs(shift) > TOLERANCE) {
      // The page opens with the chosen item already in its place.
      list.scrollBy?.({ left: shift, behavior: shown.current ? behavior() : 'instant' });
    }
    shown.current = true;
  }, [current]);

  /** As many items as are seen in full, so none of them is skipped. */
  const move = (direction: 1 | -1) => {
    const list = row.current;
    const [first, second] = list?.children ?? [];
    if (!list || !first || !second) {
      return;
    }
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    const gap = step - first.getBoundingClientRect().width;
    const gutter = parseFloat(getComputedStyle(list).paddingLeft) || 0;
    const whole = Math.max(1, Math.floor((list.clientWidth - 2 * gutter + gap + TOLERANCE) / step));
    list.scrollBy?.({ left: direction * whole * step, behavior: behavior() });
  };

  return (
    <div className={styles.carousel}>
      <ul ref={row} className={styles.row} aria-label={ariaLabel} onScroll={measure}>
        {children}
      </ul>
      {hidden.before && (
        <button
          type="button"
          className={cn(styles.arrow, styles.back)}
          aria-label={t('common.back')}
          onClick={() => move(-1)}
        >
          <ChevronIcon className={styles.icon} />
        </button>
      )}
      {hidden.after && (
        <button
          type="button"
          className={cn(styles.arrow, styles.forward)}
          aria-label={t('common.forward')}
          onClick={() => move(1)}
        >
          <ChevronIcon className={styles.icon} />
        </button>
      )}
    </div>
  );
}
