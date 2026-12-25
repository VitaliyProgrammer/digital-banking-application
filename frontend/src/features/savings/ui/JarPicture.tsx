import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react';
import type { Currency } from '@/shared/lib/money';
import { flyingCash, keepCoins, lyingCash, turnsOf, type Cash } from '../model/jarMoney';
import { coinAt, MOUTH_X, noteAt, WIDE_PART, type Place } from '../model/jarPlaces';
import { saveCoins, savedCoins } from '../model/savedCoins';
import { JarLid } from './JarLid';
import styles from './JarPicture.module.css';

const SIGNS: Record<Currency, string> = { UAH: '₴', USD: '$', EUR: '€' };

const GLASS =
  'M54 34 V46 C54 62 26 64 26 94 V182 C26 200 40 208 62 208.5 C86 210 114 210 138 208.5 C160 208 174 200 174 182 V94 C174 64 146 62 146 46 V34';
/** A note a little bent, as real ones are; its centre is at 0, 0. */
const PAPER = 'M-23 -11 Q-11 -15 0 -12 T23 -12 L23 11 Q11 15 0 12 T-23 12 Z';

/** Milliseconds: the lid opens, the money flies one after another, the lid closes. */
const LID_OPENS = 450;
const FLIGHT = 900;
const DEPOSIT_PACE = 110;
/** All the money of the jar falls in when the page opens, so it is quicker. */
const OPENING_PACE = 60;

type Motion = 'falling' | 'rolling' | 'appearing' | 'melting' | 'rising' | 'vanishing';

interface MovingProps {
  place: Place;
  motion: Motion;
  delay: number;
  children: ReactNode;
}

/** Keeps the motion it appeared with: a new one would start its animation again with the next deposit. */
function Moving({ place: { x, y, tilt, rolls }, motion, delay, children }: MovingProps) {
  const [own] = useState({ motion, delay });
  const flight = {
    '--mouth-x': `${MOUTH_X - x}px`,
    '--mouth-y': `${-y}px`,
    '--side': rolls,
    animationDelay: `${own.delay}ms`,
  } as CSSProperties;

  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles[own.motion]} style={flight}>
        <g transform={`rotate(${tilt})`}>{children}</g>
      </g>
    </g>
  );
}

/** The last change of the balance: what was in the jar before it, and what flies because of it. */
interface Move {
  id: number;
  into: boolean;
  before: Cash;
  now: Cash;
  flying: Cash;
}

interface PileProps {
  move: Move;
  before: number;
  now: number;
  flying: number;
  /** Things of the same move that fly before these. */
  queued: number;
  pace: number;
  placeAt: (index: number) => Place;
  children: ReactNode;
}

/** The notes or the coins of the jar: those that lie in it, and those that only fly through its mouth. */
function Pile({ move, before, now, flying, queued, pace, placeAt, children }: PileProps) {
  const turnAt = (order: number) => LID_OPENS + (queued + order) * pace;
  const changed = turnsOf(Math.abs(now - before), flying);
  const grows = now > before;
  /** Notes that fly although the pile has not changed so much: from or to somewhere inside it. */
  const others = Array.from(
    { length: Math.max(flying - (grows === move.into ? changed.length : 0), 0) },
    (_, index) => {
      const lying = Math.max(Math.min(move.into ? now : before, WIDE_PART), 1);
      return { place: placeAt((index * 11 + 4) % lying), order: flying - 1 - index };
    },
  );

  return (
    <>
      {Array.from({ length: now }, (_, index) => {
        const turn = grows ? changed[index - before] : undefined;
        const falls = move.into && turn?.flies;
        const place = placeAt(index);
        const fall = place.rolls ? 'rolling' : 'falling';
        return (
          <Moving
            key={index}
            place={place}
            motion={falls ? fall : 'appearing'}
            delay={turn ? turnAt(turn.order) + (falls ? 0 : FLIGHT / 2) : 0}
          >
            {children}
          </Moving>
        );
      })}
      <g key={`move-${move.id}`}>
        {others.map(({ place, order }) => (
          <Moving
            key={`other-${order}`}
            place={place}
            motion={move.into ? 'melting' : 'rising'}
            delay={turnAt(order)}
          >
            {children}
          </Moving>
        ))}
        {/* From the top of the pile down; the top one is drawn last, over the others. */}
        {!grows &&
          changed
            .map((turn, index) => (
              <Moving
                key={`gone-${index}`}
                place={placeAt(before - 1 - index)}
                motion={!move.into && turn.flies ? 'rising' : 'vanishing'}
                delay={turnAt(turn.order)}
              >
                {children}
              </Moving>
            ))
            .reverse()}
      </g>
    </>
  );
}

interface JarPictureProps {
  /** Undefined: the jar is not opened yet, it is drawn pale. */
  jarId: string | undefined;
  currency: Currency;
  balance: number;
}

