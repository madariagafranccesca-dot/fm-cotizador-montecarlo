// Interfaz: lee el formulario, llama al núcleo de cálculo y pinta resultados.

import { DEFAULTS } from './defaults.js';
import { simulate, validateInputsDetailed } from './simulate.js';
import { priceFromHours, URGENCY_SURCHARGE } from './pricing.js';
import { summarize } from './stats.js';
import { formatHours, formatCLP, formatNumber } from './format.js';
import { drawHistogram } from './chart.js';
import {
  buildBitacora,
  serializeBitacora,
  bitacoraFilename,
  validateProyectoId,
} from './bitacora.js';

const FIELDS = ['n', 'a', 'm', 'b', 'p', 'r', 'tarifa', 'N', 'semilla'];
// Campos que no son numéricos (se leen como texto).
const ALL_FIELDS = [...FIELDS, 'urgencia'];

const $ = (id) => document.getElementById(id);
const form = $('quote-form');
const results = $('results');
const errorsBox = $('errors');
const errorList = $('error-list');
const canvas = $('histogram');

let lastHours = null;
let lastSummary = null;
// Última simulación mostrada: es la que se exporta en la bitácora, aunque
// después se editen los campos del formulario.
let lastRun = null;

// En el formulario `p` se muestra en porcentaje (25 ↔ 0,25).
function fillDefaults() {
  for (const key of FIELDS) {
    const value = key === 'p' ? DEFAULTS.p * 100 : DEFAULTS[key];
    $(`f-${key}`).value = String(value);
  }
  $('f-urgencia').value = DEFAULTS.urgencia;
  $('f-proyecto').value = '';
}

// Lee los campos como números; un campo vacío o no numérico queda como NaN.
function readInputs() {
  const input = {};
  for (const key of FIELDS) {
    const v = $(`f-${key}`).valueAsNumber;
    input[key] = key === 'p' ? v / 100 : v;
  }
  input.urgencia = $('f-urgencia').value;
  return input;
}

function showErrors(messages) {
  errorList.replaceChildren(
    ...messages.map((msg) => {
      const li = document.createElement('li');
      li.textContent = msg;
      return li;
    }),
  );
  errorsBox.hidden = messages.length === 0;
}

function setText(id, text) {
  $(id).textContent = text;
}

function render(input, hours, prices) {
  const h = summarize(hours);
  const c = summarize(prices);

  setText('h-p50', formatHours(h.p50));
  setText('h-p80', formatHours(h.p80));
  setText('h-p90', formatHours(h.p90));
  setText('c-p50', formatCLP(c.p50));
  setText('c-p80', formatCLP(c.p80));
  setText('c-p90', formatCLP(c.p90));

  setText(
    'recommendation',
    `Recomendamos cotizar al P80: ${formatHours(h.p80)} horas, equivalentes a ${formatCLP(c.p80)} CLP. Valores netos, sin IVA.`,
  );

  // Línea que explica el recargo, junto al precio (solo si es urgente).
  const note = $('urgency-note');
  if (input.urgencia === 'urgente') {
    const pct = formatNumber(URGENCY_SURCHARGE * 100);
    const p80Normal = priceFromHours(h.p80, input.tarifa, 'normal');
    note.textContent =
      `Servicio urgente: los precios incluyen un recargo de ${pct} % sobre el precio normal ` +
      `(P80 normal: ${formatCLP(p80Normal)} CLP). Las horas no cambian.`;
    note.hidden = false;
  } else {
    note.textContent = '';
    note.hidden = true;
  }

  setText(
    'sim-info',
    `${formatNumber(input.N)} simulaciones · semilla ${input.semilla} · 40 intervalos. ` +
      `Media simulada: ${formatHours(h.mean)} horas.`,
  );

  results.hidden = false;
  lastHours = hours;
  lastSummary = h;
  lastRun = { input: { ...input }, hours: h, prices: c };
  setExportMessage('', false);
  draw();
}

function draw() {
  if (!lastHours) return;
  drawHistogram(canvas, lastHours, {
    formatX: (v) => formatNumber(v, 1),
    marks: [
      { value: lastSummary.p50, label: `P50 ${formatHours(lastSummary.p50)} h` },
      { value: lastSummary.p80, label: `P80 ${formatHours(lastSummary.p80)} h` },
      { value: lastSummary.p90, label: `P90 ${formatHours(lastSummary.p90)} h` },
    ],
  });
}

function markInvalid(detailed) {
  const invalid = new Set(detailed.flatMap((e) => e.fields));
  for (const key of ALL_FIELDS) {
    $(`f-${key}`).setAttribute('aria-invalid', invalid.has(key) ? 'true' : 'false');
  }
}

function onSubmit(event) {
  event.preventDefault();
  const input = readInputs();
  const detailed = validateInputsDetailed(input);
  const errors = detailed.map((e) => e.message);
  markInvalid(detailed);
  showErrors(errors);
  if (errors.length > 0) {
    results.hidden = true;
    return; // No se simula si hay errores.
  }
  const { hours, prices } = simulate(input);
  render(input, hours, prices);
}

function setExportMessage(text, isError) {
  const msg = $('export-msg');
  msg.textContent = text;
  msg.classList.toggle('error-text', isError);
}

// Descarga la bitácora de la última simulación como archivo JSON.
function onExport() {
  if (!lastRun) return;
  const proyecto = $('f-proyecto');
  const proyectoId = proyecto.value.trim();
  const idError = validateProyectoId(proyectoId);
  proyecto.setAttribute('aria-invalid', idError ? 'true' : 'false');
  if (idError) {
    setExportMessage(idError, true);
    return;
  }
  const date = new Date();
  const bitacora = buildBitacora({ ...lastRun, proyectoId, date });
  const blob = new Blob([serializeBitacora(bitacora)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = bitacoraFilename(date);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  setExportMessage(
    `Bitácora descargada: ${link.download}. Completa «horas_reales» al terminar el proyecto.`,
    false,
  );
}

form.addEventListener('submit', onSubmit);
$('export-btn').addEventListener('click', onExport);
$('reset-btn').addEventListener('click', () => {
  fillDefaults();
  showErrors([]);
  for (const key of ALL_FIELDS) $(`f-${key}`).setAttribute('aria-invalid', 'false');
  $('f-proyecto').setAttribute('aria-invalid', 'false');
});

let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(draw, 150);
});

fillDefaults();
