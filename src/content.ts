export type Lang = "es" | "en";
export type Diff = "easy" | "medium" | "hard" | "practice";
export const DIFFS: Diff[] = ["easy", "medium", "hard", "practice"];

type Text = { es: string; en: string };
// Importante: añade frases siempre AL FINAL de cada lista. El número de cada nivel
// (y el avance guardado de los jugadores) depende del orden. Los 10 primeros de cada mundo son los ids 1-30;
// del 11.º en adelante: 1001… (fácil), 2001… (medio), 3001… (difícil).
const T: Record<"easy" | "medium" | "hard", Text[]> = {
  easy: [
    { es: "El sol brilla sobre el mar.", en: "The sun shines on the sea." },
    { es: "El cielo es azul.", en: "The sky is blue." },
    { es: "Las olas susurran secretos.", en: "The waves whisper secrets." },
    { es: "Las gaviotas vuelan en el cielo.", en: "Seagulls fly across the sky." },
    { es: "La luna brilla en la noche.", en: "The moon shines in the night." },
    { es: "Los árboles susurran con el viento.", en: "The trees whisper in the wind." },
    { es: "La brisa huele a mar.", en: "The breeze smells like the sea." },
    { es: "Un pez salta en el agua.", en: "A fish jumps out of the water." },
    { es: "Mi gato duerme al sol.", en: "My cat sleeps in the sun." },
    { es: "Hoy es un buen día.", en: "Today is a good day." },
    { es: "La tortuga camina despacio.", en: "The turtle walks slowly." },
    { es: "Me gusta el helado de fresa.", en: "I like strawberry ice cream." },
    { es: "El perro corre por el parque.", en: "The dog runs through the park." },
    { es: "Mañana iremos a la playa.", en: "Tomorrow we will go to the beach." },
    { es: "Las flores huelen muy bien.", en: "The flowers smell so good." },
    { es: "Mi amigo toca la guitarra.", en: "My friend plays the guitar." },
    { es: "Hoy cenamos pizza caliente.", en: "Tonight we eat hot pizza." },
    { es: "El tren pasa por el puente.", en: "The train crosses the bridge." },
    { es: "La luna sonríe sobre el lago.", en: "The moon smiles over the lake." },
    { es: "Escribo con las dos manos.", en: "I type with both hands." },
    { es: "El gato duerme en el sofá.", en: "The cat sleeps on the sofa." },
    { es: "Pedro lee un libro de cuentos.", en: "Peter reads a storybook." },
    { es: "Las nubes bailan con el viento.", en: "The clouds dance with the wind." },
    { es: "Mi abuela hace pan casero.", en: "My grandma bakes homemade bread." },
    { es: "Dos patos nadan en el río.", en: "Two ducks swim in the river." },
    { es: "Hoy el cielo está muy azul.", en: "Today the sky is very blue." },
    { es: "Subimos la colina con calma.", en: "We climb the hill calmly." },
    { es: "La abeja visita cada flor.", en: "The bee visits every flower." },
    { es: "Compré manzanas en el mercado.", en: "I bought apples at the market." },
    { es: "El barco sale al amanecer.", en: "The boat leaves at dawn." },
  ],
  medium: [
    { es: "El viento sopla suavemente entre los árboles.", en: "The wind blows gently between the trees." },
    { es: "Las estrellas iluminan la noche oscura.", en: "The stars light up the dark night." },
    { es: "Los ríos fluyen con fuerza en primavera.", en: "Rivers flow with strength in spring." },
    { es: "La montaña se eleva majestuosamente.", en: "The mountain rises majestically." },
    { es: "Los océanos son vastos e impresionantes.", en: "The oceans are vast and impressive." },
    { es: "Un pequeño vector corre hacia el horizonte.", en: "A tiny vector runs toward the horizon." },
    { es: "Las nubes viajan despacio sobre la ciudad.", en: "The clouds travel slowly over the city." },
    { es: "Escribir cada día hace más rápidos tus dedos.", en: "Typing every day makes your fingers faster." },
    { es: "El faro guía a los barcos en la oscuridad.", en: "The lighthouse guides the ships in the dark." },
    { es: "¿Cuántas estrellas puedes ganar hoy?", en: "How many stars can you earn today?" },
    { es: "Cuando llueve, el campo huele a tierra mojada.", en: "When it rains, the countryside smells of wet earth." },
    { es: "Los músicos afinan sus instrumentos antes del concierto.", en: "The musicians tune their instruments before the concert." },
    { es: "Aprender a escribir sin mirar el teclado toma práctica.", en: "Learning to type without looking at the keyboard takes practice." },
    { es: "El robot recorre la ciudad buscando mensajes perdidos.", en: "The robot walks the city looking for lost messages." },
    { es: "Cada palabra correcta te acerca un paso más a la meta.", en: "Every correct word brings you one step closer to the goal." },
    { es: "En la biblioteca se escuchan las páginas y los pasos suaves.", en: "In the library you can hear the pages and the soft footsteps." },
    { es: "Las montañas guardan secretos que el viento cuenta de noche.", en: "The mountains keep secrets that the wind tells at night." },
    { es: "Un buen ritmo vale más que una velocidad desordenada.", en: "A steady rhythm is worth more than messy speed." },
    { es: "El faro enciende su luz cuando el sol se esconde en el mar.", en: "The lighthouse lights its beam when the sun hides in the sea." },
    { es: "Practicar un poco cada día convierte los errores en aciertos.", en: "Practicing a little every day turns mistakes into wins." },
    { es: "El cartero recorre el barrio entregando cartas de todos los colores.", en: "The mail carrier walks the neighborhood delivering letters of every color." },
    { es: "Una buena postura de manos ayuda a escribir más rápido y sin cansancio.", en: "Good hand posture helps you type faster and without getting tired." },
    { es: "Al caer la tarde, las luces de la ciudad se encienden una por una.", en: "As evening falls, the city lights turn on one by one." },
    { es: "Mi hermana dice que practicar un poco todos los días hace maravillas.", en: "My sister says that practicing a little every day works wonders." },
    { es: "El detective siguió las huellas hasta una puerta que nadie conocía.", en: "The detective followed the footprints to a door nobody knew about." },
    { es: "Cuando mantienes la calma, los dedos encuentran las teclas solos.", en: "When you stay calm, your fingers find the keys on their own." },
    { es: "En la feria del pueblo había globos, música y un tragafuegos muy simpático.", en: "At the town fair there were balloons, music and a very friendly fire-eater." },
    { es: "La receta secreta de la abuela lleva canela, miel y mucha paciencia.", en: "Grandma's secret recipe takes cinnamon, honey and a lot of patience." },
    { es: "Escribir con precisión es más importante que escribir con prisa.", en: "Typing accurately matters more than typing in a hurry." },
    { es: "El científico anotó cada resultado antes de apagar las luces del laboratorio.", en: "The scientist wrote down every result before turning off the lab lights." },
  ],
  hard: [
    { es: "La vida es un viaje lleno de sorpresas inesperadas.", en: "Life is a journey full of unexpected surprises." },
    { es: "El conocimiento es poder y la curiosidad es la clave.", en: "Knowledge is power and curiosity is the key." },
    { es: "Las experiencias nos moldean y nos definen.", en: "Our experiences shape us and define who we are." },
    { es: "El arte es la expresión más pura del alma humana.", en: "Art is the purest expression of the human soul." },
    { es: "La naturaleza nos ofrece belleza y serenidad.", en: "Nature offers us beauty and serenity." },
    { es: "Quien practica cada día llega más lejos que quien corre una sola vez.", en: "Whoever practices every day goes farther than whoever sprints once." },
    { es: "Después de la tormenta, el cielo se llena de colores y la calma regresa al valle.", en: "After the storm, the sky fills with color and calm returns to the valley." },
    { es: "Cada error es una lección: aprende de él, respira y vuelve a intentarlo con más fuerza.", en: "Every mistake is a lesson: learn from it, breathe, and try again with more strength." },
    { es: "La biblioteca guardaba mapas antiguos, relojes rotos y cartas que nadie se atrevió a abrir.", en: "The library kept old maps, broken clocks and letters that nobody dared to open." },
    { es: "Entre teclas y pantallas, el pequeño vector aprendió que la velocidad nace de la precisión.", en: "Between keys and screens, the tiny vector learned that speed is born from precision." },
    { es: "A veces el camino más largo es el que enseña más, porque cada tropiezo deja una lección escondida.", en: "Sometimes the longest road teaches the most, because every stumble leaves a hidden lesson." },
    { es: "El reloj de la plaza marcaba las doce, y la ciudad entera contuvo la respiración antes del primer trueno.", en: "The square's clock struck twelve, and the whole city held its breath before the first thunder." },
    { es: "Entre cables, engranajes y luces parpadeantes, el pequeño robot descubrió que también podía soñar.", en: "Among cables, gears and blinking lights, the little robot discovered that it could dream too." },
    { es: "La paciencia no es esperar sin hacer nada: es seguir practicando mientras el resultado todavía no llega.", en: "Patience is not waiting around doing nothing: it is practicing while the result has not arrived yet." },
    { es: "Nadie recuerda el esfuerzo de las primeras páginas, pero todos celebran cuando el libro por fin termina.", en: "Nobody remembers the effort of the first pages, but everyone cheers when the book is finally done." },
    { es: "Cuando el teclado se vuelve una extensión de tus manos, las ideas viajan a la pantalla sin pedir permiso.", en: "When the keyboard becomes an extension of your hands, ideas travel to the screen without asking permission." },
    { es: "La tormenta pasó, el cielo se vistió de naranja y los pájaros volvieron a cantar sobre los tejados mojados.", en: "The storm passed, the sky dressed in orange and the birds sang again over the wet rooftops." },
    { es: "Una frase bien escrita, sin prisa y sin errores, vale más que mil líneas llenas de apuro y de borrones.", en: "A well-written sentence, without haste and without errors, is worth more than a thousand lines full of rush and smudges." },
    { es: "En lo alto de la torre, el viejo astrónomo apuntó su telescopio hacia una estrella que nadie había nombrado.", en: "At the top of the tower, the old astronomer pointed his telescope at a star that nobody had named." },
    { es: "Si logras escribir esta frase completa, con comas, tildes y puntos, ya eres oficialmente un maestro del teclado.", en: "If you manage to type this whole sentence, with commas, accents and periods, you are officially a keyboard master." },
    { es: "Dicen que el éxito es la suma de pequeños esfuerzos repetidos día tras día, aunque nadie los vea ni los aplauda.", en: "They say success is the sum of small efforts repeated day after day, even when nobody sees or applauds them." },
    { es: "Al abrir el viejo baúl del desván, encontró mapas amarillentos, una brújula rota y una carta que cambiaría su destino.", en: "Opening the old attic trunk, she found yellowed maps, a broken compass and a letter that would change her destiny." },
    { es: "La biblioteca flotante, construida sobre mil globos, viajaba entre las nubes llevando historias a los pueblos más remotos.", en: "The floating library, built on a thousand balloons, traveled among the clouds carrying stories to the most remote villages." },
    { es: "No importa cuántas veces te equivoques al escribir; lo que cuenta es que vuelvas a empezar con más atención que antes.", en: "It does not matter how many times you slip while typing; what counts is that you start again with more care than before." },
    { es: "Mientras la lluvia golpeaba las ventanas, el programador escribió la última línea de código y sonrió: por fin compilaba.", en: "While the rain hit the windows, the programmer typed the last line of code and smiled: at last it compiled." },
    { es: "El maestro de ajedrez movió su alfil con calma, sabiendo que la victoria se decide muchas jugadas antes del jaque final.", en: "The chess master moved his bishop calmly, knowing that victory is decided many moves before the final check." },
    { es: "Entre los árboles del bosque encantado, las luciérnagas dibujaban constelaciones que desaparecían al amanecer, sin dejar rastro.", en: "Among the trees of the enchanted forest, fireflies drew constellations that vanished at dawn, leaving no trace." },
    { es: "Tu velocidad crecerá sola cuando dejes de pensar en cada letra y empieces a pensar en las palabras, las frases y las ideas.", en: "Your speed will grow on its own when you stop thinking about each letter and start thinking about words, sentences and ideas." },
    { es: "El tren nocturno atravesó el desierto, la montaña y el mar, y al llegar a la última estación todos aplaudieron al maquinista.", en: "The night train crossed the desert, the mountain and the sea, and when it reached the last station everyone applauded the engineer." },
    { es: "Quien aprende a escribir sin mirar el teclado gana tiempo, atención y tranquilidad, tres cosas que valen más que cualquier atajo.", en: "Whoever learns to type without looking at the keyboard gains time, focus and peace of mind, three things worth more than any shortcut." },
  ],
};

