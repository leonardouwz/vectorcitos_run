# Contexto para los videos y la publicidad de Vectorcitos Run

> Para copiar o añadir al repositorio que crea los videos. Todo lo de aquí es lo que se sabe hoy; lo marcado como **por definir** lo decide el dueño (habla español: responde en español).
> No incluyas llaves ni secretos en este documento ni en el repositorio: la API key de Sol la pasa el dueño directamente en el proyecto de videos (variable de entorno).

## 1. El producto en una frase

**Vectorcitos Run** es un juego web gratis, en español e inglés, donde aprendes mecanografía escribiendo frases completas mientras Vectorcito, un robot verde, corre por escenarios 3D. Lema de la página: «Aprende mecanografía jugando». Público: estudiantes universitarios (y cualquiera que quiera escribir más rápido).

- Juego: https://vectorcitos-run.vercel.app (se puede instalar como app desde el navegador).
- Lanzamiento grande de la **v1.0.0** previsto en ~1 semana desde el 2026-11-29 (fecha final por confirmar).

## 2. Qué se puede enseñar (funciones reales)

Hoy en producción (v0.9.0):
- 3 mundos con 30 niveles cada uno (fácil, intermedio, difícil), práctica libre, **reto diario** (3 frases con racha), **contrarreloj** de 60 s, retar a un amigo con un enlace.
- **Teclado de colores**: cada dedo tiene su color y se ilumina la tecla que toca (rojo, naranja, amarillo, verde, azul, morado, rosa, turquesa, blanco).
- Combos por palabras limpias, monedas, **tienda con más de 50 cosméticos** (gorros, gafas, capas, mochilas, colores y estelas de partículas: corazones, estrellas, llamas, copos, burbujas, notas musicales, rayos…).
- Escenarios 3D distintos por dificultad (mar con islas, montañas con aurora, ciudad neón), música propia por mundo.

Novedades de la v1.0.0 (en la rama `claude/v1-diseno`, aún en revisión; confirma con el dueño qué entra antes de prometerlo en un video):
- Menú renovado con barra de estado y mapa 3D de niveles que se **arrastra con el dedo**; ciudades por mundo que se desbloquean con estrellas.
- **Cuentas con Google** (guardar progreso y jugar desde cualquier dispositivo) y **comunidad**: rankings de la semana y de siempre con los personajes de cada jugador, perfiles, seguir jugadores y **mejor marca del mundo en cada nivel**.
- Calidad gráfica elegible (baja a máxima) para que corra bien en cualquier equipo.
- Próximamente en la v1: más mapas (hasta «extremo»), tutorial con manos 3D, nuevos cosméticos rediseñados.

## 3. Identidad visual y tono

- Colores: azul noche casi negro `#050429`, **verde neón `#17ff93`** como acento, rosa y turquesa de apoyo; el teclado usa los 9 colores de dedos de arriba. Fuentes: Syne Mono (títulos y frases) e Inter (texto).
- Personaje: Vectorcito, robot cúbico verde con ojos y boca rectangulares y una bolita en la antena (modelo 3D en `public/models/vectorcito.glb`, imagen frontal en `public/brand/vectorcito-front.png`). **Diseño propio: no copiar mascotas de otras marcas.**
- Tono: cercano, divertido, motivador, sin burlarse de los errores. Mensajes tipo «escribe más rápido sin mirar el teclado», «una frase al día». Español neutro y versión en inglés.
- Idiomas: cada pieza en **español e inglés**.

## 4. Materiales ya existentes en el repositorio del juego

- `public/og-image.jpg` (imagen para compartir), `public/brand/` (manos, Vectorcito), `public/icons/*.webp` (iconos de cosméticos, fondo transparente), `public/icon-512.png` y `favicon.svg`.
- `public/audio/*.mp3`: música generada, una por mundo (`menu`, `easy`, `medium`, `hard`, `practice`).
- `assets/vectorcitos_run_poster.png` y `assets/vectorcitos_run_ppt.pdf`: póster y presentación de la versión original.
- `public/models/vectorcito.glb`: modelo 3D del personaje (separado en partes).

## 5. Cómo conseguir tomas del juego

