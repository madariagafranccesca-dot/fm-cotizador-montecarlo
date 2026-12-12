// Bitácora de cotización (sin DOM). Ver CLAUDE.md, secciones 6 y 12.
// Guarda las entradas y los percentiles de una simulación para compararlos,
// al terminar el proyecto, con las horas reales.

import { simulate } from './simulate.js';
import { percentileRank, summarize } from './stats.js';
import { URGENCIAS } from './pricing.js';

export const BITACORA_VERSION = 1;

// Orden fijo de las claves (el JSON exportado siempre tiene esta forma).
export const BITACORA_KEYS = Object.freeze([
  'version', 'fecha', 'proyecto_id', 'entradas', 'resultados', 'horas_reales', 'notas',
]);
export const ENTRADAS_KEYS = Object.freeze([
  'n', 'a', 'm', 'b', 'p', 'r', 'tarifa', 'N', 'semilla', 'urgencia',
]);
export const PERCENTIL_KEYS = Object.freeze(['p50', 'p80', 'p90']);

// Código de proyecto: vacío o letras, números y guiones (máx. 32), p. ej. COT-001.
// Sin espacios ni tildes, para desalentar nombres de clientes o personas.
const PROYECTO_ID_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,31}$/;
const FECHA_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const pad2 = (x) => String(x).padStart(2, '0');
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isPlainObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

// Fecha local en formato AAAA-MM-DDTHH:MM.
export function formatFecha(date) {
  return (
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  );
}

// Nombre de archivo: cotizacion-AAAA-MM-DD-HHMM.json (hora local).
export function bitacoraFilename(date) {
  const [dia, hora] = formatFecha(date).split('T');
  return `cotizacion-${dia}-${hora.replace(':', '')}.json`;
}

// Devuelve un mensaje de error en español, o null si el código es válido.
export function validateProyectoId(id) {
  if (typeof id !== 'string') return 'El código de proyecto debe ser texto.';
  if (id === '' || PROYECTO_ID_RE.test(id)) return null;
  return (
    'El código de proyecto solo admite letras sin tilde, números y guiones ' +
    '(máximo 32 caracteres), p. ej. COT-001. No uses nombres de clientes.'
  );
}

// Arma la bitácora. `input` son las entradas YA validadas de la simulación
// (p como fracción); `hours` y `prices` son los resúmenes de summarize().
export function buildBitacora({ input, hours, prices, proyectoId = '', date }) {
  const entradas = {};
  for (const k of ENTRADAS_KEYS) entradas[k] = input[k];
  if (entradas.urgencia === undefined) entradas.urgencia = 'normal';

  const pick = (s) => ({ p50: s.p50, p80: s.p80, p90: s.p90 });

  return {
    version: BITACORA_VERSION,
    fecha: formatFecha(date),
    proyecto_id: proyectoId.trim(),
    entradas,
    resultados: { horas: pick(hours), precio: pick(prices) },
    horas_reales: null,
    notas: '',
  };
}

// Texto JSON que se descarga (indentado, con salto de línea final).
export function serializeBitacora(bitacora) {
  return JSON.stringify(bitacora, null, 2) + '\n';
}

function checkExactKeys(obj, keys, path, errors) {
  for (const k of keys) if (!(k in obj)) errors.push(`${path}: falta el campo «${k}».`);
  for (const k of Object.keys(obj)) {
    if (!keys.includes(k)) errors.push(`${path}: campo no permitido «${k}».`);
  }
}

// Valida la forma y los tipos de una bitácora (p. ej. leída desde logs/).
// Devuelve una lista de errores en español; vacía si es válida.
export function validateBitacora(b) {
  const errors = [];
  if (!isPlainObject(b)) return ['La bitácora debe ser un objeto JSON.'];
  checkExactKeys(b, BITACORA_KEYS, 'bitácora', errors);

  if (b.version !== BITACORA_VERSION) errors.push(`version: debe ser ${BITACORA_VERSION}.`);
  if (typeof b.fecha !== 'string' || !FECHA_RE.test(b.fecha)) {
    errors.push('fecha: debe ser texto con formato AAAA-MM-DDTHH:MM.');
  }
  const idError = validateProyectoId(b.proyecto_id);
  if (idError) errors.push(`proyecto_id: ${idError}`);

  if (!isPlainObject(b.entradas)) {
    errors.push('entradas: debe ser un objeto.');
  } else {
    checkExactKeys(b.entradas, ENTRADAS_KEYS, 'entradas', errors);
    for (const k of ENTRADAS_KEYS) {
      if (k === 'urgencia') {
        if (!URGENCIAS.includes(b.entradas.urgencia)) {
          errors.push('entradas.urgencia: debe ser «normal» o «urgente».');
        }
      } else if (k in b.entradas && !isNum(b.entradas[k])) {
        errors.push(`entradas.${k}: debe ser un número.`);
      }
    }
  }

  if (!isPlainObject(b.resultados)) {
    errors.push('resultados: debe ser un objeto.');
  } else {
    checkExactKeys(b.resultados, ['horas', 'precio'], 'resultados', errors);
    for (const grupo of ['horas', 'precio']) {
      const g = b.resultados[grupo];
      if (!isPlainObject(g)) {
        if (grupo in b.resultados) errors.push(`resultados.${grupo}: debe ser un objeto.`);
        continue;
      }
      checkExactKeys(g, PERCENTIL_KEYS, `resultados.${grupo}`, errors);
      for (const q of PERCENTIL_KEYS) {
        if (q in g && !isNum(g[q])) errors.push(`resultados.${grupo}.${q}: debe ser un número.`);
      }
    }
  }

  if (b.horas_reales !== null && !(isNum(b.horas_reales) && b.horas_reales >= 0)) {
    errors.push('horas_reales: debe ser null o un número mayor o igual a 0.');
  }
  if (typeof b.notas !== 'string') errors.push('notas: debe ser texto.');

  return errors;
}

// Re-simula una bitácora con sus mismas entradas y semilla y ubica las horas
// reales dentro de esa simulación. Devuelve:
//   percentil:    fracción de simulaciones con horas ≤ horas reales, en [0, 1];
//   p80:          P80 de horas re-simulado;
//   supera_p80:   true si las horas reales son mayores que ese P80;
//   reproducible: true si los P50/P80/P90 re-simulados coinciden con los guardados
//                 (si es false, la bitácora se generó con otra versión del modelo).
export function analizarBitacora(bitacora) {
  const errors = validateBitacora(bitacora);
  if (errors.length > 0) throw new Error(errors.join(' '));
  if (bitacora.horas_reales === null) {
    throw new Error('analizarBitacora: la bitácora no tiene horas_reales.');
  }
  const { hours } = simulate(bitacora.entradas);
  const s = summarize(hours);
  const guardado = bitacora.resultados.horas;
  const reproducible = PERCENTIL_KEYS.every(
    (q) => Math.abs(s[q] - guardado[q]) <= 1e-9 * Math.max(1, Math.abs(s[q])),
  );
  return {
    percentil: percentileRank(hours, bitacora.horas_reales),
    p80: s.p80,
    supera_p80: bitacora.horas_reales > s.p80,
    reproducible,
  };
}
