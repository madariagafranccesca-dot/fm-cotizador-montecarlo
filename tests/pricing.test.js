import test from 'node:test';
import assert from 'node:assert/strict';
import {
  priceFromHours,
  hoursFromMinutes,
  urgencyFactor,
  URGENCIAS,
  URGENCY_SURCHARGE,
  URGENCY_FACTOR,
} from '../src/pricing.js';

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

// --- Urgencia (CLAUDE.md, sección 5) ---

test('urgencyFactor: normal = 1, urgente = 1,3; sin argumento = normal', () => {
  assert.equal(URGENCY_SURCHARGE, 0.3);
  assert.equal(URGENCY_FACTOR, 1.3);
  assert.equal(urgencyFactor('normal'), 1);
  assert.equal(urgencyFactor('urgente'), 1.3);
  assert.equal(urgencyFactor(), 1);
  assert.deepEqual([...URGENCIAS], ['normal', 'urgente']);
});

test('urgencyFactor: urgencia desconocida lanza error', () => {
  assert.throws(() => urgencyFactor('express'));
  assert.throws(() => urgencyFactor(''));
  assert.throws(() => urgencyFactor(true));
});

test('priceFromHours: sin urgencia o con "normal" da el mismo precio que antes', () => {
  for (const h of [10, 44.72, 1 / 3, 2 / 3, 1.2345]) {
    assert.equal(priceFromHours(h, 25000, 'normal'), priceFromHours(h, 25000));
    assert.equal(priceFromHours(h, 25000), Math.round(h * 25000));
  }
});

test('priceFromHours: urgente = horas × tarifa × 1,3 redondeado a pesos', () => {
  assert.equal(priceFromHours(10, 25000, 'urgente'), 325000);
  assert.equal(priceFromHours(44.72, 25000, 'urgente'), 1453400);
  assert.equal(priceFromHours(1 / 3, 25000, 'urgente'), 10833);  // 10.833,33 → 10.833
  assert.equal(priceFromHours(2 / 3, 25000, 'urgente'), 21667);  // 21.666,67 → 21.667
  assert.equal(priceFromHours(5, 0, 'urgente'), 0);
  assert.ok(Number.isInteger(priceFromHours(1.2345, 33333, 'urgente')));
});
