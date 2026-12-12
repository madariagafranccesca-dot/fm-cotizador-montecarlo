// Estadísticos: media y percentiles.

export function mean(values) {
  if (values.length === 0) throw new Error('mean: conjunto vacío');
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i];
  return sum / values.length;
}

// Devuelve una copia ordenada ascendentemente (Float64Array).
export function sortedCopy(values) {
  return Float64Array.from(values).sort();
}

// Índice (base 0) del percentil q en un conjunto de tamaño n:
// ceil(q · n) − 1. Se redondea q · n a 9 decimales antes de ceil
// para evitar errores de coma flotante (p. ej. 0,1 · 30 = 3,0000000000000004).
export function percentileIndex(q, n) {
  if (!(q > 0 && q <= 1)) throw new Error('percentileIndex: q debe estar en (0, 1]');
  if (!Number.isInteger(n) || n < 1) throw new Error('percentileIndex: n debe ser entero ≥ 1');
  const product = Math.round(q * n * 1e9) / 1e9;
  return Math.ceil(product) - 1;
}

// Percentil q de un arreglo YA ordenado ascendentemente.
export function percentileSorted(sorted, q) {
  return sorted[percentileIndex(q, sorted.length)];
}

// Percentil q de un arreglo cualquiera (lo ordena internamente).
export function percentile(values, q) {
  return percentileSorted(sortedCopy(values), q);
}

export const QUANTILES = Object.freeze([0.5, 0.8, 0.9]);

// Resumen: media y P50/P80/P90.
export function summarize(values) {
  const sorted = sortedCopy(values);
  return {
    mean: mean(sorted),
    p50: percentileSorted(sorted, 0.5),
    p80: percentileSorted(sorted, 0.8),
    p90: percentileSorted(sorted, 0.9),
  };
}

// Percentil en que cae un valor `x` dentro de una muestra: fracción de los
// valores que son ≤ x, en [0, 1]. Es la inversa empírica del criterio de
// percentiles (ceil(q · N) − 1): si x < mínimo devuelve 0, si x ≥ máximo
// devuelve 1, y para cualquier q se cumple x ≥ Pq ⇔ percentileRank(x) ≥ q.
export function percentileRank(values, x) {
  if (values.length === 0) throw new Error('percentileRank: conjunto vacío');
  if (typeof x !== 'number' || !Number.isFinite(x)) {
    throw new Error('percentileRank: x debe ser un número finito');
  }
  let count = 0;
  for (let i = 0; i < values.length; i++) if (values[i] <= x) count++;
  return count / values.length;
}
