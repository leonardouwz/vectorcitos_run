# Vectorcitos Run: contexto completo del proyecto

> Este archivo es el punto de partida para cualquier sesión nueva (incluido el proyecto de Claude Code en la nube con subagentes). Léelo entero antes de tocar nada. Última actualización: 2026-11-30.
> El dueño habla español: **responde siempre en español**, con texto claro y sin jerga innecesaria. Los textos del juego van en **español e inglés** (`src/i18n.ts`).

## 1. Qué es

Juego web de mecanografía para estudiantes universitarios: se escriben frases completas mientras Vectorcito (un robot verde cúbico con una bolita en la antena) corre por un escenario 3D. Niveles, reto diario, contrarreloj, práctica, monedas, tienda de cosméticos, ranking, retar a un amigo, instalable (PWA).

- Producción: https://vectorcitos-run.vercel.app (rama `main`).
- Repositorio: https://github.com/leonardouwz/vectorcitos_run
- Stack: TypeScript estricto + Vite 8 + Three.js 0.187, Vitest. Funciones de servidor en `api/` (Vercel, ESM: los imports llevan sufijo `.js`). Almacenamiento: Vercel Blob (privado). Sin framework de UI: HTML por plantillas y CSS propio (`src/style.css`, `src/v1.css`).
- Proyecto de Vercel: `vectorcitos-run`, equipo `team_le3lVjZPxbuqb2OIpD9J5q7i`. Variables ya configuradas: `ADMIN_KEY`, `VAPID_*`, `CRON_SECRET`, `SESSION_SECRET` (firma de sesiones de cuenta), `GOOGLE_CLIENT_ID` (ID de cliente OAuth web; los «orígenes autorizados» en Google Cloud son producción y la vista previa de v1).

## 2. Ramas y reglas (acordadas con el dueño)

| Rama | Para qué | Vista previa |
|---|---|---|
| `main` | Producción. Solo entra lo aprobado, **por pull request y solo cuando el dueño pide el merge explícitamente.** Hoy: **v1.0.0** (lanzada el 2026-12-12). | https://vectorcitos-run.vercel.app |
| `claude/zen-albattani-tmnejk` | «Pruebas»: ideas estructuradas ya definidas, para la versión actual. Hoy está igual que producción (`test.ts` vacío). | https://vectorcitos-run-git-claude-zen-alba-b0cadc-leonardouwz-projects.vercel.app |
| `claude/conceptos` | Experimentos (modo **Esquiva**). No se mezcla con `main` sin que el dueño lo decida. Versiones 1.3.x. | https://vectorcitos-run-git-claude-conceptos-leonardouwz-projects.vercel.app |
| `claude/v1-diseno` | **Rediseño radical para la v1.0.0** (carcasa con HUD, mapa 3D, cuentas, comunidad). Se revisa con el dueño antes de decidir si entra. **Es la rama de trabajo activa.** | https://vectorcitos-run-git-claude-v1-diseno-leonardouwz-projects.vercel.app |

- Lo que sirve a varias ramas se pasa con un merge y se avisa al dueño.
- Si Vercel no despliega solo un push, se lanza a mano (herramienta `create_deployment` con `gitSource`, sin `target`).
- Las vistas previas de Vercel responden 403 a `curl`; para mirarlas usa la herramienta `web_fetch_vercel_url`.
- **GitHub:** ya no hay herramientas `mcp__github__*`. Usa `git` para ramas y push, y `gh api` (REST) para PR y demás. `gh pr`/`gh issue` (GraphQL) fallan.

## 3. Versiones (v0.0.0)

