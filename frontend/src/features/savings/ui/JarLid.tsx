import { useId, type CSSProperties } from 'react';
import styles from './JarLid.module.css';

/** The top of the lid is an ellipse, its bottom edge is the same one, a little wider and lower. */
const TOP = { y: 15, rx: 50, ry: 7.5 };
const BOTTOM = { y: 34, rx: 52, ry: 8.5 };
const RIBS = 13;

/** A point of the near half of an ellipse, from the left (0) to the right (1). */
function onEdge({ y, rx, ry }: typeof TOP, share: number, lower: number) {
  const angle = Math.PI * (1 - share);
  return `${(100 + rx * Math.cos(angle)).toFixed(1)} ${(y + lower + ry * Math.sin(angle)).toFixed(1)}`;
}

/** Equal steps along the circle, so the ribs stand closer to each other at the sides, as on a round lid. */
const ribs = Array.from({ length: RIBS - 1 }, (_, index) => (index + 1) / RIBS);
const SIDE =
  'M50 15 C48 17 48 20 48 23 V34 A52 8.5 0 0 0 152 34 V23 C152 20 152 17 150 15 A50 7.5 0 0 1 50 15 Z';

/** Milliseconds: about so long is one sway of the lid in the air. */
const SWAY = 1100;

interface JarLidProps {
  /** Milliseconds the lid needs to rise. */
  opensIn: number;
  /** Milliseconds it hangs in the air then; 0: the lid stays closed. */
  waits: number;
}

/** A light brown lid with a ribbed side. It rises to the left, sways in the air while the money flies, and comes back. */
export function JarLid({ opensIn, waits }: JarLidProps) {
  const id = useId();
  const moves = waits > 0;
  /** Whole sways only, so the lid starts back from where it stopped. */
  const sways = Math.max(Math.round(waits / SWAY), 1);
  const timing = {
    '--opens-in': `${opensIn}ms`,
    '--closes-at': `${opensIn + waits}ms`,
    '--sway': `${waits / sways}ms`,
    '--sways': sways,
  } as CSSProperties;

  return (
    <>
      <defs>
        <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a97b4d" />
          <stop offset="0.28" stopColor="#e2bd90" />
          <stop offset="0.6" stopColor="#cfa273" />
          <stop offset="1" stopColor="#9a6d42" />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3d9b5" />
          <stop offset="1" stopColor="#d3a878" />
        </linearGradient>
      </defs>
      <g className={moves ? styles.moving : undefined} style={timing}>
        <g className={moves ? styles.swaying : undefined}>
          <path d={SIDE} fill={`url(#${id}-side)`} className={styles.edge} />
          <path
            d={ribs.map((share) => `M${onEdge(TOP, share, 1.5)} L${onEdge(BOTTOM, share, -0.5)}`).join(' ')}
            className={styles.ribs}
          />
          <ellipse
            cx="100"
            cy={TOP.y}
            rx={TOP.rx}
            ry={TOP.ry}
            fill={`url(#${id}-top)`}
            className={styles.edge}
          />
          <path d="M62 13.6 Q76 10 98 9.8" className={styles.shine} />
        </g>
      </g>
    </>
  );
}
