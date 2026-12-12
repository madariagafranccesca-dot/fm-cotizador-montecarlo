import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/rng.js';

test('mulberry32: valores en [0, 1)', () => {
  const rng = mulberry32(42);
  for (let i = 0; i < 100000; i++) {
    const u = rng();
    assert.ok(u >= 0 && u < 1, `fuera de rango: ${u}`);
  }
});

test('mulberry32: misma semilla → misma secuencia', () => {
  const r1 = mulberry32(42);
  const r2 = mulberry32(42);
  for (let i = 0; i < 1000; i++) assert.equal(r1(), r2());
});

test('mulberry32: semilla distinta → secuencia distinta', () => {
  const r1 = mulberry32(42);
  const r2 = mulberry32(43);
  const a = Array.from({ length: 10 }, () => r1());
  const b = Array.from({ length: 10 }, () => r2());
  assert.notDeepEqual(a, b);
});

test('mulberry32: media aproximada 0,5', () => {
  const rng = mulberry32(7);
  let s = 0;
  const n = 100000;
  for (let i = 0; i < n; i++) s += rng();
  assert.ok(Math.abs(s / n - 0.5) < 0.01);
});
