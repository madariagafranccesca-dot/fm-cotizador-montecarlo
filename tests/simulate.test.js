import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, validateInputs, validateInputsDetailed, theoreticalMeanMinutes } from '../src/simulate.js';
import { mean, summarize } from '../src/stats.js';
import { DEFAULTS } from '../src/defaults.js';

// Caso de referencia (CLAUDE.md, secciones 7 y 8).
const REF = { ...DEFAULTS };

test('media teórica del caso de referencia: 2.683,33 min ≈ 44,72 h', () => {
  const em = theoreticalMeanMinutes(REF);
  assert.ok(Math.abs(em - 2683.333333) < 1e-3, `E[M] = ${em}`);
  assert.ok(Math.abs(em / 60 - 44.72) < 0.005);
});

test('PRUEBA DE MEDIA: |media simulada − media teórica| / media teórica < 1 %', (t) => {
  const { minutes, hours, prices } = simulate(REF);
  const teorica = theoreticalMeanMinutes(REF);
  const simulada = mean(minutes);
  const errorRel = Math.abs(simulada - teorica) / teorica;
  t.diagnostic(`media teórica  = ${teorica.toFixed(4)} min (${(teorica / 60).toFixed(4)} h)`);
  t.diagnostic(`media simulada = ${simulada.toFixed(4)} min (${(simulada / 60).toFixed(4)} h)`);
  t.diagnostic(`error relativo = ${(errorRel * 100).toFixed(4)} %`);
  assert.ok(errorRel < 0.01, `error relativo ${errorRel}`);

  // Las horas y el precio esperados son consistentes con los minutos.
  const errH = Math.abs(mean(hours) - teorica / 60) / (teorica / 60);
  assert.ok(errH < 0.01);
  const precioEsperado = (teorica / 60) * REF.tarifa;
  assert.ok(Math.abs(mean(prices) - precioEsperado) / precioEsperado < 0.01);
});

test('simulate: tamaños y relaciones entre minutos, horas y precio', () => {
  const input = { ...REF, N: 1000 };
  const { minutes, hours, prices } = simulate(input);
  assert.equal(minutes.length, 1000);
  assert.equal(hours.length, 1000);
  assert.equal(prices.length, 1000);
  for (let i = 0; i < 1000; i++) {
    assert.equal(hours[i], minutes[i] / 60);
    assert.equal(prices[i], Math.round(hours[i] * input.tarifa));
    // Cotas: n·a ≤ M ≤ n·(b + r)
    assert.ok(minutes[i] >= input.n * input.a);
    assert.ok(minutes[i] <= input.n * (input.b + input.r));
  }
});

test('simulate: reproducibilidad — misma semilla → mismos resultados exactos', () => {
  const r1 = simulate({ ...REF, N: 2000 });
  const r2 = simulate({ ...REF, N: 2000 });
  assert.deepEqual(r1.minutes, r2.minutes);
  assert.deepEqual(r1.prices, r2.prices);
});

test('simulate: semilla distinta → resultados distintos', () => {
  const r1 = simulate({ ...REF, N: 2000, semilla: 42 });
  const r2 = simulate({ ...REF, N: 2000, semilla: 43 });
  assert.notDeepEqual(r1.minutes, r2.minutes);
});

test('simulate: casos deterministas', () => {
  // a = m = b y p = 0 → M = n · a exactamente.
  const r0 = simulate({ ...REF, a: 5, m: 5, b: 5, p: 0, N: 1000 });
  assert.ok(r0.minutes.every((v) => v === 200 * 5));
  // p = 1 → todos los documentos se revisan.
  const r1 = simulate({ ...REF, a: 5, m: 5, b: 5, p: 1, r: 15, N: 1000 });
  assert.ok(r1.minutes.every((v) => v === 200 * 20));
  assert.ok(r1.prices.every((v) => v === Math.round((4000 / 60) * 25000)));
});

test('simulate: con entradas inválidas lanza error y no simula', () => {
  assert.throws(() => simulate({ ...REF, a: 10, m: 5 }), (err) => {
    assert.ok(Array.isArray(err.validationErrors) && err.validationErrors.length > 0);
    return true;
  });
});

test('validateInputs: entradas válidas no generan errores', () => {
  assert.deepEqual(validateInputs(REF), []);
  assert.deepEqual(validateInputs({ ...REF, a: 0, m: 0, b: 0 }), []);
  assert.deepEqual(validateInputs({ ...REF, p: 0 }), []);
  assert.deepEqual(validateInputs({ ...REF, p: 1 }), []);
  assert.deepEqual(validateInputs({ ...REF, r: 0, tarifa: 0 }), []);
  assert.deepEqual(validateInputs({ ...REF, N: 1000 }), []);
  assert.deepEqual(validateInputs({ ...REF, N: 100000 }), []);
  assert.deepEqual(validateInputs({ ...REF, semilla: 0 }), []);
});

