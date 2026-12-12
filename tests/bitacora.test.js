import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BITACORA_KEYS,
  ENTRADAS_KEYS,
  buildBitacora,
  serializeBitacora,
  bitacoraFilename,
  formatFecha,
  validateProyectoId,
  validateBitacora,
  analizarBitacora,
} from '../src/bitacora.js';
import { simulate } from '../src/simulate.js';
import { summarize, percentile } from '../src/stats.js';
import { DEFAULTS } from '../src/defaults.js';

// Fecha fija (hora local) para que las pruebas no dependan del reloj.
const FECHA = new Date(2026, 2, 5, 9, 7); // 5 de marzo de 2026, 09:07

// Caso de referencia con N reducido para que las pruebas sean rápidas.
const INPUT = { ...DEFAULTS, N: 2000 };
const SIM = simulate(INPUT);
const H = summarize(SIM.hours);
const C = summarize(SIM.prices);

function ejemplo(overrides = {}) {
  return {
    ...buildBitacora({ input: INPUT, hours: H, prices: C, proyectoId: 'COT-001', date: FECHA }),
    ...overrides,
  };
}

test('formatFecha y bitacoraFilename: AAAA-MM-DDTHH:MM y cotizacion-AAAA-MM-DD-HHMM.json', () => {
  assert.equal(formatFecha(FECHA), '2026-03-05T09:07');
  assert.equal(bitacoraFilename(FECHA), 'cotizacion-2026-03-05-0907.json');
  const fin = new Date(2026, 11, 31, 23, 59);
  assert.equal(formatFecha(fin), '2026-12-31T23:59');
  assert.equal(bitacoraFilename(fin), 'cotizacion-2026-12-31-2359.json');
});

test('buildBitacora: campos, orden y tipos del esquema version 1', () => {
  const b = ejemplo();
  assert.deepEqual(Object.keys(b), [...BITACORA_KEYS]);
  assert.equal(b.version, 1);
  assert.equal(typeof b.fecha, 'string');
  assert.equal(b.fecha, '2026-03-05T09:07');
  assert.equal(b.proyecto_id, 'COT-001');
  assert.deepEqual(Object.keys(b.entradas), [...ENTRADAS_KEYS]);
  for (const k of ENTRADAS_KEYS) {
    if (k === 'urgencia') assert.equal(typeof b.entradas[k], 'string');
    else assert.equal(typeof b.entradas[k], 'number', k);
  }
  assert.equal(b.entradas.p, 0.25); // p como fracción, igual que el modelo
  assert.deepEqual(Object.keys(b.resultados), ['horas', 'precio']);
  for (const g of ['horas', 'precio']) {
    assert.deepEqual(Object.keys(b.resultados[g]), ['p50', 'p80', 'p90']);
    for (const q of ['p50', 'p80', 'p90']) assert.equal(typeof b.resultados[g][q], 'number');
  }
  assert.equal(b.horas_reales, null);
  assert.equal(b.notas, '');
  assert.deepEqual(validateBitacora(b), []);
});

test('buildBitacora: resultados iguales a los percentiles de la simulación', () => {
  const b = ejemplo();
  assert.equal(b.resultados.horas.p80, percentile(SIM.hours, 0.8));
  assert.equal(b.resultados.precio.p80, percentile(SIM.prices, 0.8));
  assert.ok(Number.isInteger(b.resultados.precio.p50));
});

test('buildBitacora: proyecto_id vacío por defecto y urgencia normal si falta', () => {
  const { urgencia, ...sinUrgencia } = INPUT;
  const b = buildBitacora({ input: sinUrgencia, hours: H, prices: C, date: FECHA });
  assert.equal(b.proyecto_id, '');
  assert.equal(b.entradas.urgencia, 'normal');
  assert.deepEqual(validateBitacora(b), []);
});

test('serializeBitacora: JSON válido que se lee igual', () => {
  const b = ejemplo();
  const text = serializeBitacora(b);
  assert.ok(text.endsWith('\n'));
  const leida = JSON.parse(text);
  assert.deepEqual(leida, b);
  assert.deepEqual(validateBitacora(leida), []);
});

