// Valores de ejemplo FICTICIOS (ver CLAUDE.md, sección 7).
// No corresponden a ningún cliente ni cotización real.

export const DEFAULTS = Object.freeze({
  n: 200,          // documentos
  a: 3,            // minutos mínimos por documento
  m: 6,            // minutos más probables por documento
  b: 20,           // minutos máximos por documento
  p: 0.25,         // fracción con revisión humana
  r: 15,           // minutos de revisión por documento revisado
  tarifa: 25000,   // CLP por hora
  N: 10000,        // simulaciones
  semilla: 42,
  urgencia: 'normal', // 'normal' | 'urgente' (urgente: precio +30 %)
});
