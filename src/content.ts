export type Lang = "es" | "en";
export type Diff = "veryEasy" | "easy" | "medium" | "hard" | "extreme" | "practice";
export const DIFFS: Diff[] = ["veryEasy", "easy", "medium", "hard", "extreme", "practice"];

type Text = { es: string; en: string };
// Importante: añade frases siempre AL FINAL de cada lista. El número de cada nivel
// (y el avance guardado de los jugadores) depende del orden. Los 10 primeros de cada mundo son los ids 1-30;
// del 11.º en adelante: 1001… (fácil), 2001… (medio), 3001… (difícil); muy fácil 4001… y extremo 5001….
const T: Record<Exclude<Diff, "practice">, Text[]> = {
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
  // Mapas de la v1.0.0: ids 4001… (muy fácil) y 5001… (extremo)
  veryEasy: [
    { es: "la casa", en: "the house" },
    { es: "sal y pan", en: "salt and bread" },
    { es: "una sola fila", en: "a single row" },
    { es: "hola mamá", en: "hello mom" },
    { es: "el gato", en: "the cat" },
    { es: "mi perro salta", en: "my dog jumps" },
    { es: "dos tazas de té", en: "two cups of tea" },
    { es: "la sala es alta", en: "the hall is tall" },
    { es: "ella lee un libro", en: "she reads a book" },
    { es: "el pez nada", en: "the fish swims" },
    { es: "veo la luna", en: "I see the moon" },
    { es: "una flor roja", en: "a red flower" },
    { es: "el sol sale", en: "the sun comes up" },
    { es: "me gusta el mar", en: "I like the sea" },
    { es: "tengo un lápiz", en: "I have a pencil" },
    { es: "la nube es gris", en: "the cloud is gray" },
    { es: "un día de lluvia", en: "a rainy day" },
    { es: "mi tío toca la flauta", en: "my uncle plays the flute" },
    { es: "el tren va rápido", en: "the train goes fast" },
    { es: "come una manzana", en: "eat an apple" },
    { es: "abre la ventana", en: "open the window" },
    { es: "el café está caliente", en: "the coffee is hot" },
    { es: "los niños juegan", en: "the kids are playing" },
    { es: "hoy hace frío", en: "it is cold today" },
    { es: "la puerta es azul", en: "the door is blue" },
    { es: "vamos al parque", en: "let us go to the park" },
    { es: "Ana canta bonito", en: "Anna sings nicely" },
    { es: "el pato nada en el lago", en: "the duck swims in the lake" },
    { es: "un robot verde corre", en: "a green robot runs" },
    { es: "ya sé escribir sin mirar", en: "I can type without looking" },
  ],
  extreme: [
    { es: "El 14 de febrero de 2026, a las 09:45, Lucía envió 37 correos, respondió 12 llamadas y aún tuvo tiempo para un café.", en: "On February 14, 2026, at 09:45, Lucy sent 37 emails, answered 12 calls and still had time for a coffee." },
    { es: "¿Sabías que el Everest mide 8.849 metros? Subirlo exige meses de entrenamiento, paciencia y un equipo de confianza.", en: "Did you know Everest is 8,849 meters tall? Climbing it takes months of training, patience and a team you trust." },
    { es: "Contraseña segura: mezcla MAYÚSCULAS, minúsculas, números (0-9) y símbolos como #, $ o &; nunca uses \"123456\".", en: "Strong password: mix UPPERCASE, lowercase, numbers (0-9) and symbols like #, $ or &; never use \"123456\"." },
    { es: "La receta pide 250 g de harina, 3 huevos, 1/2 taza de leche y una pizca de sal; hornea a 180 grados durante 35 minutos.", en: "The recipe calls for 250 g of flour, 3 eggs, 1/2 cup of milk and a pinch of salt; bake at 180 degrees for 35 minutes." },
    { es: "Entre 1969 y 1972, doce astronautas caminaron sobre la Luna; ninguno ha vuelto desde entonces, pero eso pronto cambiará.", en: "Between 1969 and 1972, twelve astronauts walked on the Moon; none has returned since then, but that will soon change." },
    { es: "El examen final será el jueves 18/12 en el aula B-204: lleva tu carné, dos lápices y la calculadora (sin la tapa).", en: "The final exam is on Thursday 12/18 in room B-204: bring your ID, two pencils and your calculator (without the cover)." },
    { es: "Si x + 7 = 19, entonces x = 12; y si 3x - 6 = 30, también x = 12. ¡Las matemáticas tienen su propia lógica!", en: "If x + 7 = 19, then x = 12; and if 3x - 6 = 30, x is also 12. Mathematics has its own logic!" },
    { es: "Querida Sofía: gracias por el regalo. El libro \"Cien años de soledad\" llegó intacto, justo el día de mi cumpleaños número 21.", en: "Dear Sophie: thanks for the gift. The book \"One Hundred Years of Solitude\" arrived intact, right on my 21st birthday." },
    { es: "El vuelo IB-6845 sale a las 23:10 desde la puerta 7A; los pasajeros con niños o mascotas pueden embarcar primero.", en: "Flight IB-6845 leaves at 23:10 from gate 7A; passengers with children or pets may board first." },
    { es: "Según la encuesta, el 68 % de los estudiantes duerme menos de 7 horas y el 41 % estudia de noche con música.", en: "According to the survey, 68% of students sleep less than 7 hours and 41% study at night with music on." },
    { es: "Programar es como escribir una carta muy exacta: un solo punto y coma (;) mal puesto y la máquina no entiende nada.", en: "Programming is like writing a very precise letter: a single misplaced semicolon (;) and the machine understands nothing." },
    { es: "El pingüino emperador soporta -40 grados y vientos de 144 km/h; mientras tanto, el macho cuida el huevo durante 64 días.", en: "The emperor penguin endures -40 degrees and winds of 144 km/h; meanwhile, the male guards the egg for 64 days." },
    { es: "Mañana, a las 7:30 en punto, el equipo \"Los Halcones\" jugará la semifinal contra \"Rayo Azul\" en el estadio municipal.", en: "Tomorrow, at 7:30 sharp, the team \"The Hawks\" will play the semifinal against \"Blue Lightning\" at the city stadium." },
    { es: "Ojo con las tildes: \"él\" no es \"el\", \"tú\" no es \"tu\" y \"sí\" no es \"si\"; una pequeña marca cambia todo el significado.", en: "Watch your apostrophes: \"it's\" is not \"its\", \"you're\" is not \"your\" and \"they're\" is not \"their\"; tiny marks change everything." },
    { es: "La biblioteca abre de lunes a sábado (8:00-21:00) y presta hasta 5 libros por persona durante 15 días renovables.", en: "The library opens Monday to Saturday (8:00-21:00) and lends up to 5 books per person for 15 renewable days." },
    { es: "Un año luz equivale a unos 9,46 billones de kilómetros; la estrella más cercana, Próxima Centauri, está a 4,24 años luz.", en: "A light-year is about 9.46 trillion kilometers; the nearest star, Proxima Centauri, is 4.24 light-years away." },
    { es: "Para el viaje necesitas: pasaporte, 2 fotos de 3x4 cm, el seguro médico y 150 USD en efectivo; ¡no olvides el cargador!", en: "For the trip you need: passport, 2 photos of 3x4 cm, health insurance and 150 USD in cash; don't forget the charger!" },
    { es: "El récord mundial de mecanografía supera las 200 palabras por minuto; con práctica diaria, tú también puedes volar.", en: "The world typing record is over 200 words per minute; with daily practice, you can fly too." },
    { es: "\"No es más rico el que más tiene, sino el que menos necesita\", decía mi abuela mientras tejía su bufanda número 100.", en: "\"The richest person is not the one who has the most, but the one who needs the least,\" my grandma said while knitting her 100th scarf." },
    { es: "En el laboratorio, la muestra A-17 reaccionó a los 3,5 segundos; la B-22, en cambio, tardó casi un minuto entero.", en: "In the lab, sample A-17 reacted after 3.5 seconds; sample B-22, however, took almost a whole minute." },
    { es: "Escríbeme a contacto@vectorcitos.run o llámame al +51 987 654 321 antes del viernes, ¿vale? Te espero.", en: "Write to me at contact@vectorcitos.run or call me at +51 987 654 321 before Friday, okay? I'll be waiting." },
    { es: "El río Amazonas recorre unos 7.000 km, atraviesa 3 países y lleva más agua que los siguientes 7 ríos juntos.", en: "The Amazon River runs about 7,000 km, crosses 3 countries and carries more water than the next 7 rivers combined." },
    { es: "Paso 1: guarda el archivo. Paso 2: comprímelo en .zip. Paso 3: súbelo antes de las 23:59 del domingo 21.", en: "Step 1: save the file. Step 2: compress it into a .zip. Step 3: upload it before 23:59 on Sunday the 21st." },
    { es: "Mi hermano Joaquín, que vive en Cusco a 3.399 m de altura, dice que allí el pan tarda más en hornearse. ¿Será cierto?", en: "My brother Joaquin, who lives in Cusco at 3,399 m above sea level, says bread takes longer to bake there. Could it be true?" },
    { es: "El zorro ágil y veloz saltó sobre el perro perezoso; ¡qué frase tan útil para probar cada letra del teclado!", en: "The quick brown fox jumps over the lazy dog; what a useful sentence for testing every letter on the keyboard!" },
    { es: "La entrada cuesta 25 soles (estudiantes: 12,50), incluye guía y audio en 4 idiomas; abre de martes a domingo.", en: "The ticket costs 25 soles (students: 12.50), includes a guide and audio in 4 languages; open Tuesday to Sunday." },
    { es: "¡Atención, tripulación! Nos acercamos a la órbita de Marte a 24.000 km/h; ajusten los cinturones y revisen el oxígeno.", en: "Attention, crew! We are approaching Mars orbit at 24,000 km/h; fasten your belts and check your oxygen." },
    { es: "El partido terminó 3-2 tras 120 minutos y penales; el portero, de solo 19 años, atajó dos tiros decisivos.", en: "The match ended 3-2 after 120 minutes and penalties; the goalkeeper, only 19 years old, saved two decisive shots." },
    { es: "Recuerda: Ctrl + C copia, Ctrl + V pega y Ctrl + Z deshace; con esos tres atajos ahorrarás horas cada semana.", en: "Remember: Ctrl + C copies, Ctrl + V pastes and Ctrl + Z undoes; with those three shortcuts you'll save hours every week." },
    { es: "Escribir rápido y sin errores no es magia: es postura, ritmo, paciencia y 10 dedos trabajando juntos, día tras día.", en: "Typing fast and without errors isn't magic: it's posture, rhythm, patience and 10 fingers working together, day after day." },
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

/** Id de cada nivel (no cambia nunca: de él dependen el avance y las marcas). Fácil, medio y difícil: los 10 primeros 1-30 y luego 1001…/2001…/3001…; muy fácil 4001…; extremo 5001…. */
const levelId = (diff: Exclude<Diff, "practice">, i: number) => {
  const d = ["easy", "medium", "hard"].indexOf(diff);
  if (d < 0) return (diff === "veryEasy" ? 4000 : 5000) + i + 1;
  return i < 10 ? d * 10 + i + 1 : 1000 * (d + 1) + (i - 9);
};

/** Mapas en orden de dificultad (muy fácil → extremo). Después, la práctica libre. */
export const LEVELS: Level[] = [
  ...(["veryEasy", "easy", "medium", "hard", "extreme"] as const).flatMap((diff) =>
    T[diff].map((text, i): Level => ({ id: levelId(diff, i), diff, n: i + 1, text, free: false }))),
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