1. **Capturas y video del juego real** (recomendado): abre https://vectorcitos-run.vercel.app (o la vista previa de la v1) en un teléfono real y graba pantalla; o con Playwright + Chromium: `recordVideo` y `page.screenshot` con `deviceScaleFactor: 2`. Ojo: sin GPU el renderizado 3D es lento y a pocos cuadros; para video fluido, graba en un dispositivo real o en una máquina con GPU.
2. **Escenas de Vectorcito para animar**: el modelo `vectorcito.glb` se puede renderizar en un visor (Three.js) y exportar a video; los cosméticos son accesorios 3D sobre el mismo modelo.
3. Para ver cómo se juega en la v1, la vista previa es https://vectorcitos-run-git-claude-v1-diseno-leonardouwz-projects.vercel.app (puede cambiar mientras se desarrolla).

## 6. Piezas a producir (propuesta, a confirmar con el dueño)

| Pieza | Formato | Idea |
|---|---|---|
| Teaser | vertical 9:16, 10–15 s | «¿Cuántas palabras por minuto escribes?» → Vectorcito corre → logo y enlace |
| Tráiler del lanzamiento | 16:9, 30–45 s | mundos 3D, teclado de colores, cosméticos, ranking y cuentas; cierre con la fecha |
| Tutorial corto | vertical, 20–30 s | dónde van los dedos, con el teclado de colores |
| Reto diario / racha | vertical, 10 s | «Tu racha: 7 días» |
| Carrusel «5 funciones» | cuadrado 1:1, 5–7 láminas | mundos, teclado de colores, reto diario, cosméticos, ranking |
| Póster de lanzamiento | 2:3 y 1:1 | Vectorcito grande, «Vectorcitos Run v1.0», enlace/QR |

Guion base del tráiler (voz en off, **borrador**):
- ES: «Escribir rápido se aprende jugando. Conoce a Vectorcito. Corre por mares, montañas y ciudades de neón mientras tus dedos aprenden dónde van. Reto diario, rankings, cosméticos y tu progreso en cualquier dispositivo. Vectorcitos Run. Gratis. Juega ahora.»
- EN: «Fast typing is learned by playing. Meet Vectorcito. Run through seas, mountains and neon cities while your fingers learn where to go. Daily challenge, rankings, cosmetics, and your progress on any device. Vectorcitos Run. Free. Play now.»

## 7. Voz con Sol (por definir)

- El dueño quiere usar **Sol**, una API de voz parecida a ElevenLabs, para las voces en off (español e inglés) y quizá para la voz de personajes.
- La API key se la pasa el dueño en el proyecto de videos. **No la escribas en archivos ni en commits**; usa una variable de entorno (por ejemplo `SOL_API_KEY`) y una herramienta de credenciales.
- Pendiente de revisar con la documentación de Sol: voces disponibles en español neutro e inglés, formato de salida (mp3/wav), límites y costo, y cómo se alinea el audio con los subtítulos.

## 8. Redes sociales (por definir)

- Crear cuentas para anunciar el lanzamiento (plataformas, nombre de usuario y correo por decidir con el dueño; prioridad probable: TikTok, Instagram y YouTube Shorts por ser un público universitario).
- Nombre sugerido para todas las cuentas: **Vectorcitos Run** (verificar disponibilidad).
- Calendario sugerido de la semana de lanzamiento: teaser (día -5), tutorial corto (-3), adelanto de cosméticos (-2), cuenta regresiva (-1), tráiler y póster (día 0), reto diario con ranking (día +1 en adelante).
- Cada publicación enlaza a https://vectorcitos-run.vercel.app.

## 9. Presupuesto de arte

- Los créditos de **Higgsfield** (imágenes, 3D, audio) son **limitados**: generar solo lo imprescindible, preferir lo que se pueda hacer por código o con herramientas gratuitas. Una hoja de iconos cuesta menos de 1 crédito; los modelos 3D cuestan decenas.
- Antes de generar algo caro, revisa si ya existe en `public/`, `assets/` o en el propio juego (se puede grabar).

## 10. Cosas que NO hacer

- No usar arte oficial de la mascota de otras marcas ni parecerse demasiado a ellas.
- No prometer en un video funciones que no estén en producción el día de la publicación.
- No publicar nada (cuentas, anuncios) sin que el dueño lo apruebe.
