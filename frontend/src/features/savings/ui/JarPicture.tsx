import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import type { Currency } from '@/shared/lib/money';
import { depositNotes, jarNotes } from '../model/jarNotes';
import styles from './JarPicture.module.css';

const SIGNS: Record<Currency, string> = { UAH: '₴', USD: '$', EUR: '€' };

const GLASS =
  'M54 34 V48 C54 58 26 62 26 92 V184 C26 199 40 207 60 209 Q100 213 140 209 C160 207 174 199 174 184 V92 C174 62 146 58 146 48 V34';
/** A note a little bent, as real ones are; its centre is at 0, 0. */
const PAPER = 'M-23 -11 Q-11 -15 0 -12 T23 -12 L23 11 Q11 15 0 12 T-23 12 Z';

/** The middle of the jar's mouth: every note comes through it. */
const MOUTH_X = 100;
const NOTES_IN_LAYER = 3;
const LAYER_HEIGHT = 12.6;
/** So many notes lie in the wide part of the jar; above it the glass narrows, so every note has a place of its own. */
const WIDE_PART = 24;
const SHOULDERS_AND_NECK = [
  { x: 60, y: 85, tilt: -16 },
  { x: 139, y: 84, tilt: 14 },
  { x: 101, y: 81, tilt: -9 },
  { x: 67, y: 71, tilt: -24 },
  { x: 133, y: 71, tilt: 22 },
  { x: 98, y: 67, tilt: 12 },
  { x: 81, y: 58, tilt: -12 },
  { x: 120, y: 57, tilt: 9 },
  { x: 84, y: 47, tilt: 7 },
  { x: 116, y: 46, tilt: -11 },
];
/** A note whose centre is between these does not touch the glass. */
const LEFTMOST = 55;
const RIGHTMOST = 145;
/** Milliseconds between two falling notes. */
const OPENING_PACE = 60;
const DEPOSIT_PACE = 100;
/** The upper notes of the pile, on which the notes land that the drawn jar has no more room for. */
const TOP_NOTES = 6;

interface Place {
  x: number;
  y: number;
  tilt: number;
}

/** Where a note of the pile lies: from the bottom up, scattered, but every time the same. */
function placeOf(index: number): Place {
  const scatter = (step: number, spread: number) => (((index * step + 5) % 19) / 18 - 0.5) * spread;
  const above = SHOULDERS_AND_NECK[index - WIDE_PART];
  if (above) {
    return above;
  }
  const layer = Math.floor(index / NOTES_IN_LAYER);
  // Every other layer is shifted by a part of a note, otherwise the pile would be three neat stacks.
  const x = (layer % 2 === 0 ? 58 : 66) + 38 * (index % NOTES_IN_LAYER) + scatter(3, 14);
  return {
    x: Math.min(Math.max(x, LEFTMOST), RIGHTMOST),
    y: 185 - LAYER_HEIGHT * layer + scatter(16, 9),
    tilt: scatter(10, layer === 0 ? 30 : 84),
  };
}

interface FallingNoteProps {
  place: Place;
  delay: number;
  className: string | undefined;
  children: ReactNode;
}

/** Keeps the delay it appeared with: a new one would start its animation again with the next deposit. */
function FallingNote({ place: { x, y, tilt }, delay, className, children }: FallingNoteProps) {
  const [ownDelay] = useState(delay);
  const flight = {
    '--from-x': `${MOUTH_X - x}px`,
    '--from-y': `${-y}px`,
    animationDelay: `${ownDelay}ms`,
  } as CSSProperties;

  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={className} style={flight}>
        <g transform={`rotate(${tilt})`}>{children}</g>
      </g>
    </g>
  );
}

interface JarPictureProps {
  currency: Currency;
  balance: number;
  /** A jar that is not opened yet is pale. */
  opened: boolean;
}

/**
 * A glass jar with notes of the currency. The notes fall in one after another when the page opens, and with every
 * deposit: the bigger it is, the more of them. Some stay and raise the pile, the others only land on it, so a jar that is
 * drawn full still takes money. Only a picture: the balance is written next to it.
 */