- 1.º = temporada o cambio realmente grande (la `v1.0.0` es el lanzamiento oficial; ahí se añade la ventana de «novedades de la versión»); 2.º = mecánicas y novedades; 3.º = arreglos y cambios pequeños. Solo cuentan cambios significativos, no cada commit.
- Cada entorno cuenta aparte y su lista vive en `src/versions/`: `production.ts` (`main`), `test.ts`, `concept.ts` (1.3.x), `v1.ts`. **Cada vez que se haga un cambio que cuente, añade su entrada en el archivo de la rama (es + en).** En pruebas cada cambio sube su número.
- **En producción solo cuenta el merge:** al hacer merge a `main`, las entradas de `test.ts` se resumen en UNA entrada de `production.ts` que sube un paso sobre la última (tercer número si todo es pequeño; segundo si hay mecánica o novedad) y `test.ts` se vacía. Las de producción ya publicadas no se cambian. Las versiones de conceptos deben ser mayores que la de producción (por eso 1.3.x desde la v1.2.0).
- **Novedades:** una entrada con `news` (puntos es/en) abre la ventana de «Novedades» una vez a quien ya jugaba (al jugador nuevo no). Al hacer merge de la v1 a `main`, la entrada de `production.ts` debe llevar ese `news`.
- Se muestra abajo a la izquierda solo en el inicio (`v0.9.0` en producción; `vX · pruebas/conceptos/diseño v1` en las demás). El entorno se detecta al compilar (`vite.config.ts`).

## 4. Estado actual (2026-11-30)

**Rama v1: 5 mapas** (Muy fácil, Fácil, Intermedio, Difícil, Extremo; `WORLD_ORDER`/`UNLOCK_STARS` en `src/worlds.ts`, Extremo se abre con 60 ★) con 150 niveles.

**Producción v0.9.0**: 3 mundos (fácil, medio, difícil) con 30 niveles cada uno + práctica (14 ejercicios); **cada nivel son 3 frases seguidas** (la suya y dos de la misma dificultad, siempre las mismas por nivel: `levelTexts` en `src/modes.ts`); más de 50 cosméticos con modelos 3D e iconos; estelas con partículas propias; modo desarrollador (`#admin`, niveles remotos); reto diario; contrarreloj; retos por enlace; push + recordatorio diario (cron).

**Rama v1 (`claude/v1-diseno`)**, lo hecho y probado en navegador simulado:
- **Carcasa**: HUD arriba, navegación por pestañas (Jugar, Reto, Tienda, Progreso, Ajustes), panel, pantallas de resultados dentro de la carcasa. `src/hub.ts`.
- **Mapa 3D interactivo** (`src/atlas3d.ts`): ciudades por mundo (se desbloquean por estrellas: `UNLOCK_STARS` en `src/worlds.ts`), camino de niveles en zigzag hasta el horizonte, ventana 3D al elegir nivel. **Se arrastra agarrando un punto (con inercia)**, rueda y teclado. **Se dibuja a medida que avanzas**: ventana de ~16 niveles por delante, detalle por cercanía (base → número y anillo → estrellas y haz), camino por tramos. En el teléfono el bloque «Continuar» va **arriba** (debajo del título de ruta).
- **Escenario** (`src/world.ts`): cielo, sol, estrellas, aurora, nubes, suelo y mar acompañan a la cámara; ciudad, montañas, islas y teclas flotantes se **quedan quietas** y se reciclan hacia delante (`follow`). Suelo con **rejilla dibujada en shader** (antialias por `fwidth`, se desvanece con la distancia) en vez de líneas de 1 px (arregló el parpadeo/rayas en la tablet del dueño; **falta confirmarlo en su tablet real**).
- **Calidad gráfica** (`src/quality.ts`, Ajustes → «Calidad gráfica», se aplica al recargar): Automática, Baja, Media, Alta, Máxima. Automática: teléfono = media; tablet = media con resolución tope 1,25; PC = alta, pero la calidad automática **apaga el brillo (bloom) sola** si va lento (revisa cada 2 s; ignora cuadros >0,6 s). Baja = sin brillo, resolución 1, la mitad de objetos y menos partículas.
- **Cuentas con Google** (`api/account.ts`, `api/_account.ts`, `src/account.ts`): inicio con el botón oficial de Google (el servidor verifica el token con `oauth2.googleapis.com/tokeninfo`; sesión propia HMAC de 30 días en `SESSION_SECRET`). Al vincular, el progreso local se **fusiona sin perder nada** con el de la cuenta (`mergeSnapshots`: mejor de cada nivel, monedas máximas, cosméticos de ambos, rachas, días del reto). Sincroniza solo ~4 s tras cada avance; sincronizar ahora, cerrar sesión, borrar cuenta. Opcional: sin cuenta todo funciona igual. La sección aparece en Ajustes solo si el servidor tiene `GOOGLE_CLIENT_ID`.
- **Comunidad** (`src/community.ts`, `api/players.ts`, `api/_community.ts`): nombre público único y moderado (3–16 letras/números/_, palabras prohibidas es/en con trampas simples, reservados), rankings **Semana / Siempre / Siguiendo** con los accesorios de cada jugador, perfil público, seguir/dejar de seguir, y **mejor marca global por nivel** en la ventana del nivel. Datos en `public/index.json` y `public/level-<id>.json` del Blob.
- **Medición de rendimiento**: `scripts/perf.cjs` (equipos simulados + calidades). Hallazgo: lo caro es el **brillo de neón y la resolución**, no la geometría (la «baja» con menos objetos casi no redujo triángulos porque ya van instanciados).