test('validateInputs: detecta cada restricción con mensaje en español', () => {
  const casos = [
    [{ n: 0 }, /documentos/],
    [{ n: 2.5 }, /documentos/],
    [{ a: -1, m: 0, b: 1 }, /negativo/],
    [{ a: 7, m: 6, b: 20 }, /mínimo de minutos no puede ser mayor/],
    [{ a: 3, m: 21, b: 20 }, /más probable no puede ser mayor que el máximo/],
    [{ a: NaN }, /deben ser números/],
    [{ p: -0.01 }, /revisión humana/],
    [{ p: 1.01 }, /revisión humana/],
    [{ r: -1 }, /minutos de revisión/],
    [{ tarifa: -1 }, /tarifa/],
    [{ N: 999 }, /simulaciones/],
    [{ N: 100001 }, /simulaciones/],
    [{ N: 5000.5 }, /simulaciones/],
    [{ semilla: 1.5 }, /semilla/],
    [{ semilla: -1 }, /semilla/],
    [{ semilla: 2 ** 32 }, /semilla/],
  ];
  for (const [cambio, patron] of casos) {
    const errores = validateInputs({ ...REF, ...cambio });
    assert.ok(errores.length > 0, `sin error para ${JSON.stringify(cambio)}`);
    assert.ok(errores.some((e) => patron.test(e)), `${JSON.stringify(cambio)} → ${errores}`);
  }
});

test('validateInputs: entrada ausente', () => {
  assert.ok(validateInputs(undefined).length > 0);
  assert.ok(validateInputs({}).length > 0);
});

test('validateInputsDetailed: indica los campos involucrados', () => {
  assert.deepEqual(validateInputsDetailed(REF), []);
  const e1 = validateInputsDetailed({ ...REF, a: 7 });
  assert.deepEqual(e1.map((e) => e.fields), [['a', 'm']]);
  const e2 = validateInputsDetailed({ ...REF, m: 25 });
  assert.deepEqual(e2.map((e) => e.fields), [['m', 'b']]);
  const e3 = validateInputsDetailed({ ...REF, b: NaN, tarifa: -5 });
  assert.deepEqual(e3.map((e) => e.fields), [['b'], ['tarifa']]);
  assert.ok(e3.every((e) => typeof e.message === 'string' && e.message.length > 0));
});

// --- Urgencia (CLAUDE.md, secciones 5 y 8) ---

const URGENTE = { ...REF, urgencia: 'urgente' };

test('URGENCIA: con el caso de referencia, P80 del precio urgente = 1,3 × P80 normal', (t) => {
  const normal = simulate(REF);
  const urgente = simulate(URGENTE);
  const cN = summarize(normal.prices);
  const cU = summarize(urgente.prices);
  const hN = summarize(normal.hours);
  t.diagnostic(`P80 normal  = ${cN.p80} CLP`);
  t.diagnostic(`P80 urgente = ${cU.p80} CLP (razón ${(cU.p80 / cN.p80).toFixed(6)})`);
  // Cada precio se redondea al peso, así que la diferencia con 1,3 × P80 normal
  // es a lo más 0,5 + 1,3 · 0,5 = 1,15 pesos.
  assert.ok(Math.abs(cU.p80 - 1.3 * cN.p80) <= 1.15, `${cU.p80} vs ${1.3 * cN.p80}`);
  assert.ok(Math.abs(cU.p80 / cN.p80 - 1.3) < 1e-5);
  // Valor exacto: el P80 urgente es el P80 de horas × tarifa × 1,3 redondeado.
  assert.equal(cU.p80, Math.round(hN.p80 * REF.tarifa * 1.3));
  // Lo mismo vale para P50 y P90.
  for (const q of ['p50', 'p90']) {
    assert.ok(Math.abs(cU[q] - 1.3 * cN[q]) <= 1.15, q);
  }
});

test('URGENCIA: las horas y los minutos no cambian (misma semilla)', () => {
  const normal = simulate({ ...REF, N: 2000 });
  const urgente = simulate({ ...URGENTE, N: 2000 });
  assert.deepEqual(urgente.minutes, normal.minutes);
  assert.deepEqual(urgente.hours, normal.hours);
  assert.notDeepEqual(urgente.prices, normal.prices);
});

test('URGENCIA: cada precio urgente es horas × tarifa × 1,3 redondeado', () => {
  const { hours, prices } = simulate({ ...URGENTE, N: 1000 });
  for (let i = 0; i < 1000; i++) {
    assert.equal(prices[i], Math.round(hours[i] * REF.tarifa * 1.3));
  }
});

test('URGENCIA: precio urgente medio ≈ 1,3 × precio esperado teórico (< 1 %)', () => {
  const { prices } = simulate(URGENTE);
  const esperado = (theoreticalMeanMinutes(REF) / 60) * REF.tarifa * 1.3;
  assert.ok(Math.abs(mean(prices) - esperado) / esperado < 0.01);
});

test('URGENCIA: sin el campo `urgencia` el resultado es idéntico a "normal"', () => {
  const { urgencia, ...sinUrgencia } = REF;
  assert.equal(urgencia, 'normal');
  const r1 = simulate({ ...sinUrgencia, N: 2000 });
  const r2 = simulate({ ...REF, N: 2000 });
  assert.deepEqual(r1.prices, r2.prices);
  assert.deepEqual(validateInputs(sinUrgencia), []);
});

test('URGENCIA: validación de la urgencia', () => {
  assert.deepEqual(validateInputs(URGENTE), []);
  for (const malo of ['express', '', 'Urgente', true, 1, null]) {
    const errores = validateInputsDetailed({ ...REF, urgencia: malo });
    assert.equal(errores.length, 1, `sin error para ${JSON.stringify(malo)}`);
    assert.deepEqual(errores[0].fields, ['urgencia']);
    assert.match(errores[0].message, /urgencia debe ser «normal» o «urgente»/);
  }
  assert.throws(() => simulate({ ...REF, urgencia: 'express' }), /urgencia/);
});
