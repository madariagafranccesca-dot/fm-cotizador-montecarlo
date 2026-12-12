# CLAUDE.md — Cotizador Monte Carlo · F&M FlowModel

Calculadora web estática que estima horas y precio de un servicio de procesamiento de documentos mediante simulación Monte Carlo.

Repositorio público: `madariagafranccesca-dot/fm-cotizador-montecarlo`
Sitio: GitHub Pages (rama `main`, raíz del repositorio).

---

## 1. Reglas de datos (obligatorias)

- **Prohibido** subir datos reales de clientes, personas, empresas, correos, RUT, actas, montos reales o cualquier dato personal. El repositorio es público.
- **Prohibido** subir claves, tokens, contraseñas, archivos `.env`, credenciales o identificadores privados.
- Los valores de ejemplo son **ficticios** y viven solo en `src/defaults.js`.
- Si encuentras un dato sensible en el repositorio, detente, no lo repitas en commits, PRs ni comentarios, y avisa al responsable.
- No añadir analítica, cookies de terceros, fuentes externas ni llamadas a servicios externos desde el sitio.

## 2. Stack

- HTML5, CSS y JavaScript con **ES modules** (JavaScript puro).
- Sin frameworks, sin bundler, sin transpilación, sin backend, sin base de datos.
- Histograma dibujado con **canvas 2D** propio (sin librerías de gráficos).
- Pruebas con **Node.js LTS** y `node --test`. Node es solo herramienta de desarrollo; el sitio publicado no lo necesita.
- CI con **GitHub Actions**: ejecuta `node --test` en cada Pull Request y en cada push a `main`.

## 3. Arquitectura y entornos

**Arquitectura:** sitio estático de tres capas en el navegador: formulario (HTML) → núcleo de cálculo puro (JavaScript, sin DOM) → presentación (HTML/CSS + canvas). No hay servidor.

**Desarrollo** (local o sesión de Claude Code Web):
- Editar archivos en una rama de trabajo.
- Ejecutar `node --test` para las pruebas.
- Abrir `index.html` o levantar un servidor estático local (`python3 -m http.server`) para revisar la UI.
- Nada de esto se publica: solo los archivos del repositorio.

**Producción** (GitHub Pages):
- Sirve los mismos archivos estáticos de `main`.
- No hay variables de entorno, secretos ni entornos intermedios.
- Solo se despliega lo que se fusiona a `main` tras pasar CI y revisión del PR.

## 4. Estructura de carpetas

```
index.html
css/
  styles.css
src/
  rng.js          # generador pseudoaleatorio con semilla (mulberry32)
  triangular.js   # muestreo de distribución triangular (inversa de la CDF)
  simulate.js     # simulación Monte Carlo pura, sin DOM
  stats.js        # media, percentiles, percentil de un valor (percentileRank)
  pricing.js      # horas → precio CLP
  format.js       # formato es-CL
  chart.js        # histograma en canvas
  app.js          # UI: lee formulario, llama al núcleo, pinta resultados
  defaults.js     # valores de ejemplo ficticios
  bitacora.js     # bitácora de cotización: armado, validación y análisis (sin DOM)
tests/
  *.test.js
logs/
  README.md       # esquema de la bitácora y reglas de privacidad
  cotizacion-*.json  # bitácoras con códigos ficticios
  analisis/       # informes AAAA-MM-DD.md
.github/
  workflows/
    test.yml
CLAUDE.md
README.md
```

Regla: `src/` (excepto `app.js`, `chart.js` y `format.js`) **no toca el DOM**.

## 5. Modelo matemático

Entradas:
- `n`: número de documentos (entero ≥ 1).
- `a`, `m`, `b`: minutos por documento (mínimo, más probable, máximo), con `0 ≤ a ≤ m ≤ b`.
- `p`: fracción de documentos que requieren revisión humana, con `0 ≤ p ≤ 1`.
- `r`: minutos de revisión humana por documento revisado (`r ≥ 0`, valor fijo).
- `tarifa`: CLP por hora (`≥ 0`).
- `N`: número de simulaciones (entero entre 1.000 y 100.000; por defecto 10.000).
- `semilla`: entero; mismo input + misma semilla = mismos resultados exactos.
- `urgencia`: `'normal'` o `'urgente'` (opcional; si no se indica, `'normal'`).

