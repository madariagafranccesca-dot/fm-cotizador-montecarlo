import test from 'node:test';
import assert from 'node:assert/strict';
import { triangularInverse, sampleTriangular, triangularMean } from '../src/triangular.js';
import { mulberry32 } from '../src/rng.js';

test('triangular: muestras siempre dentro de [a, b]', () => {
  const cases = [
    [3, 6, 20],
    [0, 0, 10],   // moda en el mínimo
    [0, 10, 10],  // moda en el máximo
    [1.5, 2.25, 7.75],
  ];
  const rng = mulberry32(123);
  for (const [a, m, b] of cases) {
    for (let i = 0; i < 50000; i++) {
      const x = sampleTriangular(rng, a, m, b);
      assert.ok(x >= a && x <= b, `(${a},${m},${b}) → ${x}`);
    }
  }
});

test('triangular: extremos de la inversa de la CDF', () => {
  assert.equal(triangularInverse(0, 3, 6, 20), 3);
  // En u = F(m) se obtiene la moda.
  const fc = (6 - 3) / (20 - 3);
  assert.ok(Math.abs(triangularInverse(fc, 3, 6, 20) - 6) < 1e-12);
  // u → 1 tiende a b.
  assert.ok(Math.abs(triangularInverse(1 - 1e-12, 3, 6, 20) - 20) < 1e-3);
});

test('triangular: distribución degenerada a = m = b', () => {
  const rng = mulberry32(1);
  for (let i = 0; i < 100; i++) assert.equal(sampleTriangular(rng, 5, 5, 5), 5);
});

test('triangular: media muestral ≈ (a + m + b) / 3', () => {
  const rng = mulberry32(99);
  const n = 200000;
  let s = 0;
  for (let i = 0; i < n; i++) s += sampleTriangular(rng, 3, 6, 20);
  const teorica = triangularMean(3, 6, 20);
  assert.ok(Math.abs(s / n - teorica) / teorica < 0.01);
});

test('triangular: triangularMean', () => {
  assert.equal(triangularMean(3, 6, 20), 29 / 3);
});
