import type { SeasonId } from "./seasons";
import type { Diff, Lang } from "./content";
import type { IconName } from "./icons";

export type Slot = "head" | "face" | "body" | "skin" | "trail";
export type Rarity = "common" | "rare" | "epic" | "legendary";
export interface Item {
  id: string; slot: Slot; price: number; icon: IconName; name: Record<Lang, string>; blurb: Record<Lang, string>;
  /** Solo "skin": cuántos grados se gira el color verde original. */
  hue?: number;
  /** Solo "skin": acabado especial. "metal" = cromado; "cycle" = el color cambia sin parar. */
  finish?: "metal" | "cycle" | "dark" | "dev" | "pearl";
  /** Solo "trail": color de las chispas y de las líneas de velocidad ("rainbow" = cambia). */
  trail?: number | "rainbow";
  /** Solo "trail": forma de cada partícula. */
  shape?: "dot" | "heart" | "star" | "flame" | "flake" | "note" | "bolt" | "bubble";
  /** Solo para la cuenta de desarrollador: no se vende, se ve y se pone gratis desde el modo admin. */
  admin?: true;
  /** De temporada: solo se compra mientras dura (src/seasons.ts); quien ya lo tiene se lo queda. */
  season?: SeasonId;
  /** Premio de un trofeo: no se vende. */
  reward?: true;
}

export const SLOTS: Slot[] = ["head", "face", "body", "skin", "trail"];

