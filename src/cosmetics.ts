import type { SeasonId } from "./seasons";
import type { Diff, Lang } from "./content";
import type { IconName } from "./icons";
import type { AuraStyle } from "./aura";

export type Slot = "head" | "face" | "body" | "skin" | "trail" | "title" | "aura";
export type Rarity = "common" | "rare" | "epic" | "legendary";
export interface Item {
  id: string; slot: Slot; price: number; icon: IconName; name: Record<Lang, string>; blurb: Record<Lang, string>;
  /** Solo "skin": cuántos grados se gira el color verde original. */
  hue?: number;
  /** Solo "skin": saturación (1 = normal, <1 pastel/apagado) y brillo (1 = normal, <1 oscuro, >1 claro) del color. */
  sat?: number; bright?: number;
  /** Solo "skin": acabado especial. "metal" = cromado; "cycle" = el color cambia sin parar. */
  finish?: "metal" | "cycle" | "dark" | "dev" | "pearl";
  /** Solo "trail": color de las chispas y de las líneas de velocidad ("rainbow" = cambia). */
  trail?: number | "rainbow";
  /** Solo "trail": forma de cada partícula. */
  shape?: "dot" | "heart" | "star" | "flame" | "flake" | "note" | "bolt" | "bubble" | "petal" | "leaf" | "gem" | "pixel" | "candy" | "coin" | "paper" | "sparkle";
  /** Solo "aura": colores, partículas y movimiento del resplandor (src/aura.ts). */
  aura?: AuraStyle;
  /** Solo "title": dos colores del degradado del texto. */
  tint?: [string, string];
  /** Solo para la cuenta de desarrollador: no se vende, se ve y se pone gratis desde el modo admin. */
  admin?: true;
  /** De temporada: solo se compra mientras dura (src/seasons.ts); quien ya lo tiene se lo queda. */
  season?: SeasonId;
  /** Regalo exclusivo (código de tarjeta): no se vende ni se ve en la tienda hasta tenerlo. */
  gift?: true;
  /** Premio de un trofeo: no se vende. */
  reward?: true;
}