- **Trofeos, supervivencia y temporadas** (rama v1): `src/trophies.ts` (lista y premios), `src/awards.ts` (cobro), `src/seasons.ts` (fechas: Navidad 1 dic–6 ene, San Valentín, Fiestas Patrias, Halloween, Aniversario en noviembre). Los cosméticos con `season` solo se compran en su temporada; `reward` no se venden (premio de trofeo). Supervivencia = 3 vidas, se abre al superar el nivel. Iconos de sheet6 se cortan con `rembg` (fondo degradado).

**Límites conocidos (pendientes para el lanzamiento):**
- Comunidad en un solo archivo de Blob: dos publicaciones a la vez pueden pisarse. **Migrar a base de datos** (Neon Postgres o Upstash Redis del Marketplace de Vercel, planes gratis) antes de tener muchos jugadores.
- Las puntuaciones las manda el cliente (hay topes, no hay anti-trampa).
- El login real con Google y el ranking solo se probaron con servidor simulado; falta probarlos con cuenta real en la vista previa de v1 (si la pantalla de consentimiento de OAuth está en «Pruebas», solo entran los usuarios de prueba: hay que publicarla).
- La configuración de Google puede tardar entre 5 min y unas horas en aplicarse.
- Mapa y rendimiento: solo medido con GPU por software (swiftshader); falta probar en dispositivos reales (tablet del dueño, teléfono de gama baja, PC).

## 5. Hoja de ruta

**Para la v1.0.0 (lanzamiento en ~1 semana desde 2026-11-29):**
1. **Mapas en lugar de solo dificultades** (estilo Geometry Dash): los niveles se agrupan en *mapas* con escalas más amplias (muy fácil, normal, intermedio, difícil… y **extremo** como tope inicial); se irán añadiendo más mapas durante el lanzamiento. La distribución detallada se decide con el dueño.
2. **Muchos más niveles** (hoy 30 por dificultad), con más texto; el editor del modo desarrollador ya permite añadir niveles.
3. **Rediseño total de los cosméticos** (modelos 3D más detallados y mejor acabado) con arte **más barato**: los créditos de Higgsfield se acaban (una hoja de iconos <1 crédito; modelos 3D decenas). Preferir iconos/modelos por código o herramientas gratuitas.
4. **Modo tutorial / historia**: enseña a jugar mostrando dónde van los dedos con **animaciones 3D** (manos 3D con cada dedo de su color). Tiene que verse muy bien. Aquí empieza la historia.
5. **Ventana de «novedades de la versión»** al lanzar la v1.0.0.
6. Comunidad: moderación más fuerte (reportar, panel en modo desarrollador), base de datos, anti-trampa básico. **Chat grupal: fuera de la v1.**
7. Rehacer en la carcasa: guía, ranking antiguo, buzón; verificar tablet/horizontal.
8. Skins (personajes enteros, caras) y **Claudito**: skin inspirada en la mascota de Claude pero con diseño propio y cambios claros (nombre, forma y detalles distintos; nada del arte oficial). Solo caro o al terminar todos los niveles.
9. Mucho más adelante (~v3): instalador móvil de tienda; si hace falta, Vercel Pro u otra plataforma.

