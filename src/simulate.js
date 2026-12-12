// Simulación Monte Carlo pura (sin DOM). Ver CLAUDE.md, sección 5.

import { mulberry32, SEED_MAX } from './rng.js';
import { sampleTriangular, triangularMean } from './triangular.js';
import { priceFromHours, hoursFromMinutes, URGENCIAS } from './pricing.js';

export const N_MIN = 1000;
export const N_MAX = 100000;

const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

// Valida las entradas. Devuelve una lista de { fields, message }, donde
// `fields` indica los campos involucrados y `message` está en español.
// La lista está vacía si todo es válido.
export function validateInputsDetailed(input) {
  const errors = [];
  const add = (fields, message) => errors.push({ fields, message });
  const { n, a, m, b, p, r, tarifa, N, semilla } = input ?? {};

  if (!isNum(n) || !Number.isInteger(n) || n < 1) {
    add(['n'], 'El número de documentos debe ser un entero mayor o igual a 1.');
  }

  const notNum = ['a', 'm', 'b'].filter((k) => !isNum(input?.[k]));
  if (notNum.length > 0) {
    add(notNum, 'Los minutos por documento (mínimo, más probable y máximo) deben ser números.');
  } else {
    if (a < 0) add(['a'], 'El mínimo de minutos por documento no puede ser negativo.');
    if (a > m) add(['a', 'm'], 'El mínimo de minutos no puede ser mayor que el valor más probable.');
    if (m > b) add(['m', 'b'], 'El valor más probable no puede ser mayor que el máximo de minutos.');
  }

  if (!isNum(p) || p < 0 || p > 1) {
    add(['p'], 'El porcentaje de revisión humana debe estar entre 0 % y 100 %.');
  }

  if (!isNum(r) || r < 0) {
    add(['r'], 'Los minutos de revisión deben ser un número mayor o igual a 0.');
  }

  if (!isNum(tarifa) || tarifa < 0) {
    add(['tarifa'], 'La tarifa debe ser un número mayor o igual a 0.');
  }

  if (!isNum(N) || !Number.isInteger(N) || N < N_MIN || N > N_MAX) {
    add(['N'], 'El número de simulaciones debe ser un entero entre 1.000 y 100.000.');
  }

  if (!isNum(semilla) || !Number.isInteger(semilla) || semilla < 0 || semilla > SEED_MAX) {
    add(['semilla'], 'La semilla debe ser un entero entre 0 y 4.294.967.295.');
  }

  // `urgencia` es opcional: si no viene, se considera 'normal'.
  const urgencia = input?.urgencia;
  if (urgencia !== undefined && !URGENCIAS.includes(urgencia)) {
    add(['urgencia'], 'La urgencia debe ser «normal» o «urgente».');
  }

  return errors;
}

// Igual que validateInputsDetailed, pero solo con los mensajes.
export function validateInputs(input) {
  return validateInputsDetailed(input).map((e) => e.message);
}

// Media teórica de minutos totales: E[M] = n · [ (a + m + b) / 3 + p · r ].
export function theoreticalMeanMinutes({ n, a, m, b, p, r }) {
  return n * (triangularMean(a, m, b) + p * r);
}

// Ejecuta N simulaciones. Lanza un error si las entradas no son válidas.
// Orden de muestreo por documento: primero T_i, luego R_i (necesario para
// la reproducibilidad exacta con la misma semilla).
// La urgencia solo multiplica el precio; no consume números aleatorios,
// así que minutos y horas son idénticos en modo normal y urgente.
export function simulate(input) {
  const errors = validateInputs(input);
  if (errors.length > 0) {
    const err = new Error(errors.join(' '));
    err.validationErrors = errors;
    throw err;
  }
  const { n, a, m, b, p, r, tarifa, N, semilla, urgencia = 'normal' } = input;
  const rng = mulberry32(semilla);

  const minutes = new Float64Array(N);
  const hours = new Float64Array(N);
  const prices = new Float64Array(N);

  for (let s = 0; s < N; s++) {
    let total = 0;
    for (let i = 0; i < n; i++) {
      total += sampleTriangular(rng, a, m, b);
      if (rng() < p) total += r; // R_i ~ Bernoulli(p)
    }
    minutes[s] = total;
    hours[s] = hoursFromMinutes(total);
    prices[s] = priceFromHours(hours[s], tarifa, urgencia);
  }

  return { minutes, hours, prices };
}