// Práctica libre: ejercicios de teclas, siempre abiertos y fuera de la progresión.
const DRILLS: { title: Text; text: Text }[] = [
  { title: { es: "Fila central", en: "Home row" }, text: { es: "asdf jklñ fdsa ñlkj dad sal fas lado", en: "asdf jkl; fdsa ;lkj dad sad fall lads" } },
  { title: { es: "Fila superior", en: "Top row" }, text: { es: "qwer tyui op wert quito pero tipo", en: "qwer tyui op wert quit pure type" } },
  { title: { es: "Fila inferior", en: "Bottom row" }, text: { es: "zxcv bnm, zona vino bomba mixto cabe", en: "zxcv bnm, zone vine bomb next calm" } },
  { title: { es: "Números", en: "Numbers" }, text: { es: "1234 5678 90 2026 365 12:30 3,14 100", en: "1234 5678 90 2026 365 12:30 3.14 100" } },
  { title: { es: "Símbolos", en: "Symbols" }, text: { es: "@ # $ % & * ( ) - _ = + ! ? ;", en: "@ # $ % & * ( ) - _ = + ! ? ;" } },
  { title: { es: "Acentos y ñ", en: "Punctuation" }, text: { es: "á é í ó ú ü ñ ¿Qué? ¡Hola! Año, niño, canción.", en: "it's don't we'll \"yes\" (maybe) well-known, ok." } },
  { title: { es: "Letras dobles", en: "Double letters" }, text: { es: "aa bb cc dd ee ff gg hh ll mm nn oo pp rr ss tt", en: "aa bb cc dd ee ff gg hh ll mm nn oo pp rr ss tt" } },
  { title: { es: "Mayúsculas", en: "Capital letters" }, text: { es: "Ana Bruno Carla Diego Elena Felipe Gala Hugo Irene", en: "Anna Bruno Carla David Elena Felix Grace Henry Irene" } },
  { title: { es: "Ritmo alterno", en: "Alternating rhythm" }, text: { es: "ajaj slsl dkdk fjfj ghgh dkdk slsl ajaj ñkñk", en: "ajaj slsl dkdk fjfj ghgh dkdk slsl ajaj ;k;k" } },
  { title: { es: "Palabras con tilde", en: "Accented words" }, text: { es: "canción melodía país camión también árbol lápiz", en: "café résumé naïve fiancé jalapeño piñata señor" } },
];

