# Bitácoras de cotización

Esta carpeta guarda las **bitácoras** que exporta el cotizador con el botón **«Exportar bitácora (JSON)»**. Sirven para evaluar el modelo: al terminar un proyecto se anotan las horas reales y se compara con lo que predijo la simulación.

> ⚠️ **Regla obligatoria — repositorio público.** Aquí solo se suben bitácoras con **códigos de proyecto ficticios** (p. ej. `COT-001`). **Nunca** nombres de clientes, empresas o personas, RUT, correos, montos reales de contratos ni ningún dato personal, tampoco en `notas` ni en el nombre del archivo. Si una bitácora real necesita contexto identificable, guárdala fuera de este repositorio.

## Esquema (versión 1)

Archivo: `cotizacion-AAAA-MM-DD-HHMM.json` (fecha y hora local de la exportación).

```json
{
  "version": 1,
  "fecha": "2026-03-05T09:07",
  "proyecto_id": "COT-001",
  "entradas": {
    "n": 200, "a": 3, "m": 6, "b": 20, "p": 0.25, "r": 15,
    "tarifa": 25000, "N": 10000, "semilla": 42, "urgencia": "normal"
  },
  "resultados": {
    "horas":  { "p50": 44.76691131469473, "p80": 46.26003951400455, "p90": 47.025436007689365 },
    "precio": { "p50": 1119173, "p80": 1156501, "p90": 1175636 }
  },
  "horas_reales": null,
  "notas": ""
}
```

(Ejemplo con los valores ficticios por defecto; `proyecto_id` también es ficticio.)

| Campo | Tipo | Descripción |
|---|---|---|
| `version` | número | Versión del esquema. Hoy siempre `1`. |
| `fecha` | texto | Fecha y hora local de la exportación, `AAAA-MM-DDTHH:MM`. |
| `proyecto_id` | texto | Código interno ficticio (letras sin tilde, números y guiones; máx. 32). Puede quedar vacío `""`. |
| `entradas` | objeto | Entradas exactas de la simulación (ver `CLAUDE.md`, sección 5). `p` va como **fracción** (0,25 = 25 %). `urgencia` es `"normal"` o `"urgente"`. |
| `resultados.horas` | objeto | P50, P80 y P90 de horas totales simuladas (sin redondear). |
| `resultados.precio` | objeto | P50, P80 y P90 del precio en CLP enteros, netos sin IVA (con recargo si es urgente). |
| `horas_reales` | número o `null` | Horas reales del proyecto. `null` hasta que termine. |
| `notas` | texto | Comentarios breves, **sin datos personales ni de clientes**. |

Con las mismas `entradas` (incluida la `semilla`) la simulación es reproducible, así que los `resultados` se pueden recalcular exactamente durante el análisis.

## Cómo completar `horas_reales`

1. Al cotizar, escribe un **código de proyecto** ficticio en el formulario, pulsa **Simular** y luego **Exportar bitácora (JSON)**. Se exporta siempre la última simulación mostrada.
2. Cuando el proyecto termine, abre el archivo en un editor de texto.
3. Reemplaza `null` en `"horas_reales"` por el total de horas trabajadas, como número con **punto decimal** (formato JSON, no es-CL): por ejemplo `47.5`, no `"47,5"` ni `"47 h"`.
4. Opcional: agrega en `"notas"` una explicación breve (p. ej. `"documentos más largos de lo previsto"`), sin nombres ni datos personales.
5. No modifiques `entradas` ni `resultados`: el análisis re-simula con ellos y detecta si no coinciden.
6. Revisa que el archivo no contenga datos reales identificables y súbelo a `logs/` mediante un Pull Request (nunca directo a `main`).

Las bitácoras con `"horas_reales": null` se ignoran en el análisis.

## Análisis

Los informes de análisis se guardan en [`logs/analisis/`](analisis/) como `AAAA-MM-DD.md`. Las reglas del análisis están en [`CLAUDE.md`](../CLAUDE.md), sección «Análisis de bitácoras».
