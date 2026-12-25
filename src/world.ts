// El ambiente 3D: cielo, sol o luna, suelo y decorado de cada dificultad.
// Todo avanza hacia la cámara a la velocidad de Vectorcito, que en realidad no se mueve.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createChunks, LANDS } from "./chunks";
import { FINGER_COLORS } from "./keys";
import { setWind } from "./kit";

export type Theme = "menu" | "veryEasy" | "easy" | "medium" | "hard" | "extreme" | "practice";

interface Look {
  top: number; horizon: number;       // degradado del cielo
  accent: number;                     // líneas del suelo, luces de neón
  ground: number;                     // color del suelo
  sun: [number, number] | null;       // arriba y abajo del disco (null = sin sol)
  sunSize: number; sunY: number; stripes: boolean;
  fog: [number, number];
  stars: boolean; sea: boolean; mountains: boolean; towers: boolean; keycaps: boolean; clouds: boolean; aurora: boolean;
  /** Pradera: matas de pasto, flores y rocas junto al camino (dan sensación de avance en el suelo liso). */
  meadow?: boolean;
  /** Mapa detallado: al jugar, el decorado sale de los tramos de src/chunks.ts. */
  detailed?: boolean;
  grid?: number;                      // fuerza de la rejilla del suelo (0,6 si no se dice)
  hills?: [number, number];           // color de las montañas y de su cima
  cloud?: number;
  dusk?: [number, number, number];    // cielo, horizonte y sol al final del nivel
  /** El suelo es agua: destellos que se mueven en vez de rejilla (mucho más barato que el oleaje de `sea`). */
  water?: boolean;
  towerColor: number; towerH: number;
}

const LOOKS: Record<Theme, Look> = {
  // Menú: noche de neón
  menu: { top: 0x050429, horizon: 0x101a5c, accent: 0x17ff93, ground: 0x050429, sun: [0x17ff93, 0x0b6b48], sunSize: 40, sunY: 14, stripes: true, fog: [25, 95], stars: true, sea: false, mountains: false, towers: true, keycaps: false, clouds: false, aurora: false, towerColor: 0x1a1a40, towerH: 1 },
  // Muy fácil: mañana clara en una pradera junto al mar
  veryEasy: { top: 0x2a6fd6, horizon: 0xbfe8ff, accent: 0x7dff8a, ground: 0x2a7f45, sun: [0xffffe0, 0xffe27a], sunSize: 44, sunY: 30, stripes: false, fog: [35, 130], stars: false, sea: false, mountains: true, towers: false, keycaps: false, clouds: true, aurora: false, towerColor: 0x1a1a40, towerH: 1, meadow: true, detailed: true, grid: 0.16, hills: [0x4f9f8a, 0xf4fbff], cloud: 0xc9dcf0, dusk: [0x4a55c0, 0xffc58f, 0xff8a4a] },
  // Fácil: atardecer en el mar
  easy: { top: 0x2a2a86, horizon: 0xffa877, accent: 0xffe3b8, ground: 0x1c6f97, sun: [0xfff0a0, 0xff7a45], sunSize: 56, sunY: 16, stripes: false, fog: [35, 130], stars: false, sea: false, water: true, mountains: false, towers: false, keycaps: false, clouds: true, aurora: false, towerColor: 0x1a1a40, towerH: 1, detailed: true, grid: 0.5, cloud: 0xffb9a0, dusk: [0x1a1250, 0xd9577a, 0xff4f5e] },
  // Intermedio: montañas nevadas y aurora
  medium: { top: 0x050a34, horizon: 0x2a5f9e, accent: 0x9fd0ff, ground: 0x456fb8, sun: [0xf2f6ff, 0xaec8ff], sunSize: 22, sunY: 30, stripes: false, fog: [32, 125], stars: true, sea: false, mountains: true, towers: false, keycaps: false, clouds: false, aurora: true, towerColor: 0x1a1a40, towerH: 1, detailed: true, grid: 0, hills: [0x2f4a92, 0xeaf2ff], dusk: [0x1b1456, 0x7a6fd0, 0xffc2dd] },
  // Difícil: ciudad de neón con sol rayado
  hard: { top: 0x0a0426, horizon: 0x7a1a66, accent: 0xff5fa8, ground: 0x1c1038, sun: [0xffd06b, 0xff2f7a], sunSize: 62, sunY: 20, stripes: true, fog: [30, 120], stars: true, sea: false, mountains: false, towers: true, keycaps: false, clouds: false, aurora: false, towerColor: 0x2a1048, towerH: 2, detailed: true, grid: 0.4, dusk: [0x030a30, 0x15508f, 0x7a4dff] },
  // Extremo: tierra volcánica bajo un sol rojo
  extreme: { top: 0x1a0508, horizon: 0x8f2412, accent: 0xff4a3a, ground: 0x3a2329, sun: [0xffb36b, 0xff2a1a], sunSize: 70, sunY: 14, stripes: true, fog: [30, 120], stars: true, sea: false, mountains: true, towers: false, keycaps: false, clouds: false, aurora: false, towerColor: 0x2a0a0a, towerH: 1, detailed: true, grid: 0, hills: [0x4a2224, 0xff5a1f], dusk: [0x3a0606, 0xd8451a, 0xffd23a] },
  // Práctica: espacio con teclas flotantes
  practice: { top: 0x040320, horizon: 0x0b3f55, accent: 0xa3ffa3, ground: 0x050429, sun: [0x9fd0ff, 0x3a6cc8], sunSize: 34, sunY: 22, stripes: false, fog: [30, 110], stars: true, sea: false, mountains: false, towers: false, keycaps: true, clouds: false, aurora: false, towerColor: 0x10264a, towerH: 1 },
};

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const colorspace = "#include <colorspace_fragment>";

