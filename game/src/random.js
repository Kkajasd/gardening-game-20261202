// Sprout & Season — a tiny seeded random generator.
// One clear job: deterministic randomness, so a screenshot scene staged from a fixed
// seed always renders the same frame, run after run.

/** Mulberry32: a small, fast seeded PRNG. `seed` is any 32-bit integer. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from `items` using `random()`. */
export function pickRandom(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** An integer in [min, max] using `random()`. */
export function intRandom(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}
