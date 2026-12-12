import test from 'node:test';
import assert from 'node:assert/strict';
import { computeHistogram, HISTOGRAM_BINS } from '../src/chart.js';

test('computeHistogram: 40 intervalos que suman N', () => {
  const values = Array.from({ length: 1000 }, (_, i) => i / 10);
  const h = computeHistogram(values);
  assert.equal(HISTOGRAM_BINS, 40);
  assert.equal(h.counts.length, 40);
  assert.equal(h.counts.reduce((s, c) => s + c, 0), 1000);
  assert.equal(h.min, 0);
  assert.equal(h.max, 99.9);
});

test('computeHistogram: el máximo cae en el último intervalo', () => {
  const h = computeHistogram([0, 1, 2, 3, 4], 4);
  assert.deepEqual(h.counts, [1, 1, 1, 2]);
});

test('computeHistogram: todos los valores iguales', () => {
  const h = computeHistogram([5, 5, 5], 4);
  assert.equal(h.counts.reduce((s, c) => s + c, 0), 3);
  assert.ok(h.width > 0);
});
