// A tiny seeded random source, so screenshot scenes and wave patterns can be
// replayed exactly from one number instead of depending on Math.random.

/** Mulberry32: a small fast seeded generator. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random number in [min, max). */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of an array at random. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** Shuffle an array in place, using the seeded generator. */
export function shuffle(random, items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