export function createWorld(scene: THREE.Scene, opts: { low: boolean; lite?: boolean }) {
  const { low } = opts;
  const k = opts.lite ? 0.5 : 1; // calidad baja: la mitad de edificios, islas, montañas, nubes, teclas y líneas
  const root = new THREE.Group();
  scene.add(root);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();

  // ---- Cielo: esfera con degradado
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() } },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying vec3 vP;
      void main(){ float h = clamp(normalize(vP).y * 1.7, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.65)), 1.0); 
${colorspace}
}`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(185, 24, 16), skyMat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  root.add(sky);

  // ---- Sol o luna (con rayas estilo retro en el modo difícil)
  const sunMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, stripes: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 a; uniform vec3 b; uniform float stripes; varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0; if (d > 1.0) discard;
        vec3 col = mix(b, a, smoothstep(0.0, 1.0, vUv.y));
        float alpha = 1.0;
        if (stripes > 0.5) { float band = step(0.5, fract(vUv.y * 13.0)); alpha = 1.0 - band * smoothstep(0.62, 0.0, vUv.y) * 0.95; }
        gl_FragColor = vec4(col, alpha * smoothstep(1.0, 0.97, d)); 
${colorspace}
}`,
  });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sunMat);
  sun.position.z = -140;
  sun.renderOrder = -9;
  root.add(sun);

  // ---- Estrellas
  const starPos = new Float32Array(360 * 3).map((_, i) => (i % 3 === 1 ? 8 + Math.random() * 90 : (Math.random() - 0.5) * 300));
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.55, fog: false }));
  stars.position.z = -120;
  root.add(stars);

  // ---- Aurora (intermedio)
  const auroraMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time; varying vec2 vUv;
      void main(){
        float n = sin(vUv.x * 9.0 + time * 0.35) * 0.5 + sin(vUv.x * 21.0 - time * 0.25) * 0.3 + sin(vUv.x * 4.0 + time * 0.1) * 0.4;
        float c = smoothstep(0.22, 0.0, abs(vUv.y - 0.5 - n * 0.14));
        float fade = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
        vec3 col = mix(vec3(0.1, 1.0, 0.6), vec3(0.55, 0.3, 1.0), clamp(vUv.x + sin(time * 0.2) * 0.2, 0.0, 1.0));
        gl_FragColor = vec4(col, c * fade * 0.5); 
${colorspace}
}`,
  });
  const aurora = new THREE.Mesh(new THREE.PlaneGeometry(300, 80), auroraMat);
  aurora.position.set(0, 52, -125);
  aurora.renderOrder = -8;
  root.add(aurora);

  // ---- Suelo: rejilla o mar
  // La rejilla se dibuja en el propio suelo (shader): líneas suaves que se desvanecen con la distancia, sin parpadeo ni rayas ni en pantallas de alta densidad.
  const floorMat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: { ground: { value: new THREE.Color() }, line: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, fogN: { value: 25 }, fogF: { value: 95 }, off: { value: 0 }, grid: { value: 0.6 }, water: { value: 0 }, time: { value: 0 } },
    vertexShader: "varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform vec3 ground; uniform vec3 line; uniform vec3 fogC; uniform float fogN; uniform float fogF; uniform float off; uniform float grid; uniform float water; uniform float time; varying vec3 vW; varying float vD;
      void main(){
        vec2 p = vec2(vW.x, vW.z - off) / 2.0; // el suelo avanza hacia la cámara, igual que el decorado (antes iba al revés y parecía correr en el sitio)
        vec2 w = max(fwidth(p), vec2(0.0001));
        vec2 g = abs(fract(p - 0.5) - 0.5) / w;
        float l = 1.0 - min(min(g.x, g.y), 1.0);
        if (water > 0.5) { // destellos alargados que respiran; el patrón repite cada 2 celdas, igual que el avance del suelo
          vec2 a = p * 3.14159265;
          float n = sin(a.y * 4.0 + sin(a.x * 0.7 + time * 0.5) * 1.6) * sin(a.x * 0.9 + sin(a.y * 2.0 + time * 0.7) * 1.2 + time * 0.25);
          l = smoothstep(0.72, 0.9, n);
        }
        l *= grid * (1.0 - smoothstep(fogN * 0.5, fogF, vD)) * (1.0 - smoothstep(0.35, 0.9, max(w.x, w.y)));
        vec3 col = mix(ground, line, l);
        col = mix(col, fogC, smoothstep(fogN, fogF, vD));
        gl_FragColor = vec4(col, 1.0);
${colorspace}
      }`,
  });
  // El suelo (y el mar) van por DELANTE de la cámara y miden más que la niebla: antes eran 180 m centrados en ella y, en pantallas muy anchas,
  // la esquina del plano entraba en pantalla y se veía una cuña oscura donde acababa el suelo (en todos los mundos).
  const GROUND = 340, GROUND_AHEAD = 110;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, GROUND), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.12, -GROUND_AHEAD);
  root.add(floor);

  // El mar es un plano grande que va por DELANTE de la cámara: cubre más lejos que la niebla (120 m) y a los lados en pantallas muy anchas.
  // Antes medía 180 m centrado en la cámara: en pantallas anchas se veía su borde recto y, en el mapa, el mar se quedaba atrás al avanzar (ver `follow`).
  const SEA = GROUND, SEA_AHEAD = GROUND_AHEAD, SEG = low ? 52 : 80, SEA_CELL = SEA / SEG;
  let seaZ = 0, following = false; // seaZ: desplazamiento del oleaje al correr; following: en el mapa el mar acompaña a la cámara
  const seaGeo = new THREE.PlaneGeometry(SEA, SEA, SEG, SEG);
  seaGeo.rotateX(-Math.PI / 2);
  const seaBase = Float32Array.from(seaGeo.attributes.position.array as Float32Array);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: 0x1c4fa8, emissive: 0x0a1d4a, flatShading: true, roughness: 0.3, metalness: 0.15 }));
  sea.position.set(0, -0.35, -SEA_AHEAD);
  root.add(sea);

  // ---- Torres de neón (menú y difícil)
  const NT = Math.round((low ? 22 : 36) * k);
  const TSTEP = 4.5;
  const towerData = Array.from({ length: NT * 2 }, (_, i) => ({ side: i % 2 ? 1 : -1, z: -(i >> 1) * TSTEP, w: rnd(1.6, 3.6), h: rnd(3, 12), x: rnd(7.5, 13) }));
  const towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x1a1a40, emissive: 0x0a0a35, roughness: 0.55 }), NT * 2);
  const strips = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x17ff93 }), NT * 2);
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x17ff93 }), NT * 2);
  towers.frustumCulled = strips.frustumCulled = caps.frustumCulled = false;
  const towerGroup = new THREE.Group();
  towerGroup.add(towers, strips, caps);
  root.add(towerGroup);
  let towerH = 1, towerSpread = 1;

  // ---- Montañas nevadas (intermedio)
  const NM = Math.round((low ? 10 : 16) * k);
  const MSTEP = 11;
  const mountData = Array.from({ length: NM * 2 }, (_, i) => ({ side: i % 2 ? 1 : -1, z: -(i >> 1) * MSTEP + rnd(-2, 2), w: rnd(9, 18), h: rnd(10, 26), x: rnd(24, 44), r: rnd(0, 3) }));
  const mountains = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5, 1), new THREE.MeshStandardMaterial({ color: 0x1c2f6b, roughness: 0.9, flatShading: true }), NM * 2);
  const snow = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5, 1), new THREE.MeshStandardMaterial({ color: 0xeaf2ff, roughness: 0.6, flatShading: true, emissive: 0x30406a }), NM * 2);
  mountains.frustumCulled = snow.frustumCulled = false;
  const mountGroup = new THREE.Group();
  mountGroup.add(mountains, snow);
  root.add(mountGroup);

  // ---- Islas de arena (fácil)
  const NI = Math.round((low ? 6 : 10) * k);
  const ISTEP = 17;
  const islandData = Array.from({ length: NI * 2 }, (_, i) => ({ side: i % 2 ? 1 : -1, z: -(i >> 1) * ISTEP + rnd(-4, 4), w: rnd(5, 11), x: rnd(16, 34) }));
  const islands = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 6), new THREE.MeshStandardMaterial({ color: 0xf2c37b, roughness: 1, flatShading: true }), NI * 2);
  const grass = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 5), new THREE.MeshStandardMaterial({ color: 0x3fae6a, roughness: 1, flatShading: true }), NI * 2);
  islands.frustumCulled = grass.frustumCulled = false;
  const islandGroup = new THREE.Group();
  islandGroup.add(islands, grass);
  root.add(islandGroup);

  // ---- Pradera (muy fácil): matas de pasto, flores y rocas cerca del camino, para que se note que avanza
  const NG = Math.round((low ? 70 : 130) * k), GSTEP = 1.1;
  const GRASS_COLS = [0x3fbf5a, 0x58d66a, 0x2e9b4a, 0x7be07a], FLOWER_COLS = [0xffffff, 0xffd54a, 0xff7ab8, 0xb48cff];
  const meadowData = Array.from({ length: NG }, (_, i) => ({ side: i % 2 ? 1 : -1, z: -(i >> 1) * GSTEP * 2 + rnd(-1, 1), x: rnd(2.2, 13), s: rnd(0.8, 1.6), r: rnd(0, 6), kind: Math.random() < 0.18 ? 1 : Math.random() < 0.12 ? 2 : 0, c: Math.floor(rnd(0, 4)) }));
  // cada mata son tres hojas finas abiertas en abanico
  const blade = (rz: number, ry: number) => new THREE.ConeGeometry(0.07, 0.6, 4, 1).translate(0, 0.3, 0).rotateZ(rz).rotateY(ry);
  const tuftGeo = mergeGeometries([blade(0, 0), blade(0.45, 0.4), blade(-0.4, -0.3), blade(0.3, 2.2), blade(-0.35, 1.6)])!;
  const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true, emissive: 0x0d2a10 }), NG);
  const blooms = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true, emissive: 0x222222 }), NG);
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: 0x9aa4b8, roughness: 0.95, flatShading: true }), NG);
  meadowData.forEach((d, i) => { tufts.setColorAt(i, new THREE.Color(GRASS_COLS[d.c])); blooms.setColorAt(i, new THREE.Color(FLOWER_COLS[d.c])); });
  tufts.frustumCulled = blooms.frustumCulled = rocks.frustumCulled = false;
  const meadowGroup = new THREE.Group();
  meadowGroup.add(tufts, blooms, rocks);
  root.add(meadowGroup);
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  function placeMeadow() {
    meadowData.forEach((d, i) => {
      const x = d.side * d.x * towerSpread;
      q.setFromEuler(e.set(0, d.r, 0));
      // mata de pasto: tres hojas abiertas
      m4.compose(v3.set(x, -0.12, d.z), q, s3.set(d.s, d.s * (d.kind === 2 ? 0.2 : 1), d.s));
      tufts.setMatrixAt(i, d.kind === 2 ? hide : m4);
      m4.compose(v3.set(x + 0.05, 0.5 * d.s, d.z), q, s3.setScalar(d.kind === 1 ? d.s * 1.3 : 0));
      blooms.setMatrixAt(i, m4);
      m4.compose(v3.set(x, 0.02, d.z), q, s3.set(d.s * 1.2, d.s * 0.7, d.s));
      rocks.setMatrixAt(i, d.kind === 2 ? m4 : hide);
    });
    tufts.instanceMatrix.needsUpdate = blooms.instanceMatrix.needsUpdate = rocks.instanceMatrix.needsUpdate = true;
  }
  placeMeadow();

  // ---- Tramos detallados (muy fácil): solo al jugar; el mapa de niveles sigue con la pradera sencilla
  const chunks = createChunks(root, !!opts.lite);

  // ---- Nubes (fácil)
  const NC = Math.round((low ? 8 : 14) * k);
  const cloudData = Array.from({ length: NC }, () => ({ x: rnd(-70, 70), y: rnd(20, 36), z: rnd(-150, -30), s: rnd(3, 6) }));
  const clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc9b0, fog: false, transparent: true, opacity: 0.85 }), NC * 4);
  clouds.frustumCulled = false;
  root.add(clouds);

  // ---- Teclas flotantes (práctica)
  const NK = Math.round((low ? 22 : 40) * k);
  const keyData = Array.from({ length: NK }, (_, i) => ({ x: (Math.random() < 0.5 ? -1 : 1) * rnd(5, 26), y: rnd(0.8, 15), z: rnd(-110, 8), r: rnd(0, 6), spin: rnd(-0.6, 0.6), s: rnd(0.9, 1.8), c: i % FINGER_COLORS.length }));
  const keycaps = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 0.7, 1, 3, 0.16), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 }), NK);
  keycaps.frustumCulled = false;
  keyData.forEach((k, i) => keycaps.setColorAt(i, new THREE.Color(FINGER_COLORS[k.c])));
  root.add(keycaps);

  // ---- Líneas de velocidad (solo mientras se juega)
  const NL = Math.round((low ? 20 : 44) * k);
  const lineData = Array.from({ length: NL }, () => ({ x: (Math.random() < 0.5 ? -1 : 1) * rnd(2.5, 11), y: rnd(0.2, 7), z: rnd(-90, 10), l: rnd(2, 5) }));
  const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.04, 1), new THREE.MeshBasicMaterial({ color: 0x17ff93, transparent: true, opacity: 0, fog: true }), NL);
  lines.frustumCulled = false;
  root.add(lines);

  let look = LOOKS.menu, golden = 0, goldenNow = 0;
  const tint = new THREE.Color();
  let trailTint: THREE.Color | null = null; // estela de color (cosmético)

  function applyLook() {
    skyMat.uniforms.top.value.set(look.top);
    skyMat.uniforms.horizon.value.set(look.horizon);
    (scene.fog as THREE.Fog).color.set(look.horizon);
    (scene.fog as THREE.Fog).near = look.fog[0];
    (scene.fog as THREE.Fog).far = look.detailed && opts.low ? 100 : look.fog[1]; // en teléfono y tablet la niebla cierra antes: casi siempre sobra un tramo entero
    if (look.sun) {
      sun.visible = true;
      sunMat.uniforms.a.value.set(look.sun[0]);
      sunMat.uniforms.b.value.set(look.sun[1]);
      sunMat.uniforms.stripes.value = look.stripes ? 1 : 0;
      sun.scale.set(look.sunSize, look.sunSize, 1);
      sun.position.y = look.sunY;
    } else sun.visible = false;
    stars.visible = look.stars;
    aurora.visible = look.aurora;
    floor.visible = !look.sea;
    sea.visible = look.sea;
    floorMat.uniforms.line.value.set(look.accent);
    floorMat.uniforms.ground.value.set(look.ground);
    floorMat.uniforms.grid.value = look.grid ?? 0.6;
    floorMat.uniforms.water.value = look.water ? 1 : 0;
    (mountains.material as THREE.MeshStandardMaterial).color.set(look.hills?.[0] ?? 0x1c2f6b);
    (snow.material as THREE.MeshStandardMaterial).color.set(look.hills?.[1] ?? 0xeaf2ff);
    (snow.material as THREE.MeshStandardMaterial).emissive.set(look === LOOKS.extreme ? 0xc23a10 : 0x30406a); // las cimas del volcán arden
    (clouds.material as THREE.MeshBasicMaterial).color.set(look.cloud ?? 0xffc9b0);
    towerGroup.visible = look.towers;
    mountGroup.visible = look.mountains;
    islandGroup.visible = look.sea;
    clouds.visible = look.clouds;
    meadowGroup.visible = !!look.meadow;
    keycaps.visible = look.keycaps;
    (towers.material as THREE.MeshStandardMaterial).color.set(look.towerColor);
    (strips.material as THREE.MeshBasicMaterial).color.set(look.accent);
    (caps.material as THREE.MeshBasicMaterial).color.set(look.accent);
    (lines.material as THREE.MeshBasicMaterial).color.set(trailTint ?? new THREE.Color(look.accent));
    towerH = look.towerH;
  }
  applyLook();

  // Fondo que acompaña a la cámara en el mapa y elementos que se quedan quietos y se reciclan hacia delante (ver `follow`)
  const backdrop: THREE.Object3D[] = [sky, sun, stars, aurora, clouds, floor];
  const backZ = backdrop.map((o) => o.position.z);
  const streams = [
    { data: towerData, z0: towerData.map((d) => d.z), P: NT * TSTEP, ahead: 14 },
    { data: mountData, z0: mountData.map((d) => d.z), P: NM * MSTEP, ahead: 30 },
    { data: islandData, z0: islandData.map((d) => d.z), P: NI * ISTEP, ahead: 14 },
    { data: keyData, z0: keyData.map((d) => d.z), P: 120, ahead: 10 },
    { data: meadowData, z0: meadowData.map((d) => d.z), P: NG * GSTEP, ahead: 10 },
  ];

  return {
    get accent() { return look.accent; },
    /** Cambia de dificultad: cielo, sol, suelo y decorado. */
    setTheme(t: Theme, place = 0) { look = LOOKS[t]; applyLook(); chunks.reset(place, LANDS[t]); },
    /** Avance del nivel (0 a 1): cambia la hora del día en los mapas detallados. */
    setProgress(p: number) { golden = p; if (p === 0) goldenNow = 0; },
    /** Color de las líneas de velocidad según la estela que lleve el jugador (null = el de la dificultad). */
    setTrail(hex: number | null) { trailTint = hex === null ? null : new THREE.Color(hex); (lines.material as THREE.MeshBasicMaterial).color.set(trailTint ?? new THREE.Color(look.accent)); },
    /**
     * Mapa largo: la cámara recorre cientos de metros. El fondo lejano (cielo, sol, estrellas, aurora, nubes, mar y rejilla) la acompaña;
     * la ciudad, las montañas, las islas y las teclas se quedan quietas en su sitio y, al pasar de largo, reaparecen más adelante (siempre dentro de la niebla).
     * Con `null` vuelve todo al modo normal.
     */
    follow(z: number | null, spread = 1) {
      const cz = z ?? 0;
      towerSpread = z === null ? 1 : spread; // en el mapa los edificios se separan del camino para no tapar las ciudades
      backdrop.forEach((o, i) => { o.position.z = backZ[i] + cz; });
      // el suelo acompaña a la cámara a saltos del tamaño de su celda: así sus líneas y olas quedan quietas en el mapa
      following = z !== null;
      seaZ = Math.round(cz / SEA_CELL) * SEA_CELL;
      sea.position.z = seaZ - SEA_AHEAD;
      for (const st of streams) st.data.forEach((d, i) => { d.z = z === null ? st.z0[i] : st.z0[i] + st.P * Math.floor((cz + st.ahead - st.z0[i]) / st.P); });
      if (look.meadow) placeMeadow();
    },
    /** `run`: distancia que avanza el mundo en este cuadro. */
    update(dt: number, run: number, time: number, speed: number, playing: boolean) {
      const detailed = !!look.detailed;
      setWind(time);
      chunks.group.visible = detailed && !following;
      meadowGroup.visible = !!look.meadow && !detailed;
      if (detailed && !following) chunks.update(run, (scene.fog as THREE.Fog | null)?.far);
      if (look.dusk) { // la mañana se vuelve tarde dorada a medida que avanza el nivel (en el mapa siempre es de mañana)
        const g = following ? 0 : golden; goldenNow += (g - goldenNow) * Math.min(1, dt * 1.5);
        const mix = (c: THREE.Color, a: number, b: number) => c.set(a).lerp(tint.set(b), goldenNow);
        mix(skyMat.uniforms.top.value, look.top, look.dusk[0]); mix(skyMat.uniforms.horizon.value, look.horizon, look.dusk[1]);
        if (scene.fog) mix((scene.fog as THREE.Fog).color, look.horizon, look.dusk[1]);
        mix((clouds.material as THREE.MeshBasicMaterial).color, look.cloud ?? 0xffc9b0, 0xffc4b8); mix(sunMat.uniforms.b.value, look.sun![1], look.dusk[2]); sun.position.y = look.sunY - goldenNow * 9;
      }
      floorMat.uniforms.off.value = (floorMat.uniforms.off.value + run) % 2;
      floorMat.uniforms.time.value = time;
      const fg = scene.fog as THREE.Fog | null;
      if (fg) { floorMat.uniforms.fogC.value.copy(fg.color); floorMat.uniforms.fogN.value = fg.near; floorMat.uniforms.fogF.value = fg.far; }

      if (look.sea) {
        const pos = seaGeo.attributes.position as THREE.BufferAttribute;
        const travelled = time * 3; // el oleaje avanza aunque se quede quieto el juego
        for (let i = 0; i < pos.count; i++) {
          const x = seaBase[i * 3], z = seaBase[i * 3 + 2];
          pos.setY(i, Math.sin(x * 0.32 + time * 1.1) * 0.28 + Math.sin(z * 0.22 - time * 1.3 + x * 0.12) * 0.22 + Math.sin((z - travelled) * 0.1) * 0.15);
        }
        pos.needsUpdate = true;
        // en el mapa (run = 0) NO se toca: la posición la fija `follow`. Antes el «% 6» la devolvía a ~0 en cada cuadro y el mar se quedaba atrás de la cámara
        if (!following) { seaZ = (seaZ + run * 0.9) % 6; sea.position.z = seaZ - SEA_AHEAD; }
        islandData.forEach((d) => { d.z += run; if (d.z > 14) d.z -= NI * ISTEP; });
        islandData.forEach((d, i) => {
          m4.compose(v3.set(d.side * d.x, -0.2, d.z), q.identity(), s3.set(d.w, d.w * 0.28, d.w));
          islands.setMatrixAt(i, m4);
          m4.compose(v3.set(d.side * d.x, d.w * 0.22, d.z), q.identity(), s3.set(d.w * 0.62, d.w * 0.2, d.w * 0.62));
          grass.setMatrixAt(i, m4);
        });
        islands.instanceMatrix.needsUpdate = grass.instanceMatrix.needsUpdate = true;
      }

      if (look.towers) {
        towerData.forEach((d) => { d.z += run; if (d.z > 10) d.z -= NT * TSTEP; });
        towerData.forEach((d, i) => {
          const h = d.h * towerH;
          const x = d.side * (d.x * towerSpread + (detailed ? 14 : 0)); // con tramos, las torres quedan de fondo
          m4.compose(v3.set(x, h / 2, d.z), q.identity(), s3.set(d.w, h, d.w));
          towers.setMatrixAt(i, m4);
          // franja de neón en la esquina que mira a la pista y luz en la azotea
          m4.compose(v3.set(x - d.side * (d.w / 2 + 0.02), h / 2, d.z - d.w / 2 - 0.02), q.identity(), s3.set(0.08, h * 0.92, 0.08));
          strips.setMatrixAt(i, m4);
          m4.compose(v3.set(x, h + 0.06, d.z), q.identity(), s3.set(d.w + 0.1, 0.12, d.w + 0.1));
          caps.setMatrixAt(i, m4);
        });
        towers.instanceMatrix.needsUpdate = strips.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
      }

      if (look.mountains) {
        mountData.forEach((d) => { d.z += run; if (d.z > 30) d.z -= NM * MSTEP; });
        mountData.forEach((d, i) => {
          q.setFromEuler(e.set(0, d.r, 0));
          const x = d.side * (d.x + (detailed ? 28 : 0)); // con tramos, las montañas van detrás de las colinas
          m4.compose(v3.set(x, d.h / 2 - 0.5, d.z), q, s3.set(d.w, d.h, d.w));
          mountains.setMatrixAt(i, m4);
          m4.compose(v3.set(x, d.h * 0.78 - 0.5, d.z), q, s3.set(d.w * 0.34, d.h * 0.36, d.w * 0.34));
          snow.setMatrixAt(i, m4);
        });
        mountains.instanceMatrix.needsUpdate = snow.instanceMatrix.needsUpdate = true;
        auroraMat.uniforms.time.value = time;
      }

      if (look.clouds) {
        cloudData.forEach((c, i) => {
          c.z += run * 0.12;
          if (c.z > -20) c.z = -150;
          for (let k = 0; k < 4; k++) {
            m4.compose(v3.set(c.x + (k - 1.5) * c.s * 0.9, c.y + (k % 2) * c.s * 0.25, c.z), q.identity(), s3.set(c.s * (1.1 - k * 0.12), c.s * 0.55, c.s * 0.6));
            clouds.setMatrixAt(i * 4 + k, m4);
          }
        });
        clouds.instanceMatrix.needsUpdate = true;
      }

      if (meadowGroup.visible) {
        meadowData.forEach((d) => { d.z += run; if (d.z > 10) d.z -= NG * GSTEP; });
        placeMeadow();
      }

      if (look.keycaps) {
        keyData.forEach((k, i) => {
          k.z += run;
          if (k.z > 10) k.z -= 120;
          k.r += k.spin * dt;
          q.setFromEuler(e.set(k.r * 0.6, k.r, k.r * 0.3));
          m4.compose(v3.set(k.x, k.y + Math.sin(time + i) * 0.3, k.z), q, s3.set(k.s, k.s, k.s));
          keycaps.setMatrixAt(i, m4);
        });
        keycaps.instanceMatrix.needsUpdate = true;
      }

      // Líneas de velocidad: aparecen al correr rápido
      const lineMat = lines.material as THREE.MeshBasicMaterial;
      const target = playing ? Math.min(0.75, Math.max(0, (speed - 6) / 14)) : 0;
      lineMat.opacity += (target - lineMat.opacity) * Math.min(1, dt * 4);
      lines.visible = lineMat.opacity > 0.02;
      if (lines.visible) {
        lineData.forEach((l, i) => {
          l.z += run * 2.6 + dt * 6;
          if (l.z > 12) { l.z = -90; l.x = (Math.random() < 0.5 ? -1 : 1) * rnd(2.5, 11); l.y = rnd(0.2, 7); }
          m4.compose(v3.set(l.x, l.y, l.z), q.identity(), s3.set(1, 1, l.l * (0.6 + speed / 14)));
          lines.setMatrixAt(i, m4);
        });
        lines.instanceMatrix.needsUpdate = true;
      }
      stars.rotation.y += dt * 0.008;
    },
  };
}
