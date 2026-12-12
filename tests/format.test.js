import test from 'node:test';
import assert from 'node:assert/strict';
import { formatNumber, formatHours, formatCLP } from '../src/format.js';

test('formatNumber: miles con punto y decimales con coma', () => {
  assert.equal(formatNumber(2683.333, 2), '2.683,33');
  assert.equal(formatNumber(25000), '25.000');
  assert.equal(formatNumber(1234567.891, 1), '1.234.567,9');
  assert.equal(formatNumber(999), '999');
  assert.equal(formatNumber(1000), '1.000');
  assert.equal(formatNumber(0, 2), '0,00');
  assert.equal(formatNumber(-1234.5, 1), '-1.234,5');
  assert.equal(formatNumber(-0.001, 2), '0,00');
  assert.throws(() => formatNumber(NaN));
});

test('formatHours: dos decimales', () => {
  assert.equal(formatHours(44.7222), '44,72');
  assert.equal(formatHours(1234.5), '1.234,50');
});

test('formatCLP: pesos enteros', () => {
  assert.equal(formatCLP(1118056), '1.118.056');
  assert.equal(formatCLP(1118055.6), '1.118.056');
  assert.equal(formatCLP(0), '0');
});