export function JarPicture({ currency, balance, opened }: JarPictureProps) {
  const id = useId();
  const count = jarNotes(balance, currency);
  const [seen, setSeen] = useState({ balance, count, deposits: 0, pileBefore: 0, landing: 0 });
  if (seen.balance !== balance) {
    const deposited = balance - seen.balance;
    setSeen(
      deposited > 0
        ? {
            balance,
            count,
            deposits: seen.deposits + 1,
            pileBefore: seen.count,
            landing: Math.max(depositNotes(deposited, currency) - (count - seen.count), 0),
          }
        : { ...seen, balance, count },
    );
  }

  const pace = seen.deposits === 0 ? OPENING_PACE : DEPOSIT_PACE;
  const added = count - seen.pileBefore;

  const paper = (
    <>
      <path d={PAPER} className={styles.shadow} transform="translate(0.8 2.2)" />
      <path d={PAPER} fill={`url(#${id}-paper)`} className={styles.paper} />
      <path d={PAPER} className={styles.frame} transform="scale(0.86 0.74)" />
      <circle r="7.6" className={styles.medal} />
      <text className={styles.sign} y="4.4" textAnchor="middle">
        {SIGNS[currency]}
      </text>
    </>
  );

  return (
    <svg
      className={styles.jar}
      viewBox="0 0 200 222"
      aria-hidden="true"
      data-currency={currency}
      data-opened={opened}
    >
      <defs>
        <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className={styles.paperLight} />
          <stop offset="1" className={styles.paperDeep} />
        </linearGradient>
        {/* Glass is seen by its edges: they are darker, the middle is clear. */}
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className={styles.edge} stopOpacity="0.34" />
          <stop offset="0.1" className={styles.edge} stopOpacity="0.12" />
          <stop offset="0.5" className={styles.edge} stopOpacity="0.03" />
          <stop offset="0.88" className={styles.edge} stopOpacity="0.1" />
          <stop offset="1" className={styles.edge} stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        {/* The thread melts into the glass before it reaches the edge of the neck. */}
        <linearGradient id={`${id}-thread`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className={styles.threadStop} stopOpacity="0" />
          <stop offset="0.16" className={styles.threadStop} stopOpacity="0.5" />
          <stop offset="0.84" className={styles.threadStop} stopOpacity="0.5" />
          <stop offset="1" className={styles.threadStop} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-ground`}>
          <stop offset="0" className={styles.edge} stopOpacity="0.4" />
          <stop offset="1" className={styles.edge} stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="100" cy="211" rx="88" ry="9" fill={`url(#${id}-ground)`} />
      <path d={GLASS} className={styles.inside} />
      <ellipse cx="100" cy="32" rx="46" ry="8" className={styles.mouth} />

      {Array.from({ length: count }, (_, index) => (
        <FallingNote
          key={index}
          place={placeOf(index)}
          delay={(index - seen.pileBefore) * pace}
          className={styles.falling}
        >
          {paper}
        </FallingNote>
      ))}
      {seen.landing > 0 && (
        <g key={seen.deposits}>
          {Array.from({ length: seen.landing }, (_, index) => (
            <FallingNote
              key={index}
              place={placeOf(Math.max(count - 1 - (index % TOP_NOTES), 0))}
              delay={(added + index) * pace}
              className={styles.landing}
            >
              {paper}
            </FallingNote>
          ))}
        </g>
      )}

      <path d={GLASS} fill={`url(#${id}-glass)`} />
      {/* The thick bottom of the jar. */}
      <path
        d="M36 197 Q100 209 164 197 Q160 206 140 208 Q100 212 60 208 Q40 206 36 197 Z"
        className={styles.base}
      />
      <path d={GLASS} className={styles.outline} />
      {/* The rim with the thread of the lid. */}
      <path
        d="M56 42 Q100 52 144 42 M56 48 Q100 58 144 48"
        stroke={`url(#${id}-thread)`}
        className={styles.thread}
      />
      <path d="M54 32 A46 8 0 0 0 146 32" className={styles.rim} />
      <path d="M54 32 A46 8 0 0 1 146 32" className={styles.rimBack} />
      {/* Light from a window on the left, and its weaker answer on the right. */}
      <path
        d="M37 98 C37 82 45 74 56 69 C50 78 47 86 47 98 V168 C47 176 37 174 37 166 Z"
        fill={`url(#${id}-shine)`}
      />
      <path d="M163 96 V172" className={styles.answer} />
      <path d="M62 38 V47" className={styles.answer} />
    </svg>
  );
}
