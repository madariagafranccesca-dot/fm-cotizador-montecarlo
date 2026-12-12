// Generador pseudoaleatorio con semilla: mulberry32.
// Devuelve una función que produce números uniformes en [0, 1).
// La semilla se interpreta como entero sin signo de 32 bits.

export const SEED_MAX = 4294967295; // 2^32 − 1

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
