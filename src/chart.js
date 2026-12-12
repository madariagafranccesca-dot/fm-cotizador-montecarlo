// Histograma de horas dibujado con canvas 2D propio.

export const HISTOGRAM_BINS = 40;

// Cálculo puro de los intervalos (sin DOM): `bins` intervalos de igual ancho
// entre el mínimo y el máximo. El último intervalo incluye el máximo.
export function computeHistogram(values, bins = HISTOGRAM_BINS) {
  if (values.length === 0) throw new Error('computeHistogram: conjunto vacío');
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  // Si todos los valores son iguales, se usa un rango de ancho 1 centrado.
  if (max === min) {
    min -= 0.5;
    max += 0.5;
  }
  const width = (max - min) / bins;
  const counts = new Array(bins).fill(0);
  for (const v of values) {
    let k = Math.floor((v - min) / width);
    if (k >= bins) k = bins - 1;
    if (k < 0) k = 0;
    counts[k]++;
  }
  return { min, max, width, counts };
}

// Dibuja el histograma en `canvas`. `marks` es una lista opcional de
// líneas verticales { value, label }.
export function drawHistogram(canvas, values, { marks = [], formatX = String } = {}) {
  const hist = computeHistogram(values);
  const dpr = globalThis.devicePixelRatio || 1;
  const cssWidth = canvas.clientWidth || 640;
  const cssHeight = canvas.clientHeight || 320;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  const style = getComputedStyle(canvas);
  const colorBar = style.getPropertyValue('--chart-bar').trim() || '#2f6f8f';
  const colorAxis = style.getPropertyValue('--chart-axis').trim() || '#555';
  const colorMark = style.getPropertyValue('--chart-mark').trim() || '#b4442c';
  const colorBg = style.getPropertyValue('--card').trim() || '#fff';
  const font = '12px system-ui, sans-serif';

  const pad = { top: 24, right: 16, bottom: 40, left: 48 };
  const plotW = cssWidth - pad.left - pad.right;
  const plotH = cssHeight - pad.top - pad.bottom;
  const maxCount = Math.max(...hist.counts);
  const xOf = (v) => pad.left + ((v - hist.min) / (hist.max - hist.min)) * plotW;
  const yOf = (c) => pad.top + plotH - (c / maxCount) * plotH;

  // Barras
  ctx.fillStyle = colorBar;
  const barW = plotW / hist.counts.length;
  hist.counts.forEach((c, k) => {
    if (c === 0) return;
    const x = pad.left + k * barW;
    const y = yOf(c);
    ctx.fillRect(x + 0.5, y, Math.max(barW - 1, 1), pad.top + plotH - y);
  });

  // Ejes
  ctx.strokeStyle = colorAxis;
  ctx.fillStyle = colorAxis;
  ctx.lineWidth = 1;
  ctx.font = font;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.stroke();

  // Marcas del eje X (5 divisiones)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i <= 5; i++) {
    const v = hist.min + ((hist.max - hist.min) * i) / 5;
    const x = xOf(v);
    ctx.beginPath();
    ctx.moveTo(x, pad.top + plotH);
    ctx.lineTo(x, pad.top + plotH + 4);
    ctx.stroke();
    ctx.fillText(formatX(v), x, pad.top + plotH + 6);
  }
  ctx.fillText('Horas totales', pad.left + plotW / 2, pad.top + plotH + 22);

  // Eje Y: frecuencia máxima
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(maxCount), pad.left - 6, pad.top);
  ctx.fillText('0', pad.left - 6, pad.top + plotH);

  // Líneas de percentiles
  ctx.strokeStyle = colorMark;
  ctx.fillStyle = colorMark;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.setLineDash([4, 3]);
  marks.forEach(({ value }) => {
    const x = xOf(value);
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + plotH);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  // Etiquetas escalonadas y con fondo, para que no se superpongan.
  marks.forEach(({ value, label }, idx) => {
    const x = xOf(value) + 3;
    const y = pad.top - 18 + idx * 14;
    const w = ctx.measureText(label).width;
    ctx.fillStyle = colorBg;
    ctx.fillRect(x - 1, y - 1, w + 2, 14);
    ctx.fillStyle = colorMark;
    ctx.fillText(label, x, y);
  });

  return hist;
}
