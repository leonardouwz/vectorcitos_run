# Mecánicas nuevas y balance (investigación, diciembre 2026)

> Rama `claude/conceptos` (prototipos). Para el hilo de la v1: lo marcado **«Llevar a la v1»** está pensado para copiarse tal cual.

## 1. Qué está funcionando en juegos de mecanografía

| Juego | Qué hace bien | Qué tomamos |
|---|---|---|
| **TypeRacer / Nitro Type** (entre los más visitados del nicho) | Carreras con texto real; en Nitro Type ganas dinero del juego para autos y adornos. Tiene **temporadas** con niveles por XP, autos y títulos que solo salen en esa época (p. ej. la temporada navideña hasta el 2 de enero), y desde la temporada 21 los premios salen de **logros de temporada**, no de estar arriba del ranking. Los «nitros» dejan saltarse una palabra. | Cosméticos por temporada que se ganan con logros (no solo comprando); comodín para saltar una palabra. |
| **Monkeytype** | Herramienta muy configurable, con estadísticas y modos de velocidad o precisión. | Estadísticas por letra al terminar (ya tenemos «palabras para practicar»). |
| **keybr** | Lecciones que se adaptan a tus letras débiles. | Prototipo **«Entrena tus fallos»**. |
| **Final Sentence** (Steam, salió en 2026; «battle royale» de tipeo) | La tensión viene de los errores: un fallo te devuelve al inicio de la línea y con tres fallos «cargan la bala». La crítica: si fallas pronto ya no puedes remontar. | Prototipo **Supervivencia**: vidas, pero se recuperan escribiendo limpio (así siempre se puede remontar). |
| **Ola de «survivors» de tipeo en Steam** (Typing Tales, Glyphica, Keyboard Survivors, Typesmith) | Partidas cortas con mejoras entre partidas; Typesmith ajusta la dificultad a tus PPM medidas. | Reto semanal con modificadores y meta de PPM según tu media (ver §2). |
| **Epistory / Nanotale** | El tipeo sirve para explorar y contar una historia. | Base para el modo historia/tutorial (después de la v1). |
| **Duolingo** (no es de tipeo, pero es la referencia de hábitos) | El **protector de racha** ayuda a seguir: dejar tener 2 subió los usuarios diarios y *no* hizo que se saltaran más días. Ligas semanales con ascenso y descenso. | Protector de racha para el reto diario; ranking semanal (ya existe en v1). |

## 2. Mecánicas propuestas

| Mecánica | Estado | Detalle |
|---|---|---|
| **Supervivencia** | ✅ Prototipo jugable | 5 vidas; cada fallo quita una; 8 palabras limpias seguidas devuelven una. Sin vidas: pantalla de derrota, **0 monedas** (no se farmea perdiendo), reintentar. Modo aparte del normal (botón en la ventana del nivel). |
| **Entrena tus fallos** | ✅ Prototipo jugable | Al terminar un nivel con fallos aparece el botón «Entrena tus fallos: s r». Arma una frase con palabras reales del juego que tienen tus 3 letras más falladas (esta partida + las últimas 20) y al final dice si aún te cuestan. |
| **Esquiva** | Ya estaba (0.10.x) | Las letras corren hacia Vectorcito. |
| **Fantasma** | Idea | Un Vectorcito translúcido corre a tu mejor marca del nivel. Le da sentido a repetir sin pagar monedas. |
| **Comodín** | Idea | 1 por nivel: salta una palabra; el nivel cuenta, pero sin la 3.ª estrella. Menos frustración en Extremo. |
| **Reto semanal con modificador** | Idea | Cada semana una regla: «sin tildes perdonadas», «solo mayúsculas», «frases al revés de rápido». Un trofeo por semana. |
| **Protector de racha** | Idea, **llevar a la v1** si hay tiempo | 1 gratis por semana, máximo 2 guardados. Se usa solo si faltas un día. |

## 3. Monedas: el problema y la propuesta

Medido con el simulador (`src/economy.ts`, test `src/economy.test.ts`; 150 niveles de 70 a 400 letras):

| Jugador | Hoy (v0.9.0) | Propuesta v1 |
|---|---|---|
| Casual, 20 min/día, 35 PPM | tienda completa en **12 días** | **41 días** |
| Intenso, 2 h/día, 70 PPM | **1 día** | 19 días |
| Repite el nivel que más paga, 2 h/día | **1 día** | 22 días |