Cálculo por simulación:
- Tiempo de cada documento: `T_i ~ Triangular(a, m, b)`.
- Revisión: `R_i ~ Bernoulli(p)` independiente por documento.
- Minutos totales: `M = Σ (T_i + R_i · r)`, para `i = 1..n`.
- Horas: `H = M / 60`.
- Factor de urgencia: `f = 1` si es normal; `f = 1,3` si es urgente (recargo de 30 %).
- Precio: `Precio = H · tarifa · f`, redondeado al peso entero.
- La urgencia **solo afecta al precio**: no cambia `T_i`, `R_i`, `M` ni `H`, ni consume números aleatorios (con la misma semilla, las horas son idénticas en modo normal y urgente).
- Como el factor es constante y positivo, el orden de los resultados no cambia: Pq(precio urgente) = 1,3 · Pq(precio normal), salvo el redondeo al peso (diferencia ≤ 1,15 CLP).

Media teórica:
- Minutos: `E[M] = n · [ (a + m + b) / 3 + p · r ]`.
- Horas: `E[M] / 60`.
- Precio esperado: `E[H] · tarifa · f`.

Percentiles:
- Ordenar ascendentemente los `N` resultados.
- Pq = valor en la posición `ceil(q · N) − 1` (índice base 0), con q ∈ {0,5; 0,8; 0,9}.
- El mismo criterio se usa en la UI y en las pruebas.

Validación: si algún input no cumple sus restricciones, mostrar un mensaje claro en español y **no simular**.

## 6. Resultados que muestra la UI

1. Histograma de horas totales (40 intervalos de igual ancho).
2. P50, P80 y P90 de **horas** y de **precio**.
3. Precio con la aclaración visible junto a él: **"Valores netos, sin IVA."**
   - **Urgencia:** selector Normal / Urgente en el formulario. Si es urgente, la tabla y la recomendación muestran el precio con recargo y aparece, junto al precio, la línea:
     > "Servicio urgente: los precios incluyen un recargo de 30 % sobre el precio normal (P80 normal: {precio P80 normal} CLP). Las horas no cambian."

     Si es normal, esa línea no se muestra.
4. Una frase fija de recomendación:
   > "Recomendamos cotizar al P80: {horas} horas, equivalentes a {precio} CLP. Valores netos, sin IVA."

   Con urgencia, `{precio}` es el P80 del precio urgente; la frase no cambia.
5. Botón **"Exportar bitácora (JSON)"** junto a los resultados. Descarga `cotizacion-AAAA-MM-DD-HHMM.json` (hora local) con la última simulación mostrada, según el esquema de `logs/README.md` (versión 1): `version`, `fecha`, `proyecto_id`, `entradas` (`n, a, m, b, p, r, tarifa, N, semilla, urgencia`; `p` como fracción), `resultados` (P50/P80/P90 de horas y precio), `horas_reales: null` y `notas: ""`.
   - El campo opcional **"Código de proyecto"** del formulario llena `proyecto_id`. Solo admite letras sin tilde, números y guiones (máx. 32), p. ej. `COT-001`; nunca nombres de clientes. Un código inválido impide exportar, pero no impide simular.

Formato numérico: es-CL (separador de miles con punto, decimales con coma; precio en pesos enteros).

## 7. Valores de ejemplo (`src/defaults.js`, ficticios)

| Parámetro | Valor |
|---|---|
| Documentos (`n`) | 200 |
| Minutos por documento (a / m / b) | 3 / 6 / 20 |
| Revisión humana (`p`) | 25 % |
| Minutos de revisión (`r`) | 15 |
| Tarifa | 25.000 CLP/h |
| Simulaciones (`N`) | 10.000 |
| Semilla | 42 |
| Urgencia | Normal |

Referencia teórica con estos valores: **E[M] = 2.683,33 min ≈ 44,72 h**. Esta es también el caso de prueba automática de referencia.

Con los mismos valores y urgencia **Urgente**, las horas son las mismas y el precio se multiplica por 1,3: la prueba automática verifica que el P80 del precio urgente sea 1,3 veces el P80 del precio normal.

## 8. Pruebas (obligatorias)

