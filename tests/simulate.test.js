import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, validateInputs, validateInputsDetailed, theoreticalMeanMinutes } from '../src/simulate.js';
import { mean } from '../src/stats.js';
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