export interface Level { id: number; diff: Diff; n: number; text: Record<Lang, string>; title?: Record<Lang, string>; free: boolean }

/** Progresión (fácil → medio → difícil): el orden es el orden de desbloqueo. Después, la práctica libre. */
export const LEVELS: Level[] = [
  ...(["easy", "medium", "hard"] as const).flatMap((diff, d) =>
    T[diff].map((text, i): Level => ({ id: i < 10 ? d * 10 + i + 1 : 1000 * (d + 1) + (i - 9), diff, n: i + 1, text, free: false }))),
  ...DRILLS.map((x, i): Level => ({ id: 101 + i, diff: "practice", n: i + 1, text: x.text, title: x.title, free: true })),
];

/** Nivel personalizado que guarda el administrador (api/levels): cambia, oculta o añade sobre los de fábrica. */
export interface CustomLevel { id: number; diff: Diff; es: string; en: string; title?: { es: string; en: string }; hidden?: boolean }

const FACTORY = LEVELS.map((l) => ({ ...l }));

/** Reconstruye LEVELS (la misma lista, sin cambiar de referencia) a partir de los niveles de fábrica y los personalizados. */
export function applyCustom(custom: CustomLevel[]) {
  const byId = new Map(custom.map((c) => [c.id, c]));
  const out: Level[] = [];
  for (const base of FACTORY) {
    const c = byId.get(base.id);
    if (c?.hidden) continue;
    out.push(c ? { ...base, text: { es: c.es || base.text.es, en: c.en || base.text.en }, title: c.title ?? base.title } : { ...base });
  }
  for (const c of custom) {
    if (c.hidden || FACTORY.some((f) => f.id === c.id)) continue;
    const lv: Level = { id: c.id, diff: c.diff, n: 0, text: { es: c.es, en: c.en }, title: c.title, free: c.diff === "practice" };
    let at = -1; // después del último nivel de su dificultad
    out.forEach((l, i) => { if (l.diff === c.diff) at = i; });
    out.splice(at < 0 ? out.length : at + 1, 0, lv);
  }
  const count: Record<string, number> = {};
  for (const l of out) l.n = count[l.diff] = (count[l.diff] ?? 0) + 1;
  LEVELS.splice(0, LEVELS.length, ...out);
}
/** Los niveles tal como vienen de fábrica (para el editor de administrador). */
export const factoryLevels = () => FACTORY.map((l) => ({ ...l }));
