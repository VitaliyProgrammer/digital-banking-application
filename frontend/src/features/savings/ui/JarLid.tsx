import { useId, type CSSProperties } from 'react';
import styles from './JarLid.module.css';

/** The top of the lid is an ellipse, its bottom edge is the same one, a little wider and lower. */
const TOP = { y: 15, rx: 50, ry: 7.5 };
const BOTTOM = { y: 34, rx: 52, ry: 8.5 };
const RIBS = 13;

/** A point of the near half of an ellipse, from the left (0) to the right (1). */
function onEdge({ y, rx, ry }: typeof TOP, share: number, lower = 0) {
  const angle = Math.PI * (1 - share);
  return `${(100 + rx * Math.cos(angle)).toFixed(1)} ${(y + lower + ry * Math.sin(angle)).toFixed(1)}`;
}

/** Equal steps along the circle, so the ribs stand closer to each other at the sides, as on a round lid. */
const ribs = Array.from({ length: RIBS - 1 }, (_, index) => (index + 1) / RIBS);
const waves = Array.from(
  { length: RIBS },
  (_, index) => `Q${onEdge(BOTTOM, (index + 0.5) / RIBS, 3.4)} ${onEdge(BOTTOM, (index + 1) / RIBS)}`,
).join(' ');
const SIDE = `M50 15 C48 17 48 20 48 23 V34 ${waves} V23 C152 20 152 17 150 15 A50 7.5 0 0 1 50 15 Z`;

interface JarLidProps {
  /** Milliseconds from the start of the opening to the start of the closing; 0: the lid stays closed. */
  openFor: number;
}

/** A light brown lid with a ribbed side. It opens to the left, on a small metal hinge of the neck. */
export function JarLid({ openFor }: JarLidProps) {
  const id = useId();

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
      <path d="M54.5 47 Q46.5 46 47 36" className={styles.hinge} />
      <g
        className={openFor > 0 ? styles.moving : undefined}
        style={{ '--closes-at': `${openFor}ms` } as CSSProperties}
      >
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
      <circle cx="47.5" cy="35.5" r="2.6" className={styles.joint} />
    </>
  );
}
