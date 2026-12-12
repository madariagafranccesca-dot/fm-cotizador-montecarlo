import test from 'node:test';
import assert from 'node:assert/strict';
import { mean, percentile, percentileSorted, percentileIndex, percentileRank, sortedCopy, summarize } from '../src/stats.js';

test('mean: valores conocidos', () => {
  assert.equal(mean([1, 2, 3, 4]), 2.5);
  assert.equal(mean([10]), 10);
  assert.throws(() => mean([]));
});

test('percentileIndex: ceil(q · N) − 1', () => {
  assert.equal(percentileIndex(0.5, 10), 4);
  assert.equal(percentileIndex(0.8, 10), 7);
  assert.equal(percentileIndex(0.9, 10), 8);
  assert.equal(percentileIndex(0.5, 5), 2);
  assert.equal(percentileIndex(0.8, 5), 3);
  assert.equal(percentileIndex(0.9, 5), 4);
  assert.equal(percentileIndex(0.5, 1), 0);
  assert.equal(percentileIndex(0.9, 10000), 8999);
  // Robustez ante coma flotante: 0,1 · 30 = 3,0000000000000004 en JS.
  assert.equal(percentileIndex(0.1, 30), 2);
  assert.throws(() => percentileIndex(0, 10));
  assert.throws(() => percentileIndex(0.5, 0));
});

test('percentile: conjuntos pequeños con valores conocidos', () => {
  const v = [10, 1, 9, 2, 8, 3, 7, 4, 6, 5]; // desordenado, 1..10
  assert.equal(percentile(v, 0.5), 5);
  assert.equal(percentile(v, 0.8), 8);
  assert.equal(percentile(v, 0.9), 9);
  assert.equal(percentile([3, 1, 2], 0.5), 2);
  assert.equal(percentile([3, 1, 2], 0.8), 3);
  assert.equal(percentile([42], 0.9), 42);
});

test('percentile: no modifica el arreglo original', () => {
  const v = [3, 1, 2];
  percentile(v, 0.5);
  assert.deepEqual(v, [3, 1, 2]);
});

test('sortedCopy: orden numérico ascendente', () => {
  assert.deepEqual(Array.from(sortedCopy([10, 9, 100, 1])), [1, 9, 10, 100]);
  assert.equal(percentileSorted(sortedCopy([10, 9, 100, 1]), 0.5), 9);
});

test('summarize: media y P50/P80/P90', () => {
  const s = summarize([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(s, { mean: 5.5, p50: 5, p80: 8, p90: 9 });
});

test('percentileRank: fracción de valores ≤ x en conjuntos pequeños', () => {
  const v = [10, 1, 9, 2, 8, 3, 7, 4, 6, 5]; // 1..10 desordenado
  assert.equal(percentileRank(v, 0), 0);
  assert.equal(percentileRank(v, 1), 0.1);
  assert.equal(percentileRank(v, 5.5), 0.5);
  assert.equal(percentileRank(v, 8), 0.8);
  assert.equal(percentileRank(v, 10), 1);
  assert.equal(percentileRank(v, 99), 1);
  assert.equal(percentileRank([2, 2, 2, 5], 2), 0.75); // empates cuentan como ≤
  assert.equal(percentileRank(Float64Array.from([3, 1, 2]), 2), 2 / 3);
  assert.throws(() => percentileRank([], 1));
  assert.throws(() => percentileRank([1, 2], NaN));
});

test('percentileRank: coherente con percentile (x ≥ Pq ⇔ rango ≥ q)', () => {
  const v = Array.from({ length: 37 }, (_, i) => (i * 7919) % 101); // valores distintos
  for (const q of [0.5, 0.8, 0.9]) {
    const pq = percentile(v, q);
    assert.ok(percentileRank(v, pq) >= q);
    assert.ok(percentileRank(v, pq - 1e-9) < q);
  }
});
