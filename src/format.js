// Formato numérico es-CL: miles con punto, decimales con coma.
// Implementación propia para que el resultado no dependa del navegador.

function groupThousands(intDigits) {
  let out = '';
  for (let i = 0; i < intDigits.length; i++) {
    const remaining = intDigits.length - i;
    out += intDigits[i];
    if (remaining > 1 && remaining % 3 === 1) out += '.';
  }
  return out;
}

// Formatea `value` con exactamente `decimals` decimales.
export function formatNumber(value, decimals = 0) {
  if (!Number.isFinite(value)) throw new Error('formatNumber: valor no finito');
  const fixed = Math.abs(value).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const isZero = /^[0.]+$/.test(fixed);
  const sign = value < 0 && !isZero ? '-' : '';
  return sign + groupThousands(intPart) + (decPart !== undefined ? ',' + decPart : '');
}

// Horas con dos decimales: 44,72
export function formatHours(hours) {
  return formatNumber(hours, 2);
}

// Pesos enteros: 1.118.056
export function formatCLP(pesos) {
  return formatNumber(Math.round(pesos), 0);
}
