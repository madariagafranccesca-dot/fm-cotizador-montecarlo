# Cotizador Monte Carlo · F&M FlowModel

Calculadora web que estima las **horas** y el **precio** de un servicio de procesamiento de documentos mediante **simulación Monte Carlo**. Es un sitio 100 % estático: todo el cálculo ocurre en el navegador y no se envía ningún dato a servidores.

> **Los valores de ejemplo precargados son ficticios.** No corresponden a ningún cliente ni cotización real.

## Qué hace

A partir de:

- número de documentos,
- minutos por documento (mínimo, más probable y máximo),
- porcentaje de documentos que requieren revisión humana y minutos por revisión,
- tarifa en CLP por hora,
- urgencia del servicio (**normal** o **urgente**),
- número de simulaciones y semilla,

la calculadora simula muchas veces el trabajo total. En cada simulación, el tiempo de cada documento sigue una distribución **triangular** y cada documento requiere revisión con una probabilidad fija (**Bernoulli**). Luego muestra:

- un histograma de horas totales (40 intervalos),
- los percentiles **P50, P80 y P90** de horas y de precio,
- una recomendación de cotizar al **P80**.

Si el servicio es **urgente**, el precio sube un **30 %** (las horas no cambian) y junto al precio aparece una línea que explica el recargo e indica el P80 del precio normal como referencia.

Los precios son **valores netos, sin IVA**. Con la misma entrada y la misma semilla se obtienen siempre los mismos resultados.

El modelo matemático completo está descrito en [`CLAUDE.md`](CLAUDE.md) (sección 5).

## Bitácoras de cotización

Tras simular, el botón **«Exportar bitácora (JSON)»** descarga un archivo `cotizacion-AAAA-MM-DD-HHMM.json` con las entradas y los percentiles de la cotización. El campo opcional **«Código de proyecto»** (p. ej. `COT-001`) identifica la bitácora; usa siempre códigos internos ficticios, nunca nombres de clientes. Al terminar el proyecto se completan las `horas_reales` y las bitácoras se usan para evaluar si el modelo subestima o sobreestima. El esquema y las instrucciones están en [`logs/README.md`](logs/README.md).

## Ejecutar las pruebas

Requiere [Node.js](https://nodejs.org/) LTS (solo como herramienta de desarrollo; el sitio publicado no lo necesita). No hay dependencias que instalar.

```bash
node --test
```

Las pruebas incluyen la verificación de la media: con el caso de referencia, la media simulada debe diferir menos de 1 % de la media teórica (2.683,33 minutos ≈ 44,72 horas). También verifican la regla de urgencia: con el mismo caso, el P80 del precio urgente es 1,3 veces el P80 del precio normal y las horas no cambian.

## Abrir el sitio en local

El sitio usa módulos de JavaScript (ES modules), que los navegadores no cargan desde `file://`. Levanta un servidor estático en la raíz del repositorio:

```bash
python3 -m http.server 8000
```

y abre <http://localhost:8000/> en el navegador.

## Publicación

El sitio se publica con **GitHub Pages** desde la rama `main` (raíz del repositorio). Solo se despliega lo que se fusiona a `main` después de pasar las pruebas automáticas (GitHub Actions ejecuta `node --test` en cada Pull Request y en cada push a `main`).

## Estructura

```
index.html          formulario y resultados
css/styles.css      estilos
src/                núcleo de cálculo (sin DOM) e interfaz
tests/              pruebas con node --test
logs/               bitácoras de cotización (solo códigos ficticios) e informes de análisis
.github/workflows/  integración continua
```