test('validateProyectoId: acepta vacío y códigos, rechaza nombres con espacios o tildes', () => {
  assert.equal(validateProyectoId(''), null);
  assert.equal(validateProyectoId('COT-001'), null);
  assert.equal(validateProyectoId('cot-2026-15'), null);
  assert.notEqual(validateProyectoId('Empresa Ficticia'), null);
  assert.notEqual(validateProyectoId('Ñandú'), null);
  assert.notEqual(validateProyectoId('-COT'), null);
  assert.notEqual(validateProyectoId('A'.repeat(33)), null);
  assert.notEqual(validateProyectoId(123), null);
});

test('validateBitacora: detecta campos faltantes, sobrantes y tipos incorrectos', () => {
  assert.equal(validateBitacora(null).length, 1);
  assert.equal(validateBitacora([]).length, 1);

  const sinNotas = ejemplo();
  delete sinNotas.notas;
  assert.ok(validateBitacora(sinNotas).some((e) => e.includes('«notas»')));

  assert.ok(validateBitacora(ejemplo({ cliente: 'x' })).some((e) => e.includes('«cliente»')));
  assert.ok(validateBitacora(ejemplo({ version: 2 })).some((e) => e.startsWith('version')));
  assert.ok(validateBitacora(ejemplo({ fecha: '2026-03-05' })).some((e) => e.startsWith('fecha')));
  assert.ok(validateBitacora(ejemplo({ proyecto_id: 'Juan Pérez' })).some((e) => e.startsWith('proyecto_id')));
  assert.ok(validateBitacora(ejemplo({ horas_reales: '50' })).some((e) => e.startsWith('horas_reales')));
  assert.ok(validateBitacora(ejemplo({ horas_reales: -1 })).some((e) => e.startsWith('horas_reales')));
  assert.ok(validateBitacora(ejemplo({ notas: null })).some((e) => e.startsWith('notas')));

  const b = ejemplo();
  b.entradas = { ...b.entradas, n: '200', urgencia: 'express' };
  const errs = validateBitacora(b);
  assert.ok(errs.some((e) => e.startsWith('entradas.n')));
  assert.ok(errs.some((e) => e.startsWith('entradas.urgencia')));

  const c = ejemplo();
  c.resultados = { horas: { p50: 1, p80: 2 }, precio: { p50: 1, p80: 2, p90: 'x' } };
  const errsC = validateBitacora(c);
  assert.ok(errsC.some((e) => e.includes('«p90»')));
  assert.ok(errsC.some((e) => e.startsWith('resultados.precio.p90')));

  // Con horas reales completadas sigue siendo válida.
  assert.deepEqual(validateBitacora(ejemplo({ horas_reales: 47.5, notas: 'ok' })), []);
});

test('analizarBitacora: re-simula con la misma semilla y ubica las horas reales', () => {
  // Horas reales exactamente en el P80 guardado: percentil ≥ 0,8 y no lo supera.
  const enP80 = analizarBitacora(ejemplo({ horas_reales: H.p80 }));
  assert.equal(enP80.reproducible, true);
  assert.equal(enP80.p80, H.p80);
  assert.equal(enP80.supera_p80, false);
  assert.ok(enP80.percentil >= 0.8 && enP80.percentil < 0.81);

  const alta = analizarBitacora(ejemplo({ horas_reales: H.p90 + 1 }));
  assert.equal(alta.supera_p80, true);
  assert.ok(alta.percentil > 0.9);

  assert.equal(analizarBitacora(ejemplo({ horas_reales: 0 })).percentil, 0);
  assert.equal(analizarBitacora(ejemplo({ horas_reales: 1e6 })).percentil, 1);

  // Si los resultados guardados no coinciden con la re-simulación, se avisa.
  const alterada = ejemplo({ horas_reales: 40 });
  alterada.resultados = { ...alterada.resultados, horas: { ...H, p80: H.p80 + 1 } };
  delete alterada.resultados.horas.mean;
  assert.equal(analizarBitacora(alterada).reproducible, false);
});

test('analizarBitacora: rechaza bitácoras sin horas_reales o inválidas', () => {
  assert.throws(() => analizarBitacora(ejemplo()), /horas_reales/);
  assert.throws(() => analizarBitacora(ejemplo({ version: 9, horas_reales: 10 })));
});