**Lanzamiento y publicidad:** cuentas en redes, videos promocionales, pósters, imágenes y carruseles. Contexto completo y guion en **`docs/CONTEXTO-VIDEOS.md`** (se usa en el repositorio de videos).

## 6. Mapa del código

- `src/scene.ts` (renderer, cámara, modos menu/play/shop/hub/atlas, calidad adaptable), `src/world.ts` (escenarios por tema, suelo en shader, `follow`), `src/lands/` (un archivo por mapa detallado: `meadow` Muy fácil, `coast` Fácil, `snow` Intermedio, `neon` Difícil, `volcano` Extremo; cada uno define sus cinco lugares al jugar, el decorado del camino de niveles, su isla en el mapa del mundo y los nombres), `src/kit.ts` (taller de piezas: une todo en una sola malla con color por vértice, viento y brillo), `src/chunks.ts` (turna los tramos de 48 m al jugar y arma camino e islas; tope de 12.000 triángulos por tramo, lo vigila `chunks.test.ts`; los colores de letreros y tarjetas de cada mapa están en `v1.css`, `[data-land]`), `src/hero.ts` (Vectorcito por partes, cosméticos 3D, shader de color), `src/trails.ts` (estelas), `src/atlas3d.ts` (mapa), `src/hub.ts` (carcasa y pestañas), `src/ui.ts` (partida, resultados, pantallas heredadas), `src/store.ts` (progreso local, `snapshot`/`applySnapshot`), `src/content.ts` (frases y niveles; **añade frases siempre AL FINAL de cada lista**: ids 1-30 los primeros 10 de fácil/medio/difícil, luego 1001…/2001…/3001…; muy fácil 4001…, extremo 5001…; solo caracteres de teclado normal, nada de « » °), `src/modes.ts` (reto diario, contrarreloj, `levelTexts`), `src/cosmetics.ts` (catálogo `ITEMS`), `src/quality.ts`, `src/account.ts`, `src/community.ts`, `src/i18n.ts`, `src/versions/`.
- `api/`: `account.ts` (login, sync, nombre público, seguir, borrar), `players.ts` (rankings, perfil, marcas), `rank.ts` (ranking antiguo por salas), `levels.ts`, `suggest.ts`/`inbox.ts` (buzón), `push.ts`/`remind.ts`, `admin.ts`. Los archivos con `_` son utilidades.
- `public/`: `models/vectorcito.glb`, `icons/*.webp` (iconos de cosméticos), `audio/*.mp3` (música por mundo), `brand/`, `og-image.jpg`. `assets/icon-sheets/` (hojas de iconos) y `scripts/slice-icons.py` (las corta; ver abajo).
- Los cosméticos se definen en `ITEMS` (slot head/face/body/skin/trail; rareza por precio; acabados metal/cycle/dark/dev/pearl); el color usa un shader de matiz/saturación/brillo inyectado (`uHue/uSat/uBright`).

## 7. Cómo probar (muy importante: el dueño pidió ser cuidadoso)