- Toda función de `src/` debe tener pruebas en `tests/`.
- **Prueba de media:** con el caso de referencia de la sección 7, `|media simulada − media teórica| / media teórica < 1 %`. (El error estándar esperado con 10.000 simulaciones es ≈ 0,04 %, así que la tolerancia de 1 % es amplia pero suficiente para detectar errores graves.)
- Pruebas adicionales mínimas:
  - Muestras triangulares siempre dentro de `[a, b]`.
  - Reproducibilidad: misma semilla → mismos resultados; semilla distinta → resultados distintos.
  - Validaciones de entrada (orden `a ≤ m ≤ b`, rangos de `p`, `N`, etc.).
  - Percentiles en conjuntos pequeños con valores conocidos.
  - Precio: horas × tarifa redondeado a pesos.
- Ninguna prueba depende de la red, de tiempo real ni de datos externos.
- CI debe quedar en verde antes de fusionar.

## 9. Flujo de trabajo con Git y Pull Requests (obligatorio)

- **Nunca** hacer commit directo a `main`.
- Trabajar en una rama por cambio. En Claude Code Web, usar la rama `claude/…` que asigna la sesión (es la única a la que puede hacer push); en local, `feature/<descripcion-corta>` o `fix/<descripcion-corta>`.
- Commits pequeños, con mensajes claros (en español o inglés, sin mezclar en un mismo commit).
- Abrir un Pull Request a `main` con: qué cambia, por qué, y cómo se probó (comando y resultado).
- Un PR se fusiona solo si:
  1. CI (`node --test`) está en verde;
  2. no contiene datos reales, claves ni tokens;
  3. cambia solo lo necesario para la tarea.
- No es obligatoria aprobación de un segundo revisor (repositorio de un solo mantenedor).
- Prohibido: `push --force` a `main`, reescribir historia publicada, y borrar ramas ajenas.

## 10. Estilo de código

- ES modules, funciones puras en `src/`, sin dependencias de runtime.
- Comentarios y mensajes de UI en español.
- Para mostrar datos del usuario usar `textContent`, nunca `innerHTML`.
- Sin `eval`, sin `new Function`, sin scripts inline en `index.html`.
- Nombres de variables y funciones en inglés o español, pero consistentes dentro de un archivo.

## 11. Qué NO hacer

- No añadir frameworks, bundlers, transpiladores ni dependencias CDN sin aprobación explícita.
- No cambiar la semilla por defecto, los valores de ejemplo ni la frase de recomendación sin pedirlo.
- No cambiar la distribución del modelo (triangular + Bernoulli) sin actualizar la sección 5 y la prueba de media.

## 12. Análisis de bitácoras

Reglas para cuando se pida analizar `logs/`:

- **Privacidad primero.** Si una bitácora contiene nombres de clientes, personas, RUT, correos o cualquier dato real identificable, detenerse y aplicar la sección 1: no repetir el dato en informes, commits ni PRs, y avisar al responsable.
- **Solo bitácoras completas.** Usar únicamente las bitácoras válidas (`validateBitacora` sin errores) con `horas_reales` numérico. Las que tengan `horas_reales: null` se excluyen, y el informe indica cuántas se excluyeron y por qué.
- **Percentil de cada proyecto.** Para cada bitácora, re-simular con sus mismas `entradas` y `semilla` y calcular en qué percentil de esa simulación cayeron las horas reales: `analizarBitacora(bitacora)` de `src/bitacora.js` (usa `percentileRank`: fracción de simulaciones con horas ≤ horas reales). Si `reproducible` es `false`, los resultados guardados no coinciden con el modelo actual: informarlo y no ocultarlo.
- **Criterio de subestimación.** Un proyecto supera su P80 si sus horas reales son mayores que el P80 re-simulado. Si **más del 20 %** de los proyectos analizados supera su P80, el modelo **subestima**: proponer qué parámetro ajustar (`a`, `m`, `b`, `p` o `r`) y con qué evidencia (p. ej. el patrón de los percentiles, la razón horas reales / media teórica, las `notas`, el efecto del cambio propuesto al re-simular las bitácoras). Con pocas bitácoras, señalar que la evidencia es débil.
- **Informe.** Escribir el informe en `logs/analisis/AAAA-MM-DD.md` (fecha del análisis) con: bitácoras usadas y excluidas, tabla `proyecto_id` · horas reales · P80 · percentil · supera P80, proporción que supera el P80, conclusión y propuesta. Solo códigos ficticios; sin datos personales.
- **Cambios por PR, sin aplicarlos solos.** Proponer los cambios en un Pull Request (sección 9). **No** modificar `src/defaults.js`, la semilla ni el modelo sin aprobación explícita del responsable; si se aprueba un cambio del modelo, actualizar también las secciones 5 y 7 y la prueba de media (sección 11).
