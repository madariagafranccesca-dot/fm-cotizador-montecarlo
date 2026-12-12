// Conversión de horas a precio en pesos chilenos (CLP).

// Precio = horas · tarifa, redondeado al peso entero.
export function priceFromHours(hours, tarifa) {
  return Math.round(hours * tarifa);
}

export function hoursFromMinutes(minutes) {
  return minutes / 60;
}