- **Tipos y tests:** `npx tsc --noEmit && npx vitest run` (hoy 68 tests; incluyen servidor con Blob simulado y `src/progress.test.ts`: migración desde la v0.9 y cuenta con varios dispositivos, que hay que mantener en verde: protegen el progreso de los jugadores).
- **Pruebas en navegador** (Playwright con Chromium ya instalado; GPU por software, lento): levanta `npx vite --port 5198` y corre en segundo plano (con Monitor):
  - `scripts/e2e-hub.cjs <nombre> <ancho> <alto> <táctil 1/0> [3d]` (menú, mapa, resultados),
  - `scripts/e2e-drag.cjs <nombre> <ancho> <alto> [mundo 0|1|2]` (arrastre, ventana de niveles, suelo; deja capturas `drag-*.png`),
  - `scripts/e2e-level.cjs` (juega el nivel 1 completo con sus 3 frases),
  - `scripts/e2e-news.cjs` (ventana de novedades; necesita vite con `VERCEL=1 VERCEL_GIT_COMMIT_REF=claude/v1-diseno` para el canal v1),
  - `scripts/e2e-community.cjs`, `scripts/e2e-record.cjs` (comunidad y marca global, con servidor simulado),
  - `scripts/e2e-trophies.cjs [ancho] [alto]` (trofeos, supervivencia, temporada de Navidad en la tienda; necesita fecha en temporada),
  - `scripts/ui-audit.cjs` (**revisión de interfaz con nota 0-100** por pantalla y dispositivo, en 10 tamaños: desbordes, botones pequeños o tapados, contraste; `--shots=carpeta` guarda capturas, `--only=` elige tamaños). **Al añadir cualquier pantalla, ventana o interfaz nueva, o antes de una versión, sigue la skill `revision-interfaz` (`.claude/skills/`)**: registra la pantalla en `SCREENS`, corre la medición, mira las capturas con `design-critique` y `accessibility-review` y entrega un informe con notas, qué mejorar y qué falta,
  - **Cosméticos nuevos (pipeline de iconos propio, sin créditos):** entrada en `ITEMS` (`src/cosmetics.ts`), modelo en `src/hero.ts` (o estilo en `src/trails.ts`), nombre del icono en `src/icon-names-extra.ts`; luego `node scripts/render-icons.cjs <carpeta> id[:b|:h|:hb]` + `python3 scripts/compose-icons.py <carpeta> id` (accesorios, desde su modelo 3D con fondo negro/blanco) o `node scripts/render-trail-icons.cjs <carpeta> trail-id` + `python3 scripts/compose-trail-icons.py` (estelas). No edites `src/` mientras corre (recarga la página).
  - `scripts/e2e-cosmetics.cjs <carpeta> [ids]` (captura cada cosmético 3D en primer plano, de frente y de espaldas; úsalo al crear o cambiar un cosmético en `src/hero.ts`),
  - `scripts/e2e-shop.cjs` (tienda heredada), `scripts/perf.cjs [calidades] [equipos]` (rendimiento).
  - Las capturas se miran con Read. Borra las capturas (`*.png` sueltas) antes de hacer commit.
- Trucos: el canvas se oculta con `#scene{opacity:0}` (no `display:none`: se necesita para eventos de puntero); `aria-disabled` cuenta como deshabilitado en Playwright (`force: true`); los servidores en segundo plano mueren si la sesión se reinicia (relanzar vite).
- Si el sistema bloquea un comando por «falso positivo» (a veces con heredocs de Python o ciertos `rm`), escribe el script con la herramienta de escritura y ejecútalo aparte.
- El hook de fin de turno pide dejar todo **commiteado y subido** a la rama actual: hazlo (nunca subas capturas ni secretos).

## 8. Otros acuerdos

- Los créditos de **Higgsfield** son limitados: generar solo lo necesario (una hoja de iconos 4×3 con `gpt_image_2_6` ≈ 0,75 créditos; se descarga de cloudfront y se corta con `scripts/slice-icons.py`).
- Nunca pongas secretos en el repositorio ni en mensajes: van como variables de entorno de Vercel (tipo `sensitive`) o con la herramienta de credenciales.
- No se crea PR ni se hace merge a `main` sin que el dueño lo pida.
- El dueño valora: animaciones fluidas, diseño que **no parezca hecho con vibecoding**, patrones de juego profesionales, móvil primero (y PC/tablet bien), y que todo se pruebe antes de entregarlo.

## 9. Flujo de merge a producción (resumen)

1. Pasar a la rama de pruebas lo aprobado; resumir `test.ts` en una entrada de `production.ts` y vaciar `test.ts`; `tsc` y tests en verde; commit y push.
2. Abrir el PR a `main` (con `gh api`, siguiendo la plantilla si existe) **solo si el dueño lo pidió** y mergearlo.
3. Traer `main` a `claude/v1-diseno` y `claude/conceptos` con merge y avisar (en `ui.ts` suele haber conflicto: la tienda vieja ya no existe en v1; conserva la del hub y añade lo nuevo, p. ej. el color perla, en `src/hub.ts`).