El problema hoy: el combo paga **cada palabra limpia sin tope**, así que repetir un nivel largo da ~100 monedas por minuto. Con más niveles y más largos, empeora.

**Propuesta (llevar a la v1; constantes en `BAL`):**
- Lo grande sale de **avanzar**, que es finito: 15 por estrella nueva, 10 por superar un nivel la primera vez.
- Repetir paga poco: 1 + estrellas (máx. 4) + combo máximo alcanzado (máx. 5) + 4 si mejoras tu marca.
- El combo sigue en pantalla y sube la puntuación, pero ya no reparte monedas por palabra.
- **Energía fresca:** las primeras 150 monedas de cada día valen doble. Premia volver, no quedarse.
- **Vectorcito descansa:** pasadas 600 monedas en el día se gana el 25 %. Se avisa en pantalla, sin castigo.
- Reto diario 30 + regalo por racha (ya existe, 15–45).
- Sin cajas sorpresa ni compras con dinero real.

## 4. Trofeos coleccionables

No dan monedas (así no se mezclan con la economía); algunos desbloquean un cosmético **exclusivo** que no se compra. Se muestran en una vitrina del perfil público.

- **Progreso:** completar cada mapa; 3★ en todo un mapa (→ cosmético del mapa).
- **Habilidad:** 100 % de precisión en un nivel difícil; 60/80/100 PPM; nivel Extremo sin fallos (→ «Corona de precisión»).
- **Constancia:** racha de 7 y 30 días (con protector, para que no angustie).
- **Supervivencia:** superar un mapa entero en Supervivencia.
- **Temporada:** ver §5.

## 5. Cosméticos de temporada

| Temporada | Fechas propuestas | Ideas |
|---|---|---|
| Navidad + Reyes | 1 dic – 6 ene | gorro navideño, bufanda, estela de nieve, corona de Reyes (desde el 1 ene) |
| San Valentín | 7 – 15 feb | antena corazón, gafas corazón, estela de pétalos |
| Fiestas patrias | **¿qué país y fechas?** | escarapela, estela con los colores del país |
| Halloween | 20 oct – 2 nov | calabaza, capa, estela de murciélagos |
| Aniversario de Vectorcitos Run | noviembre (**¿qué día?**) | pastel en la antena, confeti, Vectorcito dorado |

Reglas para que no genere ansiedad:
- Cada temporada trae unos 5 trofeos de temporada que se ganan jugando (camino gratis) y 2 o 3 cosméticos en una tienda de temporada con monedas.
- Lo ganado se queda para siempre. **Vuelven cada año**: si te lo perdiste, lo consigues el próximo.
- La Navidad empieza ya: la v1 podría salir con 3 cosméticos navideños y sus trofeos.

## 6. Ni aburrido ni adictivo

- Partidas de ~1 minuto (3 frases) con final claro: invitan a parar, no a seguir sin fin.
- Topes suaves diarios y energía fresca: lo óptimo es jugar un rato cada día, no 4 horas.
- Contenido nuevo por temporada y mapas que se añaden: no se acaba el «por ver».
- Metas a la vista (próximo cosmético, trofeo, mapa) en vez de premios al azar.
- Un solo recordatorio diario (ya existe), sin notificaciones agresivas.
- Supervivencia y Entrena tus fallos dan variedad sin inflar las monedas.

## Fuentes

- Nitro Type: temporadas y premios — https://nitro.fandom.com/wiki/Seasons ; tráfico del nicho — https://www.similarweb.com/website/nitrotype.com/competitors
- Final Sentence — https://www.pcgamer.com/games/battle-royale/ive-been-training-my-whole-life-for-a-battle-royale-like-final-sentence-its-just-a-shame-the-demo-is-a-tad-undercooked-right-now ; https://www.gematsu.com/2026/04/battle-royale-typing-game-final-sentence-now-available
- Juegos de tipeo en Steam — https://steamdb.info/tag/1674 ; https://store.steampowered.com/app/2834520/Typing_Tales
- Nanotale/Epistory — https://www.gog.com/game/nanotale_typing_chronicles
- Duolingo, protector de racha — https://blog.duolingo.com/how-duolingo-streak-builds-habit ; https://lennysnewsletter.com/p/behind-the-product-duolingo-streaks
