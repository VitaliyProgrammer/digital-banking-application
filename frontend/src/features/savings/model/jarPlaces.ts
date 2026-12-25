/** The middle of the jar's mouth: every note comes through it. */
export const MOUTH_X = 100;
const NOTES_IN_LAYER = 3;
const LAYER_HEIGHT = 12.6;
/** So many notes lie in the wide part of the jar; above it the glass narrows, so every note has a place of its own. */
export const WIDE_PART = 24;
const SHOULDERS_AND_NECK = [
  { x: 60, y: 85, tilt: -16 },
  { x: 139, y: 84, tilt: 14 },
  { x: 101, y: 81, tilt: -9 },
  { x: 67, y: 71, tilt: -24 },
  { x: 133, y: 71, tilt: 22 },
  { x: 98, y: 67, tilt: 12 },
  { x: 81, y: 61, tilt: -10 },
  { x: 120, y: 60, tilt: 8 },
  // The last two reach the thread and stop right under the rim.
  { x: 79, y: 53, tilt: 4 },
  { x: 121, y: 53, tilt: -5 },
];
/** A note whose centre is between these does not touch the glass. */
const LEFTMOST = 55;
const RIGHTMOST = 145;

export interface Place {
  x: number;
  y: number;
  tilt: number;
  /** Gets here by rolling over the things in the middle: to the left wall (-1) or to the right one (1). */
  rolls?: -1 | 1;
}

/** Where a note of the pile lies: from the bottom up, scattered, but every time the same. */
export function noteAt(index: number): Place {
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

/** Coins lie in a row at the front of the bottom: first in the middle, then at the walls. */
export function coinAt(index: number): Place {
  switch (index % 5) {
    case 0:
      return { x: 71, y: 191, tilt: -14 };
    case 1:
      return { x: 129, y: 191, tilt: 18 };
    case 2:
      return { x: 100, y: 193, tilt: 6 };
    case 3:
      return { x: 42.5, y: 186, tilt: -20, rolls: -1 };
    default:
      return { x: 157.5, y: 186, tilt: 16, rolls: 1 };
  }
}