/** Accesorios, colores y estelas. Para añadir uno: una entrada aquí, su icono (scripts/slice-icons.py) y, si es un accesorio, su modelo en src/hero.ts. */
export const ITEMS: Item[] = [
  { id: "party", slot: "head", price: 40, icon: "party", name: { es: "Gorro de fiesta", en: "Party hat" }, blurb: { es: "Cada palabra es una celebración.", en: "Every word is a celebration." } },
  { id: "catears", slot: "head", price: 90, icon: "catears", name: { es: "Orejas de gato", en: "Cat ears" }, blurb: { es: "Se mueven cuando aciertas.", en: "They twitch when you score." } },
  { id: "headphones", slot: "head", price: 140, icon: "headphones", name: { es: "Audífonos", en: "Headphones" }, blurb: { es: "Brillan al ritmo de la música.", en: "They glow to the beat." } },
  { id: "tophat", slot: "head", price: 160, icon: "tophat", name: { es: "Sombrero de copa", en: "Top hat" }, blurb: { es: "Elegancia a 100 palabras por minuto.", en: "Elegance at 100 words per minute." } },
  { id: "wizard", slot: "head", price: 220, icon: "wizard", name: { es: "Sombrero de mago", en: "Wizard hat" }, blurb: { es: "Con estrellas que centellean.", en: "With twinkling stars." } },
  { id: "halo", slot: "head", price: 340, icon: "halo", name: { es: "Aureola", en: "Halo" }, blurb: { es: "Flota, gira y deja destellos.", en: "Floats, spins and sparkles." } },
  { id: "crown", slot: "head", price: 480, icon: "crown", name: { es: "Corona real", en: "Royal crown" }, blurb: { es: "Con gemas que brillan.", en: "With shining jewels." } },
  { id: "spacehelmet", slot: "head", price: 720, icon: "spacehelmet", name: { es: "Casco espacial", en: "Space helmet" }, blurb: { es: "Cúpula de cristal con estrellas dentro.", en: "A glass dome with stars inside." } },
  { id: "glasses", slot: "face", price: 60, icon: "glasses", name: { es: "Gafas redondas", en: "Round glasses" }, blurb: { es: "Para leer cada letra con estilo.", en: "Read every letter in style." } },
  { id: "mustache", slot: "face", price: 70, icon: "mustache", name: { es: "Bigote", en: "Mustache" }, blurb: { es: "Un clásico que nunca falla.", en: "A classic that never fails." } },
  { id: "monocle", slot: "face", price: 110, icon: "monocle", name: { es: "Monóculo", en: "Monocle" }, blurb: { es: "Con cadena de oro.", en: "With a golden chain." } },
  { id: "shades", slot: "face", price: 150, icon: "shades", name: { es: "Gafas de sol", en: "Sunglasses" }, blurb: { es: "Con reflejos que se mueven.", en: "With moving reflections." } },
  { id: "visor", slot: "face", price: 360, icon: "visor", name: { es: "Visor de neón", en: "Neon visor" }, blurb: { es: "Una luz recorre el visor.", en: "A light sweeps across the visor." } },
  { id: "bow", slot: "body", price: 80, icon: "bow", name: { es: "Moño", en: "Bow tie" }, blurb: { es: "Pequeño y encantador.", en: "Small and charming." } },
  { id: "scarf", slot: "body", price: 120, icon: "scarf", name: { es: "Bufanda", en: "Scarf" }, blurb: { es: "Ondea mientras corres.", en: "Flutters as you run." } },
  { id: "cape", slot: "body", price: 260, icon: "cape", name: { es: "Capa de héroe", en: "Hero cape" }, blurb: { es: "Vuela más cuanto más rápido escribes.", en: "Flies higher the faster you type." } },
  { id: "wings", slot: "body", price: 500, icon: "wings", name: { es: "Alas de ángel", en: "Angel wings" }, blurb: { es: "Aletean con cada palabra.", en: "Flap with every word." } },
  { id: "jetpack", slot: "body", price: 820, icon: "jetpack", name: { es: "Mochila cohete", en: "Jetpack" }, blurb: { es: "Llamas de verdad al acelerar.", en: "Real flames when you speed up." } },
  { id: "skin-ocean", slot: "skin", price: 100, icon: "paint", hue: 60, name: { es: "Azul océano", en: "Ocean blue" }, blurb: { es: "Fresco como el mar.", en: "Cool as the sea." } },
  { id: "skin-sunset", slot: "skin", price: 100, icon: "paint", hue: -110, name: { es: "Naranja atardecer", en: "Sunset orange" }, blurb: { es: "Cálido como el final del día.", en: "Warm as the end of the day." } },
  { id: "skin-violet", slot: "skin", price: 160, icon: "paint", hue: 120, name: { es: "Violeta", en: "Violet" }, blurb: { es: "Misterioso y brillante.", en: "Mysterious and bright." } },
  { id: "skin-rose", slot: "skin", price: 160, icon: "paint", hue: 180, name: { es: "Rosa chicle", en: "Bubblegum pink" }, blurb: { es: "Dulce y divertido.", en: "Sweet and fun." } },
  { id: "skin-gold", slot: "skin", price: 400, icon: "gem", hue: -95, name: { es: "Dorado", en: "Gold" }, blurb: { es: "Para quien llegó a la cima.", en: "For those who reached the top." } },
  { id: "skin-chrome", slot: "skin", price: 560, icon: "gem", hue: 0, finish: "metal", name: { es: "Cromado", en: "Chrome" }, blurb: { es: "Acabado de espejo que refleja el mundo.", en: "A mirror finish that reflects the world." } },
  { id: "skin-rainbow", slot: "skin", price: 950, icon: "rainbow", hue: 0, finish: "cycle", name: { es: "Arcoíris vivo", en: "Living rainbow" }, blurb: { es: "Cambia de color sin parar.", en: "Never stops changing color." } },
  { id: "trail-gold", slot: "trail", price: 140, icon: "sparks", trail: 0xffc107, shape: "star", name: { es: "Chispas doradas", en: "Golden sparks" }, blurb: { es: "Deja un rastro de oro.", en: "Leaves a golden trail." } },
  { id: "trail-hearts", slot: "trail", price: 190, icon: "hearts", trail: 0xff6fb5, shape: "heart", name: { es: "Corazones", en: "Hearts" }, blurb: { es: "Corazones que flotan al correr.", en: "Hearts float as you run." } },
  { id: "trail-stars", slot: "trail", price: 260, icon: "stars", trail: "rainbow", shape: "star", name: { es: "Lluvia de estrellas", en: "Star shower" }, blurb: { es: "Estrellas de todos los colores.", en: "Stars of every color." } },
  { id: "trail-fire", slot: "trail", price: 450, icon: "flames", trail: 0xff7a1a, shape: "flame", name: { es: "Fuego", en: "Fire" }, blurb: { es: "Dejas el suelo en llamas.", en: "You set the ground ablaze." } },
  { id: "trail-rainbow", slot: "trail", price: 720, icon: "rainbow", trail: "rainbow", shape: "dot", name: { es: "Estela arcoíris", en: "Rainbow trail" }, blurb: { es: "Una cinta de colores detrás de ti.", en: "A ribbon of color behind you." } },
  { id: "propeller", slot: "head", price: 110, icon: "propeller", name: { es: "Gorra de hélice", en: "Propeller cap" }, blurb: { es: "La hélice gira más rápido cuanto más corres.", en: "The propeller spins faster the faster you run." } },
  { id: "chef", slot: "head", price: 130, icon: "chef", name: { es: "Gorro de chef", en: "Chef hat" }, blurb: { es: "Cocina frases perfectas.", en: "Cook up perfect phrases." } },
  { id: "headband", slot: "head", price: 220, icon: "headband", name: { es: "Cinta ninja", en: "Ninja headband" }, blurb: { es: "Sigilo, precisión y dedos veloces.", en: "Stealth, precision and fast fingers." } },
  { id: "cowboy", slot: "head", price: 280, icon: "cowboy", name: { es: "Sombrero vaquero", en: "Cowboy hat" }, blurb: { es: "El más rápido del oeste del teclado.", en: "Fastest typist in the keyboard west." } },
  { id: "heartglasses", slot: "face", price: 100, icon: "heartglasses", name: { es: "Gafas de corazón", en: "Heart glasses" }, blurb: { es: "Ves el mundo de color rosa.", en: "See the world in pink." } },
  { id: "tie", slot: "body", price: 90, icon: "tie", name: { es: "Corbata", en: "Necktie" }, blurb: { es: "Listo para la reunión... de teclas.", en: "Ready for the big meeting." } },
  { id: "medal", slot: "body", price: 170, icon: "medal", name: { es: "Medalla de oro", en: "Gold medal" }, blurb: { es: "Para campeones de la velocidad.", en: "For speed champions." } },
  { id: "skin-red", slot: "skin", price: 120, icon: "paint", hue: -150, name: { es: "Rojo fuego", en: "Fire red" }, blurb: { es: "Energía a tope.", en: "Full of energy." } },
  { id: "skin-cyan", slot: "skin", price: 120, icon: "paint", hue: 30, name: { es: "Turquesa", en: "Turquoise" }, blurb: { es: "Un caribe en tu pantalla.", en: "A Caribbean sea on your screen." } },
  { id: "skin-lime", slot: "skin", price: 100, icon: "paint", hue: -55, name: { es: "Lima eléctrica", en: "Electric lime" }, blurb: { es: "Brilla hasta de día.", en: "Glows even in daylight." } },
  { id: "skin-magenta", slot: "skin", price: 160, icon: "paint", hue: 150, name: { es: "Magenta neón", en: "Neon magenta" }, blurb: { es: "Puro estilo arcade.", en: "Pure arcade style." } },
  { id: "skin-obsidian", slot: "skin", price: 480, icon: "gem", hue: 0, finish: "dark", name: { es: "Obsidiana", en: "Obsidian" }, blurb: { es: "Oscuro como la noche, con brillo en los bordes.", en: "Dark as night, with glowing edges." } },
  { id: "skin-dev", slot: "skin", price: 1, icon: "devbadge", hue: 0, finish: "dev", admin: true, name: { es: "Desarrollador", en: "Developer" }, blurb: { es: "Código verde corriendo por dentro. Solo para el equipo.", en: "Green code running inside. Team only." } },
  { id: "devbadge", slot: "body", price: 1, icon: "devbadge", admin: true, name: { es: "Insignia dev", en: "Dev badge" }, blurb: { es: "La terminal del creador.", en: "The creator's terminal." } },
  { id: "trail-neon", slot: "trail", price: 120, icon: "sparks", trail: 0x17ff93, shape: "dot", name: { es: "Neón verde", en: "Green neon" }, blurb: { es: "El brillo de Vectorcito.", en: "Vectorcito's own glow." } },
  { id: "trail-ice", slot: "trail", price: 210, icon: "stars", trail: 0x9fe8ff, shape: "flake", name: { es: "Cristales de hielo", en: "Ice crystals" }, blurb: { es: "Un camino helado y brillante.", en: "A shimmering frozen path." } },
  { id: "beanie", slot: "head", price: 100, icon: "beanie", name: { es: "Gorro de lana", en: "Wool beanie" }, blurb: { es: "Abrigado para las noches de práctica.", en: "Warm for late practice nights." } },
  { id: "pirate", slot: "head", price: 170, icon: "pirate", name: { es: "Sombrero pirata", en: "Pirate hat" }, blurb: { es: "Rumbo al tesoro de las 100 palabras por minuto.", en: "Sailing for the 100 words-per-minute treasure." } },
  { id: "flowers", slot: "head", price: 230, icon: "flowers", name: { es: "Corona de flores", en: "Flower crown" }, blurb: { es: "Primavera en cada palabra.", en: "Spring in every word." } },
  { id: "starshades", slot: "face", price: 130, icon: "starshades", name: { es: "Gafas de estrella", en: "Star shades" }, blurb: { es: "Brillas más que el teclado.", en: "You shine brighter than the keyboard." } },
  { id: "glasses3d", slot: "face", price: 80, icon: "glasses3d", name: { es: "Gafas 3D", en: "3D glasses" }, blurb: { es: "Las letras casi saltan de la pantalla.", en: "The letters almost jump off the screen." } },
  { id: "domino", slot: "face", price: 190, icon: "domino", name: { es: "Antifaz", en: "Domino mask" }, blurb: { es: "Un héroe misterioso del teclado.", en: "A mysterious keyboard hero." } },
  { id: "bellcollar", slot: "body", price: 95, icon: "bellcollar", name: { es: "Collar de cascabel", en: "Bell collar" }, blurb: { es: "Suena a cada salto.", en: "Jingles at every jump." } },
  { id: "backpack", slot: "body", price: 110, icon: "backpack", name: { es: "Mochila escolar", en: "School backpack" }, blurb: { es: "Listo para otro día de clases.", en: "Ready for another school day." } },
  { id: "batwings", slot: "body", price: 420, icon: "batwings", name: { es: "Alas de murciélago", en: "Bat wings" }, blurb: { es: "Para las noches más rápidas.", en: "For the fastest nights." } },
  { id: "skin-mint", slot: "skin", price: 100, icon: "paint", hue: -25, name: { es: "Menta", en: "Mint" }, blurb: { es: "Fresco y suave.", en: "Fresh and soft." } },
  { id: "skin-indigo", slot: "skin", price: 160, icon: "paint", hue: 95, name: { es: "Índigo", en: "Indigo" }, blurb: { es: "Profundo como el cielo nocturno.", en: "Deep as the night sky." } },
  { id: "skin-pearl", slot: "skin", price: 520, icon: "gem", hue: 0, finish: "pearl", name: { es: "Perla", en: "Pearl" }, blurb: { es: "Blanco nacarado con reflejos de colores.", en: "Pearly white with shifting colors." } },
  { id: "trail-bubbles", slot: "trail", price: 160, icon: "bubbles", trail: 0x9fe8ff, shape: "bubble", name: { es: "Burbujas", en: "Bubbles" }, blurb: { es: "Burbujas que suben y se pierden.", en: "Bubbles that rise and drift away." } },
  { id: "trail-notes", slot: "trail", price: 230, icon: "notes", trail: "rainbow", shape: "note", name: { es: "Notas musicales", en: "Music notes" }, blurb: { es: "Cada paso suena a canción.", en: "Every step sounds like a song." } },
  { id: "trail-bolts", slot: "trail", price: 380, icon: "bolts", trail: 0xffe14d, shape: "bolt", name: { es: "Rayos", en: "Lightning" }, blurb: { es: "Corres tan rápido que saltan chispas.", en: "You run so fast sparks fly." } },
  // Temporada de Navidad (1 dic – 6 ene)
  { id: "antlers", slot: "head", price: 150, icon: "antlers", season: "navidad", name: { es: "Cuernos de reno", en: "Reindeer antlers" }, blurb: { es: "Para tirar del trineo a toda velocidad.", en: "Built for pulling the sleigh at full speed." } },
  { id: "elfhat", slot: "head", price: 170, icon: "elfhat", season: "navidad", name: { es: "Gorro de duende", en: "Elf hat" }, blurb: { es: "Con cascabeles que suenan a cada palabra.", en: "Bells that jingle with every word." } },
  { id: "santahat", slot: "head", price: 200, icon: "santahat", season: "navidad", name: { es: "Gorro navideño", en: "Holiday hat" }, blurb: { es: "Rojo, blandito y con pompón.", en: "Red, fluffy and with a pompom." } },
  { id: "xmaslights", slot: "body", price: 240, icon: "xmaslights", season: "navidad", name: { es: "Luces navideñas", en: "Holiday lights" }, blurb: { es: "Focos de colores que parpadean al correr.", en: "Colored bulbs that blink as you run." } },
  { id: "startopper", slot: "head", price: 320, icon: "startopper", season: "navidad", name: { es: "Estrella del árbol", en: "Tree-top star" }, blurb: { es: "La punta del árbol, ahora en tu cabeza.", en: "The top of the tree, now on your head." } },
  { id: "trail-snow", slot: "trail", price: 400, icon: "snow", trail: 0xffffff, shape: "flake", reward: true, season: "navidad", name: { es: "Nevada", en: "Snowfall" }, blurb: { es: "Premio del trofeo de Navidad.", en: "Christmas trophy reward." } },
];

