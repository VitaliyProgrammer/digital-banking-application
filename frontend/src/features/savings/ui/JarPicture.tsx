import { useId } from 'react';
import type { Currency } from '@/shared/lib/money';
import { jarLevel } from '../model/jarLevel';
import styles from './JarPicture.module.css';

const SIGNS: Record<Currency, string> = { UAH: '₴', USD: '$', EUR: '€' };

const GLASS =
  'M50 40 H110 C110 52 136 54 136 78 V138 A22 22 0 0 1 114 160 H46 A22 22 0 0 1 24 138 V78 C24 54 50 52 50 40 Z';
/** The inside of the glass: the savings fill it from the bottom up. */
const BOTTOM = 160;
const HEIGHT = 112;

/** From the bottom of the jar up: a coin is drawn only when the savings cover it. */
const COINS = [
  { x: 52, y: 143, tilt: -12 },
  { x: 82, y: 146, tilt: 6 },
  { x: 110, y: 141, tilt: 14 },
  { x: 67, y: 121, tilt: 10 },
  { x: 97, y: 119, tilt: -8 },
  { x: 81, y: 97, tilt: 4 },
];
const COIN_RADIUS = 13;

interface JarPictureProps {
  currency: Currency;
  /** Undefined: the jar is not opened yet, so it is empty and pale. */
  balance: number | undefined;
}

/** A glass jar with a slot in the lid. Only a picture: the balance is written next to it. */
export function JarPicture({ currency, balance }: JarPictureProps) {
  const id = useId();
  const level = jarLevel(balance ?? 0, currency);
  const surface = BOTTOM - HEIGHT * level;

  const coin = (x: number, y: number, tilt: number) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <circle r={COIN_RADIUS} fill={`url(#${id}-gold)`} stroke="#b7791f" strokeWidth="1" />
      <circle r={COIN_RADIUS - 3.2} fill="none" stroke="#fff3c4" strokeWidth="1.1" opacity="0.9" />
      <text className={styles.sign} y="4.8" textAnchor="middle">
        {SIGNS[currency]}
      </text>
    </g>
  );

  return (
    <svg
      className={styles.jar}
      viewBox="0 0 160 176"
      aria-hidden="true"
      data-currency={currency}
      data-opened={balance !== undefined}
    >
      <defs>
        <clipPath id={`${id}-glass`}>
          <path d={GLASS} />
        </clipPath>
        <linearGradient id={`${id}-savings`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.light} />
          <stop offset="1" className={styles.deep} />
        </linearGradient>
        <linearGradient id={`${id}-lid`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className={styles.light} />
          <stop offset="1" className={styles.deep} />
        </linearGradient>
        <radialGradient id={`${id}-gold`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="0.55" stopColor="#f6c445" />
          <stop offset="1" stopColor="#d9951a" />
        </radialGradient>
      </defs>

      <ellipse className={styles.ground} cx="80" cy="165" rx="56" ry="7" />
      {/* The next coin, half way into the slot. */}
      {balance !== undefined && coin(80, 15, 0)}

      <path className={styles.glass} d={GLASS} />
      {level > 0 && (
        <g clipPath={`url(#${id}-glass)`}>
          <g className={styles.savings} style={{ transform: `translateY(${surface}px)` }}>
            <path
              className={styles.backWave}
              d="M-80 0 Q-60 -8 -40 0 T0 0 T40 0 T80 0 T120 0 T160 0 T200 0 T240 0 V170 H-80 Z"
            />
            <path
              className={styles.wave}
              fill={`url(#${id}-savings)`}
              d="M-80 3 Q-60 10 -40 3 T0 3 T40 3 T80 3 T120 3 T160 3 T200 3 T240 3 V170 H-80 Z"
            />
          </g>
          {COINS.filter(({ y }) => y - COIN_RADIUS > surface).map(({ x, y, tilt }) => coin(x, y, tilt))}
        </g>
      )}

      <path className={styles.outline} d={GLASS} />
      <path className={styles.shine} d="M36 82 C36 72 42 67 48 64 M36 94 V128" />
      <rect x="42" y="22" width="76" height="19" rx="7" fill={`url(#${id}-lid)`} />
      <rect className={styles.lidShine} x="48" y="25.5" width="64" height="3" rx="1.5" />
      <rect className={styles.slot} x="63" y="21" width="34" height="4" rx="2" />
    </svg>
  );
}
