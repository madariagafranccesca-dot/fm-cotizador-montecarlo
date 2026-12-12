import test from 'node:test';
import assert from 'node:assert/strict';
import { priceFromHours, hoursFromMinutes } from '../src/pricing.js';

test('priceFromHours: horas × tarifa redondeado a pesos', () => {
  assert.equal(priceFromHours(10, 25000), 250000);
  assert.equal(priceFromHours(44.72, 25000), 1118000);
  assert.equal(priceFromHours(1 / 3, 25000), 8333);   // 8.333,33 → 8.333
  assert.equal(priceFromHours(2 / 3, 25000), 16667);  // 16.666,67 → 16.667
  assert.equal(priceFromHours(0.5, 1), 1);            // 0,5 → 1 (mitad hacia arriba)
  assert.equal(priceFromHours(5, 0), 0);
  assert.ok(Number.isInteger(priceFromHours(1.2345, 33333)));
});

test('hoursFromMinutes: minutos / 60', () => {
  assert.equal(hoursFromMinutes(60), 1);
  assert.equal(hoursFromMinutes(90), 1.5);
  assert.ok(Math.abs(hoursFromMinutes(2683.33) - 44.722) < 1e-3);
});