export const SLOTS: Slot[] = ["head", "face", "body", "skin", "trail", "title", "aura"];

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
  // ---- v1.0.7: 60 cosméticos nuevos (12 por tipo). Iconos de accesorios y estelas: scripts/render-icons.cjs y render-trail-icons.cjs
  { id: "hardhat", slot: "head", price: 130, icon: "hardhat", name: { es: "Casco de obra", en: "Hard hat" }, blurb: { es: "Seguridad primero, velocidad después.", en: "Safety first, speed second." } },
  { id: "basecap", slot: "head", price: 90, icon: "basecap", name: { es: "Gorra de béisbol", en: "Baseball cap" }, blurb: { es: "Para batear cada palabra.", en: "Hit every word out of the park." } },
  { id: "beret", slot: "head", price: 110, icon: "beret", name: { es: "Boina", en: "Beret" }, blurb: { es: "Con aire de artista.", en: "With an artist's air." } },
  { id: "strawhat", slot: "head", price: 120, icon: "strawhat", name: { es: "Sombrero de paja", en: "Straw hat" }, blurb: { es: "Verano en cada partida.", en: "Summer in every run." } },
  { id: "viking", slot: "head", price: 240, icon: "viking", name: { es: "Casco vikingo", en: "Viking helmet" }, blurb: { es: "Con cuernos y a toda velocidad.", en: "Horns and full speed." } },
  { id: "laurel", slot: "head", price: 260, icon: "laurel", name: { es: "Corona de laurel", en: "Laurel wreath" }, blurb: { es: "Para los campeones.", en: "For champions." } },
  { id: "bearears", slot: "head", price: 150, icon: "bearears", name: { es: "Orejas de oso", en: "Bear ears" }, blurb: { es: "Suaves y con mucha personalidad.", en: "Soft and full of character." } },
  { id: "devilhorns", slot: "head", price: 170, icon: "devilhorns", name: { es: "Cuernos de diablillo", en: "Little devil horns" }, blurb: { es: "Travieso en cada tecla.", en: "Mischievous on every key." } },
  { id: "tiara", slot: "head", price: 360, icon: "tiara", name: { es: "Tiara de princesa", en: "Princess tiara" }, blurb: { es: "Con gemas y perlas.", en: "With gems and pearls." } },
  { id: "alienantenna", slot: "head", price: 140, icon: "alienantenna", name: { es: "Antenas alienígenas", en: "Alien antennae" }, blurb: { es: "Se mueven con tu ritmo.", en: "They sway with your rhythm." } },
  { id: "gradcap", slot: "head", price: 200, icon: "gradcap", name: { es: "Gorro de graduación", en: "Graduation cap" }, blurb: { es: "Con borla que se balancea.", en: "With a swinging tassel." } },
  { id: "pilotcap", slot: "head", price: 280, icon: "pilotcap", name: { es: "Gorro de piloto", en: "Pilot cap" }, blurb: { es: "Gafas incluidas, vuelo directo.", en: "Goggles included, direct flight." } },
  { id: "aviators", slot: "face", price: 140, icon: "aviators", name: { es: "Gafas de aviador", en: "Aviators" }, blurb: { es: "Doradas y con reflejos.", en: "Golden, with glints." } },
  { id: "goggles", slot: "face", price: 170, icon: "goggles", name: { es: "Gafas de buceo", en: "Diving goggles" }, blurb: { es: "Para bucear entre letras.", en: "Dive among the letters." } },
  { id: "beard", slot: "face", price: 90, icon: "beard", name: { es: "Barba", en: "Beard" }, blurb: { es: "Espesa y bien cuidada.", en: "Thick and well kept." } },
  { id: "eyebrows", slot: "face", price: 60, icon: "eyebrows", name: { es: "Cejas expresivas", en: "Expressive eyebrows" }, blurb: { es: "Se levantan de vez en cuando.", en: "They rise from time to time." } },
  { id: "eyepatch", slot: "face", price: 80, icon: "eyepatch", name: { es: "Parche de pirata", en: "Pirate eyepatch" }, blurb: { es: "Un solo ojo en la meta.", en: "One eye on the prize." } },
  { id: "ninjamask", slot: "face", price: 120, icon: "ninjamask", name: { es: "Máscara ninja", en: "Ninja mask" }, blurb: { es: "Sigilo total.", en: "Total stealth." } },
  { id: "halfmoon", slot: "face", price: 90, icon: "halfmoon", name: { es: "Lentes de media luna", en: "Half-moon glasses" }, blurb: { es: "Para leer entre líneas.", en: "For reading between the lines." } },
  { id: "blush", slot: "face", price: 50, icon: "blush", name: { es: "Mejillas rosadas", en: "Rosy cheeks" }, blurb: { es: "Un toque de ternura.", en: "A touch of cuteness." } },
  { id: "bandage", slot: "face", price: 40, icon: "bandage", name: { es: "Curita", en: "Bandage" }, blurb: { es: "Por los errores de tipeo.", en: "For the typos." } },
  { id: "clownnose", slot: "face", price: 70, icon: "clownnose", name: { es: "Nariz de payaso", en: "Clown nose" }, blurb: { es: "Para sonreír mientras corres.", en: "Smile while you run." } },
  { id: "freckles", slot: "face", price: 50, icon: "freckles", name: { es: "Pecas", en: "Freckles" }, blurb: { es: "Un toque de sol.", en: "A touch of sun." } },
  { id: "vrheadset", slot: "face", price: 380, icon: "vrheadset", name: { es: "Visor de realidad virtual", en: "VR headset" }, blurb: { es: "El futuro del teclado.", en: "The future of the keyboard." } },
  { id: "labcoat", slot: "body", price: 180, icon: "labcoat", name: { es: "Bata de laboratorio", en: "Lab coat" }, blurb: { es: "Experimentos con las palabras.", en: "Experiments with words." } },
  { id: "vest", slot: "body", price: 140, icon: "vest", name: { es: "Chaleco", en: "Vest" }, blurb: { es: "Elegante y práctico.", en: "Smart and practical." } },
  { id: "lei", slot: "body", price: 120, icon: "lei", name: { es: "Collar de flores", en: "Flower lei" }, blurb: { es: "Aloha en cada palabra.", en: "Aloha in every word." } },
  { id: "champbelt", slot: "body", price: 300, icon: "champbelt", name: { es: "Cinturón de campeón", en: "Champion belt" }, blurb: { es: "Para el rey del teclado.", en: "For the keyboard king." } },
  { id: "armor", slot: "body", price: 450, icon: "armor", name: { es: "Armadura", en: "Armor" }, blurb: { es: "Resiste cualquier error.", en: "Withstands any mistake." } },
  { id: "balloons", slot: "body", price: 240, icon: "balloons", name: { es: "Globos", en: "Balloons" }, blurb: { es: "Flotan detrás de ti.", en: "They float behind you." } },
  { id: "parachute", slot: "body", price: 380, icon: "parachute", name: { es: "Mochila paracaídas", en: "Parachute pack" }, blurb: { es: "Por si la velocidad es mucha.", en: "In case you go too fast." } },
  { id: "guitar", slot: "body", price: 260, icon: "guitar", name: { es: "Guitarra", en: "Guitar" }, blurb: { es: "Rock a 100 palabras por minuto.", en: "Rock at 100 words per minute." } },
  { id: "poncho", slot: "body", price: 200, icon: "poncho", name: { es: "Poncho", en: "Poncho" }, blurb: { es: "Colorido y abrigador.", en: "Colorful and cozy." } },
  { id: "tuxedo", slot: "body", price: 320, icon: "tuxedo", name: { es: "Esmoquin", en: "Tuxedo" }, blurb: { es: "Para las grandes ocasiones.", en: "For the big occasions." } },
  { id: "foxtail", slot: "body", price: 220, icon: "foxtail", name: { es: "Cola de zorro", en: "Fox tail" }, blurb: { es: "Se mueve al ritmo de tu carrera.", en: "It wags as you run." } },
  { id: "neckphones", slot: "body", price: 130, icon: "neckphones", name: { es: "Audífonos al cuello", en: "Neck headphones" }, blurb: { es: "Siempre listos para la música.", en: "Always ready for music." } },
  { id: "skin-coral", slot: "skin", price: 120, icon: "paint", hue: -142, sat: 0.8, bright: 1.2, name: { es: "Coral", en: "Coral" }, blurb: { es: "Cálido y vivo.", en: "Warm and lively." } },
  { id: "skin-peach", slot: "skin", price: 100, icon: "paint", hue: -125, sat: 0.55, bright: 1.35, name: { es: "Durazno", en: "Peach" }, blurb: { es: "Suave y dulce.", en: "Soft and sweet." } },
  { id: "skin-lavender", slot: "skin", price: 100, icon: "paint", hue: 115, sat: 0.45, bright: 1.35, name: { es: "Lavanda", en: "Lavender" }, blurb: { es: "Calma y brillo.", en: "Calm and bright." } },
  { id: "skin-caramel", slot: "skin", price: 120, icon: "paint", hue: -120, sat: 0.85, bright: 0.6, name: { es: "Caramelo", en: "Caramel" }, blurb: { es: "Tostado y rico.", en: "Toasty and rich." } },
  { id: "skin-forest", slot: "skin", price: 100, icon: "paint", hue: 0, sat: 0.85, bright: 0.55, name: { es: "Verde bosque", en: "Forest green" }, blurb: { es: "Oscuro y profundo.", en: "Dark and deep." } },
  { id: "skin-midnight", slot: "skin", price: 140, icon: "paint", hue: 85, sat: 0.85, bright: 0.5, name: { es: "Azul medianoche", en: "Midnight blue" }, blurb: { es: "Como el cielo de noche.", en: "Like the night sky." } },
  { id: "skin-sky", slot: "skin", price: 100, icon: "paint", hue: 50, sat: 0.5, bright: 1.4, name: { es: "Cielo", en: "Sky" }, blurb: { es: "Claro y despejado.", en: "Clear and open." } },
  { id: "skin-wine", slot: "skin", price: 160, icon: "paint", hue: 185, sat: 0.85, bright: 0.55, name: { es: "Vino", en: "Wine" }, blurb: { es: "Elegante y oscuro.", en: "Elegant and dark." } },
  { id: "skin-lemon", slot: "skin", price: 120, icon: "paint", hue: -80, sat: 0.9, bright: 1.35, name: { es: "Limón", en: "Lemon" }, blurb: { es: "Fresco y chispeante.", en: "Fresh and zesty." } },
  { id: "skin-graphite", slot: "skin", price: 140, icon: "paint", hue: 0, sat: 0.08, bright: 0.55, name: { es: "Grafito", en: "Graphite" }, blurb: { es: "Sobrio y moderno.", en: "Sleek and modern." } },
  { id: "skin-snow", slot: "skin", price: 140, icon: "paint", hue: 0, sat: 0.05, bright: 1.7, name: { es: "Nieve", en: "Snow" }, blurb: { es: "Blanco puro.", en: "Pure white." } },
  { id: "skin-teal", slot: "skin", price: 160, icon: "paint", hue: 25, sat: 1.0, bright: 0.65, name: { es: "Verde azulado", en: "Teal" }, blurb: { es: "Profundo y fresco.", en: "Deep and fresh." } },
  { id: "trail-sakura", slot: "trail", price: 150, icon: "trail-sakura", trail: 0xffb7d5, shape: "petal", name: { es: "Pétalos de cerezo", en: "Cherry blossoms" }, blurb: { es: "Primavera a tu paso.", en: "Spring at every step." } },
  { id: "trail-leaves", slot: "trail", price: 170, icon: "trail-leaves", trail: 0xf08a24, shape: "leaf", name: { es: "Hojas de otoño", en: "Autumn leaves" }, blurb: { es: "Rojas, naranjas y doradas.", en: "Red, orange and gold." } },
  { id: "trail-gems", slot: "trail", price: 420, icon: "trail-gems", trail: 0x35e0ff, shape: "gem", name: { es: "Gemas", en: "Gems" }, blurb: { es: "Diamantes que caen brillando.", en: "Diamonds falling and sparkling." } },
  { id: "trail-pixels", slot: "trail", price: 220, icon: "trail-pixels", trail: 0x35ff8a, shape: "pixel", name: { es: "Píxeles", en: "Pixels" }, blurb: { es: "Lluvia de código verde.", en: "A rain of green code." } },
  { id: "trail-smoke", slot: "trail", price: 120, icon: "trail-smoke", trail: 0xb0b4c8, shape: "dot", name: { es: "Humo", en: "Smoke" }, blurb: { es: "Una nube suave detrás de ti.", en: "A soft cloud behind you." } },
  { id: "trail-comet", slot: "trail", price: 330, icon: "trail-comet", trail: 0xffa94d, shape: "dot", name: { es: "Cometa", en: "Comet" }, blurb: { es: "Corres como una estrella fugaz.", en: "You run like a shooting star." } },
  { id: "trail-galaxy", slot: "trail", price: 480, icon: "trail-galaxy", trail: 0x8a6bff, shape: "star", name: { es: "Galaxia", en: "Galaxy" }, blurb: { es: "Un pedazo de cielo nocturno.", en: "A piece of the night sky." } },
  { id: "trail-candy", slot: "trail", price: 190, icon: "trail-candy", trail: 0xff9ac2, shape: "candy", name: { es: "Caramelos", en: "Candy" }, blurb: { es: "Dulces de colores que rebotan.", en: "Bouncing colorful sweets." } },
  { id: "trail-coins", slot: "trail", price: 300, icon: "trail-coins", trail: 0xffc107, shape: "coin", name: { es: "Lluvia de monedas", en: "Coin shower" }, blurb: { es: "Brillan y giran al caer.", en: "They spin and shine as they fall." } },
  { id: "trail-confetti", slot: "trail", price: 180, icon: "trail-confetti", trail: "rainbow", shape: "paper", name: { es: "Confeti", en: "Confetti" }, blurb: { es: "Una fiesta en cada paso.", en: "A party at every step." } },
  { id: "trail-sparkle", slot: "trail", price: 260, icon: "trail-sparkle", trail: 0xfff3b0, shape: "sparkle", name: { es: "Destellos", en: "Sparkles" }, blurb: { es: "Brillos de cuatro puntas.", en: "Four-pointed glints." } },
  { id: "trail-ember", slot: "trail", price: 240, icon: "trail-ember", trail: 0xff7a1a, shape: "dot", name: { es: "Brasas", en: "Embers" }, blurb: { es: "Chispas calientes que suben.", en: "Hot sparks rising." } },
  // ---- Títulos y auras (v1.0.8)
  { id: "title-novato", slot: "title", price: 60, icon: "crown", tint: ["#9fe9c8", "#5fd3a0"], name: { es: "Aprendiz", en: "Apprentice" }, blurb: { es: "Todo gran mecanógrafo empezó aquí.", en: "Every great typist started here." } },
  { id: "title-teclista", slot: "title", price: 70, icon: "crown", tint: ["#8ad8ff", "#56a8ff"], name: { es: "Teclista", en: "Keyboarder" }, blurb: { es: "Tus dedos ya conocen el camino.", en: "Your fingers already know the way." } },
  { id: "title-rapido", slot: "title", price: 80, icon: "crown", tint: ["#ffe08a", "#ffb347"], name: { es: "Veloz", en: "Swift" }, blurb: { es: "Más rápido que el café de la mañana.", en: "Faster than morning coffee." } },
  { id: "title-madrugador", slot: "title", price: 90, icon: "crown", tint: ["#ffd1a0", "#ff9d7a"], name: { es: "Madrugador", en: "Early bird" }, blurb: { es: "Practica antes que el sol.", en: "Practices before sunrise." } },
  { id: "title-estrella", slot: "title", price: 110, icon: "crown", tint: ["#fff3a8", "#ffd24a"], name: { es: "Estudiante estrella", en: "Star student" }, blurb: { es: "Con la mejor nota en mecanografía.", en: "Top marks in typing." } },
  { id: "title-fuego", slot: "title", price: 140, icon: "crown", tint: ["#ffb36b", "#ff5b3d"], name: { es: "Dedos de fuego", en: "Fire fingers" }, blurb: { es: "Las teclas echan humo.", en: "The keys are smoking." } },
  { id: "title-impecable", slot: "title", price: 160, icon: "crown", tint: ["#b8f5d8", "#4de3b0"], name: { es: "Impecable", en: "Flawless" }, blurb: { es: "Cero errores, todo estilo.", en: "Zero mistakes, all style." } },
  { id: "title-ninja", slot: "title", price: 190, icon: "crown", tint: ["#c9b8ff", "#8a7bff"], name: { es: "Ninja del teclado", en: "Keyboard ninja" }, blurb: { es: "Silencioso, rápido y preciso.", en: "Silent, fast and precise." } },
  { id: "title-maestro", slot: "title", price: 230, icon: "crown", tint: ["#ffe9a8", "#f5b942"], name: { es: "Maestro", en: "Master" }, blurb: { es: "Enseña con el ejemplo.", en: "Teaches by example." } },
  { id: "title-rayo", slot: "title", price: 260, icon: "crown", tint: ["#fff6a0", "#5ec8ff"], name: { es: "Rayo", en: "Lightning" }, blurb: { es: "Una palabra, un destello.", en: "One word, one flash." } },
  { id: "title-leyenda", slot: "title", price: 330, icon: "crown", tint: ["#ffd86b", "#ff8a3d"], name: { es: "Leyenda", en: "Legend" }, blurb: { es: "Se habla de ti en los pasillos.", en: "They talk about you in the halls." } },
  { id: "title-dragon", slot: "title", price: 380, icon: "crown", tint: ["#ff9b7a", "#ff4f6e"], name: { es: "Dragón", en: "Dragon" }, blurb: { es: "Aliento de fuego sobre el teclado.", en: "Fire breath over the keyboard." } },
  { id: "title-supremo", slot: "title", price: 450, icon: "crown", tint: ["#7dffc4", "#7ab8ff"], name: { es: "Vectorcito supremo", en: "Supreme Vectorcito" }, blurb: { es: "El robot más veloz del mapa.", en: "The fastest robot on the map." } },
  { id: "title-cosmico", slot: "title", price: 520, icon: "crown", tint: ["#c8b4ff", "#ff9be6"], name: { es: "Cósmico", en: "Cosmic" }, blurb: { es: "Escribe a la velocidad de la luz.", en: "Types at the speed of light." } },
  { id: "aura-mint", slot: "aura", price: 100, icon: "halo", aura: { ring: true, shell: true, c1: 0x6bffc2, c2: 0xb8fff0, mode: "rise", n: 22, size: 0.20, spin: 0.5 }, name: { es: "Brisa menta", en: "Mint breeze" }, blurb: { es: "Un soplo fresco que sube despacio.", en: "A cool breeze rising slowly." } },
  { id: "aura-sun", slot: "aura", price: 130, icon: "halo", aura: { ring: true, shell: true, c1: 0xffa56b, c2: 0xff6fa8, mode: "orbit", n: 22, size: 0.22, spin: 0.5 }, name: { es: "Atardecer", en: "Sunset" }, blurb: { es: "Naranjas y rosas dando vueltas.", en: "Oranges and pinks swirling." } },
  { id: "aura-ocean", slot: "aura", price: 160, icon: "halo", aura: { ring: true, shell: true, c1: 0x4fd8ff, c2: 0x4d7bff, mode: "rise", n: 22, size: 0.19, spin: 0.4 }, name: { es: "Marea", en: "Tide" }, blurb: { es: "Un halo de mar en calma.", en: "A halo of calm sea." } },
  { id: "aura-ember", slot: "aura", price: 190, icon: "halo", aura: { ring: true, shell: true, c1: 0xffb347, c2: 0xff4f2e, mode: "rise", n: 28, size: 0.17, spin: 0.6 }, name: { es: "Brasas", en: "Embers" }, blurb: { es: "Chispitas cálidas que flotan.", en: "Warm sparks floating up." } },
  { id: "aura-petals", slot: "aura", price: 210, icon: "halo", aura: { ring: true, shell: true, c1: 0xffb6d5, c2: 0xff8fbf, mode: "fall", n: 22, size: 0.21, spin: 0.4 }, name: { es: "Pétalos", en: "Petals" }, blurb: { es: "Cae una lluvia suave de pétalos.", en: "A soft rain of petals." } },
  { id: "aura-volt", slot: "aura", price: 240, icon: "halo", aura: { ring: true, shell: true, c1: 0xfff27a, c2: 0x6fc9ff, mode: "orbit", n: 22, size: 0.16, spin: 1.6 }, name: { es: "Chispa eléctrica", en: "Static spark" }, blurb: { es: "Energía que da vueltas sin parar.", en: "Energy circling nonstop." } },
  { id: "aura-fireflies", slot: "aura", price: 260, icon: "halo", aura: { ring: true, shell: true, c1: 0xc6ff6b, c2: 0xfff3a0, mode: "stars", n: 22, size: 0.18, spin: 0.25 }, name: { es: "Luciérnagas", en: "Fireflies" }, blurb: { es: "Lucecitas que flotan a tu alrededor.", en: "Little lights drifting around you." } },
  { id: "aura-frost", slot: "aura", price: 290, icon: "halo", aura: { ring: true, shell: true, c1: 0xdff6ff, c2: 0x8fd8ff, mode: "fall", n: 24, size: 0.16, spin: 0.35 }, name: { es: "Escarcha", en: "Frost" }, blurb: { es: "Cristales de hielo y un aire fresco.", en: "Ice crystals and cool air." } },
  { id: "aura-nebula", slot: "aura", price: 330, icon: "halo", aura: { ring: true, shell: true, c1: 0xa27bff, c2: 0xff7be0, mode: "helix", n: 30, size: 0.18, spin: 1 }, name: { es: "Nebulosa", en: "Nebula" }, blurb: { es: "Humo violeta que se enrosca.", en: "Violet smoke that spirals." } },
  { id: "aura-gold", slot: "aura", price: 400, icon: "halo", aura: { ring: true, shell: true, c1: 0xffd86b, c2: 0xfff0b8, mode: "orbit", n: 22, size: 0.19, spin: 0.7 }, name: { es: "Halo dorado", en: "Golden halo" }, blurb: { es: "Brilla como un tesoro, pero sin cegar.", en: "Shines like treasure, never blinding." } },
  { id: "aura-rainbow", slot: "aura", price: 480, icon: "halo", aura: { ring: true, shell: true, c1: 0xffffff, c2: 0xffffff, rainbow: true, mode: "helix", n: 36, size: 0.18, spin: 0.9 }, name: { es: "Arcoíris suave", en: "Soft rainbow" }, blurb: { es: "Todos los colores, despacito.", en: "Every color, nice and slow." } },
  { id: "aura-galaxy", slot: "aura", price: 560, icon: "halo", aura: { ring: true, shell: true, c1: 0x7b8bff, c2: 0xe3d4ff, mode: "stars", n: 44, size: 0.16, spin: 0.3 }, name: { es: "Galaxia", en: "Galaxy" }, blurb: { es: "Un pedacito de cielo nocturno.", en: "A piece of the night sky." } },
  // ---- Regalo de Navidad (v1.1.0): exclusivos del paquete, solo se consiguen con el código de la tarjeta.
  { id: "cocoamug", slot: "head", price: 300, icon: "cocoamug", gift: true, name: { es: "Taza de chocolate", en: "Hot cocoa mug" }, blurb: { es: "Humeante, con malvaviscos. Para el intercambio de tazas.", en: "Steaming, with marshmallows. From the mug exchange." } },
  { id: "santabeard", slot: "face", price: 200, icon: "santabeard", gift: true, name: { es: "Barba de Papá Noel", en: "Santa beard" }, blurb: { es: "Blanca, esponjosa y muy navideña.", en: "White, fluffy and very festive." } },
  { id: "trail-cocoa", slot: "trail", price: 300, icon: "trail-cocoa", trail: 0xd9a679, shape: "dot", gift: true, name: { es: "Vapor de cocoa", en: "Cocoa steam" }, blurb: { es: "Nubecitas calientes que suben a tu paso.", en: "Warm puffs that rise as you run." } },
  { id: "title-regalo", slot: "title", price: 300, icon: "crown", tint: ["#ff8a8a", "#ffd87a"], gift: true, name: { es: "Espíritu navideño", en: "Christmas spirit" }, blurb: { es: "Solo para quien canjeó la tarjeta.", en: "Only for those who redeemed the card." } },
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
  title: { es: "Título", en: "Title" },
  aura: { es: "Aura", en: "Aura" },
};
export const SLOT_ICONS: Record<Slot, IconName> = { head: "tophat", face: "shades", body: "cape", skin: "paint", trail: "sparks", title: "crown", aura: "halo" };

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

/** Paquetes de regalo que se canjean con un código (el servidor dice cuál es: api/_gift.ts). */
export const GIFT_PACKS: Record<string, string[]> = {
  "navidad-2026": [
    "cocoamug", "santabeard", "trail-cocoa", "title-regalo",                       // exclusivos
    "antlers", "elfhat", "santahat", "xmaslights", "startopper", "trail-snow",     // toda la Navidad, sin esperar a la temporada
    "aura-frost", "aura-ember", "skin-snow", "trail-sparkle", "title-estrella", "halo", // sorpresas
  ],
};
/** Lo que llega en un paquete nunca se descuenta como «gastado» al unir progresos. */
export const GIFT_FREE = new Set(Object.values(GIFT_PACKS).flat());