export const SLOT_NAMES: Record<Slot, Record<Lang, string>> = {
  head: { es: "Cabeza", en: "Head" },
  face: { es: "Cara", en: "Face" },
  body: { es: "Cuerpo", en: "Body" },
  skin: { es: "Color", en: "Color" },
  trail: { es: "Estela", en: "Trail" },
};
export const SLOT_ICONS: Record<Slot, IconName> = { head: "tophat", face: "shades", body: "cape", skin: "paint", trail: "sparks" };

export const RARITY_NAMES: Record<Rarity, Record<Lang, string>> = {
  common: { es: "Común", en: "Common" },
  rare: { es: "Raro", en: "Rare" },
  epic: { es: "Épico", en: "Epic" },
  legendary: { es: "Legendario", en: "Legendary" },
};
export const rarityOfItem = (i: Item): Rarity => (i.admin ? "legendary" : rarityOf(i.price));
/** Rareza según el precio: se ve en el borde de cada tarjeta y en los efectos de la compra. */
export const rarityOf = (price: number): Rarity => (price >= 700 ? "legendary" : price >= 300 ? "epic" : price >= 120 ? "rare" : "common");

/** Combo: cada 3 palabras seguidas sin errores sube un nivel (x1 → x5). */
export const comboTier = (words: number) => Math.min(5, 1 + Math.floor(words / 3));
// ---- Economía (v1.0.0). Objetivo: la tienda entera (~14.400) no se compra solo pasando niveles; hace falta
// terminar casi todo, el reto diario y los trofeos durante semanas. Repetir un nivel ya superado da poco (sin farmeo),
// y lo que más paga es lo nuevo: estrellas por primera vez, sobre todo en los mapas difíciles.
/** Cuánto paga cada mapa por sus estrellas nuevas. */
export const MAP_PAY: Record<Diff, number> = { veryEasy: 0.6, easy: 0.8, medium: 1, hard: 1.25, extreme: 1.6, practice: 0.5 };
/** Tope de monedas por combo en una partida. */
export const COMBO_CAP = 10;
/** Monedas que da una palabra limpia: 1 desde el combo x3 (antes de eso, nada). */
export const comboCoins = (wordsInRow: number) => (comboTier(wordsInRow) >= 3 ? 1 : 0);
/** Premio por estrellas nuevas (cada estrella solo se cobra una vez por nivel). */
/** Primera vez que se supera un nivel en supervivencia. */
export const survivalBonus = (diff?: Diff) => Math.round(15 * (diff ? MAP_PAY[diff] : 1));
export const firstBonus = (newStars: number, diff?: Diff) => Math.round(newStars * 10 * (diff ? MAP_PAY[diff] : 1));

/** Monedas por partida: terminar, estrellas, velocidad, récord, estrellas nuevas y un extra por el modo. El combo se suma aparte. */
export function coinsFor(o: { kind: "level" | "daily" | "time"; stars: number; wpm: number; score: number; isBest: boolean; newStars?: number; diff?: Diff }) {
  return 2 + o.stars + Math.round(o.wpm / 20) + (o.kind === "daily" ? 20 : 0) + (o.kind === "time" ? Math.floor(o.score / 250) : 0) + (o.isBest ? 3 : 0) + firstBonus(o.newStars ?? 0, o.diff);
}

/** Regalo del día: sube con la racha del reto diario (hasta 10 días). */
export const giftFor = (streak: number) => 15 + Math.min(streak, 10) * 3;
