import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS } from '../src/defaults.js';
import { validateInputs } from '../src/simulate.js';

test('defaults: valores de ejemplo de CLAUDE.md, sección 7', () => {
  assert.deepEqual({ ...DEFAULTS }, {
    n: 200, a: 3, m: 6, b: 20, p: 0.25, r: 15, tarifa: 25000, N: 10000, semilla: 42,
    urgencia: 'normal',
  });
  assert.ok(Object.isFrozen(DEFAULTS));
});

test('defaults: son entradas válidas', () => {
  assert.deepEqual(validateInputs(DEFAULTS), []);
});