/**
 * A glass jar with notes and coins of the currency. The lid opens, the money falls in one after another, and the lid
 * closes; with a withdrawal it flies out the same way. The more money moves, the more notes fly, and a jar that is drawn
 * full still takes them: they fall past the top of the pile and melt into it. Only a picture: the balance is written
 * next to it.
 */
export function JarPicture({ jarId, currency, balance }: JarPictureProps) {
  const id = useId();
  const [seen, setSeen] = useState<{ balance: number; move: Move }>(() => {
    const { notes, coins } = lyingCash(balance);
    const saved = jarId === undefined ? undefined : savedCoins(jarId);
    const now = { notes, coins: keepCoins(saved ?? coins, balance) };
    return { balance, move: { id: 0, into: true, before: { notes: 0, coins: 0 }, now, flying: now } };
  });
  if (seen.balance !== balance) {
    const before = seen.move.now;
    const into = balance > seen.balance;
    const flying = flyingCash(Math.abs(balance - seen.balance));
    const coins = into ? before.coins + flying.coins : before.coins - flying.coins;
    const now = { notes: lyingCash(balance).notes, coins: keepCoins(coins, balance) };
    setSeen({ balance, move: { id: seen.move.id + 1, into, before, now, flying } });
  }

  const { move } = seen;
  const { now } = move;
  useEffect(() => {
    if (jarId !== undefined) {
      saveCoins(jarId, now.coins);
    }
  }, [jarId, now.coins]);
  const pace = move.id === 0 ? OPENING_PACE : DEPOSIT_PACE;
  const flyingThings = move.flying.notes + move.flying.coins;

  return (
    <svg
      className={styles.jar}
      viewBox="0 0 200 222"
      aria-hidden="true"
      data-currency={currency}
      data-opened={jarId !== undefined}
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
        <radialGradient id={`${id}-ground`}>
          <stop offset="0" className={styles.edge} stopOpacity="0.4" />
          <stop offset="1" className={styles.edge} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-coin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className={styles.coinLight} />
          <stop offset="1" className={styles.coinDeep} />
        </linearGradient>
      </defs>

      <ellipse cx="100" cy="211" rx="88" ry="9" fill={`url(#${id}-ground)`} />
      <path d={GLASS} className={styles.inside} />
      <ellipse cx="100" cy="32" rx="46" ry="8" className={styles.mouth} />
      <path d="M54 32 A46 8 0 0 1 146 32" className={styles.rimBack} />

      <Pile
        move={move}
        before={move.before.notes}
        now={now.notes}
        flying={move.flying.notes}
        queued={0}
        pace={pace}
        placeAt={noteAt}
      >
        <path d={PAPER} className={styles.shadow} transform="translate(0.8 2.2)" />
        <path d={PAPER} fill={`url(#${id}-paper)`} className={styles.paper} />
        <path d={PAPER} className={styles.frame} transform="scale(0.86 0.74)" />
        <circle r="7.6" className={styles.medal} />
        <text className={styles.sign} y="4.4" textAnchor="middle">
          {SIGNS[currency]}
        </text>
      </Pile>
      <Pile
        move={move}
        before={move.before.coins}
        now={now.coins}
        flying={move.flying.coins}
        queued={move.flying.notes}
        pace={pace}
        placeAt={coinAt}
      >
        <circle r="13" className={styles.shadow} cx="0.8" cy="2" />
        <circle r="13" fill={`url(#${id}-coin)`} className={styles.coin} />
        <circle r="10.4" className={styles.coinEdge} />
        <text className={styles.coinSign} y="5.3" textAnchor="middle">
          {SIGNS[currency]}
        </text>
      </Pile>

      <path d={GLASS} fill={`url(#${id}-glass)`} />
      {/* The thick bottom of the jar. */}
      <path
        d="M33 196 C58 204 142 204 167 196 C162 204 152 207 138 207.5 C114 209 86 209 62 207.5 C48 207 38 204 33 196 Z"
        className={styles.base}
      />
      <path d={GLASS} className={styles.outline} />
      {/* The rim with the thread of the lid. */}
      <path d="M54.9 42 Q100 53 145.1 42 M54.9 47.5 Q100 58.5 145.1 47.5" className={styles.thread} />
      <path d="M54 32 A46 8 0 0 0 146 32" className={styles.rim} />
      {/* Light from a window on the left, and its weaker answer on the right. */}
      <path
        d="M36 100 C36 84 44 76 55 71 C49 80 46 88 46 100 V168 C46 176 36 174 36 166 Z"
        fill={`url(#${id}-shine)`}
      />
      <path d="M163 96 V172" className={styles.answer} />
      <path d="M62 38 V47" className={styles.answer} />
      <JarLid
        key={move.id}
        opensIn={LID_OPENS}
        waits={flyingThings === 0 ? 0 : (flyingThings - 1) * pace + FLIGHT}
      />
    </svg>
  );
}
