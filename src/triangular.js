// Muestreo de la distribución triangular (a, m, b) por inversa de la CDF.

// Transforma u ∈ [0, 1) en una muestra de Triangular(a, m, b).
export function triangularInverse(u, a, m, b) {
  if (b === a) return a;
  const range = b - a;
  const fc = (m - a) / range; // CDF en la moda
  let x;
  if (u < fc) {
    x = a + Math.sqrt(u * range * (m - a));
  } else {
    x = b - Math.sqrt((1 - u) * range * (b - m));
  }
  // Protección ante errores de redondeo de coma flotante.
  if (x < a) return a;
  if (x > b) return b;
  return x;
}

// Toma una muestra usando el generador `rng` (función que devuelve [0, 1)).
export function sampleTriangular(rng, a, m, b) {
  return triangularInverse(rng(), a, m, b);
}

// Media teórica de la triangular.
export function triangularMean(a, m, b) {
  return (a + m + b) / 3;
}
