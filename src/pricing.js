// Conversión de horas a precio en pesos chilenos (CLP).

// Urgencias admitidas y recargo de la urgencia (ver CLAUDE.md, sección 5).
export const URGENCIAS = Object.freeze(['normal', 'urgente']);
export const URGENCY_SURCHARGE = 0.3; // +30 % sobre el precio
export const URGENCY_FACTOR = 1 + URGENCY_SURCHARGE; // 1,3

// Factor de precio según la urgencia: 1 para 'normal', 1,3 para 'urgente'.
export function urgencyFactor(urgencia = 'normal') {
  if (urgencia === 'normal') return 1;
  if (urgencia === 'urgente') return URGENCY_FACTOR;
  throw new Error(`urgencyFactor: urgencia desconocida «${urgencia}»`);
}

// Precio = horas · tarifa · factor de urgencia, redondeado al peso entero.
// Sin `urgencia` (o con 'normal') el resultado es horas · tarifa.
export function priceFromHours(hours, tarifa, urgencia = 'normal') {
  return Math.round(hours * tarifa * urgencyFactor(urgencia));
}

export function hoursFromMinutes(minutes) {
  return minutes / 60;
}
