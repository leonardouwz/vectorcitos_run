import type { Entry } from "../version";

/** Rediseño v1 (rama `claude/v1-diseno`): la v1.0.0. Cuenta aparte; parte de la versión de producción. `news` se muestra en la ventana de novedades. */
export const V1: Entry[] = [
  {
    version: "1.0.0", date: "2026-12-09",
    es: "Lanzamiento oficial: mapas Muy fácil y Extremo (150 niveles), interfaz nueva con barra de estado y pestañas, mapa 3D de ciudades y caminos, cuentas con Google, comunidad con rankings y perfiles, marca global por nivel y calidad gráfica ajustable.",
    en: "Official launch: Very easy and Extreme maps (150 levels), new interface with a status bar and tabs, 3D map of cities and paths, Google accounts, community with leaderboards and profiles, global record per level and adjustable graphics quality.",
    news: {
      es: [
        "Dos mapas nuevos: Muy fácil para empezar y Extremo para los más rápidos. Ya son 150 niveles.",
        "Mapa 3D: recorre cada ciudad y su camino de niveles arrastrando con el dedo.",
        "Interfaz nueva: Jugar, Reto, Tienda, Progreso y Ajustes siempre a mano.",
        "Cuenta con Google (opcional): tu progreso se guarda y se sincroniza entre dispositivos.",
        "Comunidad: nombre público, rankings de la semana y de siempre, perfiles y seguir a tus amigos.",
        "Mejor marca global en cada nivel: ¿puedes superarla?",
        "Calidad gráfica ajustable para que vaya fluido en cualquier equipo.",
      ],
      en: [
        "Two new maps: Very easy to get started and Extreme for the fastest. 150 levels in total.",
        "3D map: travel through each city and its level path by dragging.",
        "New interface: Play, Challenge, Shop, Progress and Settings always at hand.",
        "Google account (optional): your progress is saved and synced across devices.",
        "Community: public name, weekly and all-time leaderboards, profiles and following friends.",
        "Global record on every level: can you beat it?",
        "Adjustable graphics quality so it runs smoothly on any device.",
      ],
    },
  },
];
