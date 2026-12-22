// Vectorcito: el personaje 3D, sus accesorios, sus colores y sus movimientos.
// Usa el modelo generado (public/models/vectorcito.glb). Si no carga, se dibuja uno sencillo con formas básicas.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ITEMS } from "./cosmetics";
import { createAura } from "./aura";

export interface HeroState {
  dt: number; time: number; T: number; speed: number;
  jump: number; hop: number; boost: number; sad: number; celebrate: number; shake: number; flash: number;
  reduce: boolean;
  /** Dónde está en x (en el mapa). */
  x?: number;
}

/** Puntos del cuerpo donde se colocan los accesorios, en unidades del mundo. */
interface Anchors { headTop: number; faceY: number; faceZ: number; eyeDX: number; bodyW: number; bodyD: number; chestY: number; backTop: number; sc: number }

// El personaje mira hacia -z (se ve su espalda mientras corre).
const SIMPLE: Anchors = { headTop: 1.825, faceY: 1.4, faceZ: -0.5, eyeDX: 0.2, bodyW: 0.58, bodyD: 0.48, chestY: 0.95, backTop: 1.78, sc: 1 };
const MODEL_H = 2.2;                    // altura del modelo en el juego
const MODEL_BOX_H = 1.903;              // altura del modelo original
const S = MODEL_H / MODEL_BOX_H;
const FROM_MODEL = (y: number) => (y + 0.952) * S; // altura del modelo original → mundo
const MODEL: Anchors = { headTop: FROM_MODEL(0.455), faceY: FROM_MODEL(-0.09), faceZ: -0.5, eyeDX: 0.25, bodyW: 0.72 * S, bodyD: 0.41 * S, chestY: FROM_MODEL(-0.36), backTop: FROM_MODEL(0.3), sc: 1.3 };

const HULL_BINS = 96;
/** Sombreros que tapan la parte de arriba de la cabeza: la antena se esconde para que no los atraviese. */
const HIDES_ANTENNA = new Set(["party", "tophat", "wizard", "propeller", "chef", "cowboy", "beanie", "pirate", "hardhat", "basecap", "beret", "strawhat", "viking", "gradcap", "pilotcap", "cocoamug", "elfhat", "santahat", "startopper"]);
const HUE = { value: 0 };
const SAT = { value: 1 }; // 1 = color normal, ~0 = cromado
const BRIGHT = { value: 1 }; // <1 = más oscuro (obsidiana) // giro de color (radianes) compartido por todo el cuerpo

/** Gira el color del material: así un mismo modelo sirve para todos los colores y para el destello rojo al fallar. */
function hueable(mat: THREE.MeshStandardMaterial) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uHue = HUE; sh.uniforms.uSat = SAT; sh.uniforms.uBright = BRIGHT;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uHue; uniform float uSat; uniform float uBright;\nvec3 hueRot(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a), sa = sin(a); return c * ca + cross(k, c) * sa + k * dot(k, c) * (1.0 - ca); }")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = hueRot(diffuseColor.rgb, uHue); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3,0.59,0.11)) * 1.15), diffuseColor.rgb, uSat) * uBright;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance = hueRot(totalEmissiveRadiance, uHue);");
  };
  mat.customProgramCacheKey = () => "hue";
}

const mat = (color: number, emissive = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: emissive ? 0.6 : 0, roughness: 0.45, metalness: 0.2, ...extra });

export function createHero(scene: THREE.Scene, envTex: THREE.Texture | null = null) {
  const hero = new THREE.Group();
  hero.visible = false; // se muestra cuando el modelo carga (o falla), para que no se vea un cambio de personaje
  scene.add(hero);
  setTimeout(() => { hero.visible = true; }, 4000);

  const body = new THREE.Group();   // todo lo que se mueve con el cuerpo
  hero.add(body);
  const aura = createAura();
  hero.add(aura.group);
  let anchors = SIMPLE;
  let accessories: Record<string, THREE.Object3D> = {};
  let helmetRim: THREE.Object3D[] = [], bowY = 0; // choques entre cosméticos (ver applyWorn)
  let worn: string[] = [];

  // ---------- Versión sencilla (si no carga el modelo)
  const glow = new THREE.MeshStandardMaterial({ color: 0x17ff93, emissive: 0x17ff93, emissiveIntensity: 0.35, roughness: 0.4 });
  hueable(glow);
  const dark = new THREE.MeshStandardMaterial({ color: 0x050429, roughness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffea85, emissive: 0xffea85, emissiveIntensity: 0.8 });
  const simple = new THREE.Group();
  const part = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
  const sBody = part(new RoundedBoxGeometry(1.15, 1.05, 0.95, 4, 0.2), glow, 0, 1.3, 0);
  const sScreen = part(new RoundedBoxGeometry(0.88, 0.6, 0.06, 3, 0.05), dark, 0, 1.33, -0.47);
  const sEyeL = part(new THREE.BoxGeometry(0.15, 0.22, 0.03), glow, -0.2, 1.4, -0.51);
  const sEyeR = sEyeL.clone(); sEyeR.position.x = 0.2;
  const sMouth = part(new THREE.BoxGeometry(0.3, 0.05, 0.03), glow, 0, 1.2, -0.51);
  const bulb = part(new THREE.SphereGeometry(0.1, 16, 12), gold, 0, 0.42, 0);
  const antenna = new THREE.Group();
  antenna.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.4), glow, 0, 0.2, 0), bulb);
  antenna.position.set(0, 1.82, 0);
  const limb = (x: number, y: number, w: number, h: number) => { const g = new THREE.BoxGeometry(w, h, w); g.translate(0, -h / 2, 0); const o = new THREE.Mesh(g, glow); o.position.set(x, y, 0); return o; };
  const sLegL = limb(-0.28, 0.8, 0.28, 0.8), sLegR = limb(0.28, 0.8, 0.28, 0.8), sArmL = limb(-0.7, 1.6, 0.2, 0.6), sArmR = limb(0.7, 1.6, 0.2, 0.6);
  simple.add(sBody, sScreen, sEyeL, sEyeR, sMouth, antenna, sLegL, sLegR, sArmL, sArmR);
  body.add(simple);

  // Partes que se animan (apuntan a la versión sencilla o, cuando carga, al modelo)
  let legL: THREE.Object3D = sLegL, legR: THREE.Object3D = sLegR, armL: THREE.Object3D = sArmL, armR: THREE.Object3D = sArmR;
  let lids: THREE.Mesh | null = null;
  let modelBase: THREE.Group | null = null;
  let glowOn = false;
  let bodyMaterial: THREE.MeshStandardMaterial | null = null;
  let bodyMat: { setMetal(on: boolean): void } | null = null;
  /** Contorno del cuerpo (sin brazos ni piernas): radio máximo por ángulo a una altura. Lo usan los aros para no atravesarlo. */
  let antennaBone: THREE.Bone | null = null, bulbGlow: THREE.Mesh | null = null;
  let hullAt: ((y: number, band: number) => Float32Array | null) | null = null;

  // ---------- Modelo generado: se parte en cuerpo, brazos y piernas para poder moverlos
  void (async () => {
    try {
      const head = await fetch("/models/vectorcito.glb", { method: "HEAD" });
      if (!head.ok || (head.headers.get("content-type") ?? "").includes("html")) { hero.visible = true; return; }
      const gltf = await new GLTFLoader().loadAsync("/models/vectorcito.glb");
      let mesh: THREE.Mesh | undefined;
      gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && !mesh) mesh = o as THREE.Mesh; });
      if (!mesh || !mesh.geometry.index) return;
      useModel(mesh);
    } catch { /* sin modelo: se queda el personaje sencillo */ }
    hero.visible = true;
  })();

  function useModel(mesh: THREE.Mesh) {
    // Esqueleto: un solo modelo con 5 huesos (cuerpo, 2 piernas, 2 brazos). Cada vértice tiene un peso que pasa
    // suave de 0 (pegado al cuerpo) a 1 (sigue al hueso) cerca de la unión, así al moverse la pierna se dobla
    // en vez de quebrarse y dejar ver el hueco del corte (antes se separaban triángulos con un corte seco).
    const geo = mesh.geometry.clone(), pos = geo.attributes.position;
    const ss = (e0: number, e1: number, v: number) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
    const skinIndex = new Uint16Array(pos.count * 4), skinWeight = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), side = x < 0 ? 0 : 1;
      const leg = Math.abs(x) < 0.5 ? ss(-0.775, -0.86, y) : 0;                                // 1 = pierna (debajo del cuerpo)
      const arm = y > -0.45 && y < 0.25 ? ss(0.665, 0.72, Math.abs(x)) : 0;                     // 1 = brazo (a los lados)
      const ant = y > 0.47 && Math.hypot(x, pos.getZ(i)) < 0.16 ? 1 : 0;                         // 1 = antena
      const w = Math.max(leg, arm, ant), bone = ant ? 5 : leg >= arm ? 1 + side : 3 + side;   // 1-2 piernas, 3-4 brazos, 5 antena
      skinIndex[i * 4] = 0; skinIndex[i * 4 + 1] = bone; skinWeight[i * 4] = 1 - w; skinWeight[i * 4 + 1] = w;
    }
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndex, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeight, 4));
    const material = (mesh.material as THREE.MeshStandardMaterial).clone();
    material.emissive = new THREE.Color(0xffffff);
    material.emissiveMap = material.map;
    material.emissiveIntensity = 0.28; // un poco de brillo propio para que se vea "neón"
    material.roughness = 0.55; material.metalness = 0.05;
    hueable(material);
    bodyMaterial = material;
    bodyMat = { setMetal(on) { material.metalness = on ? 0.95 : 0.05; material.roughness = on ? 0.18 : 0.55; material.envMap = on ? envTex : null; material.emissiveIntensity = on ? 0.05 : 0.28; material.metalness = on ? 0.85 : 0.05; material.needsUpdate = true; } };

    bodyMat.setMetal(metal);
    const root = new THREE.Group();
    const rootBone = new THREE.Bone();
    const joint = (px: number, py: number) => { const j = new THREE.Bone(); j.position.set(px, py, 0); rootBone.add(j); return j; };
    const nLegL = joint(-0.28, -0.79), nLegR = joint(0.28, -0.79), nArmL = joint(-0.7, -0.08), nArmR = joint(0.7, -0.08);
    const skinned = new THREE.SkinnedMesh(geo, material);
    skinned.add(rootBone);
    skinned.updateMatrixWorld(true);
    antennaBone = joint(0, 0.46);
    // brillo de la bolita de la antena: late suave y se enciende al acertar rápido (combo)
    bulbGlow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
    bulbGlow.position.set(0, 0.42, 0);
    antennaBone.add(bulbGlow);
    skinned.bind(new THREE.Skeleton([rootBone, nLegL, nLegR, nArmL, nArmR, antennaBone]));
    skinned.frustumCulled = false; // la caja del modelo no sigue a los huesos
    root.add(skinned);

    // párpado: tapa los ojos un instante para parpadear
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshStandardMaterial({ color: 0x0c0e2e, roughness: 0.6 }));
    lid.position.set(0, -0.09, 0.42);
    lid.scale.y = 0.001;
    root.add(lid);

    root.scale.setScalar(S);
    root.position.y = 0.952 * S;
    root.rotation.y = Math.PI; // de espaldas a la cámara, como el personaje sencillo
    body.remove(simple);
    body.add(root);
    modelBase = root;
    legL = nLegL; legR = nLegR; armL = nArmL; armR = nArmR; lids = lid;
    anchors = MODEL;
    // Contorno del cuerpo en coordenadas de `body` (el modelo va girado 180° y escalado)
    const pts: number[] = [];
    for (let i = 0; i < pos.count; i++) if (skinWeight[i * 4 + 1] < 0.01) pts.push(-pos.getX(i) * S, (pos.getY(i) + 0.952) * S, -pos.getZ(i) * S);
    const cache = new Map<string, Float32Array | null>();
    hullAt = (y, band) => {
      const key = y.toFixed(3) + band.toFixed(3);
      if (cache.has(key)) return cache.get(key)!;
      const r = new Float32Array(HULL_BINS);
      for (let i = 0; i < pts.length; i += 3) {
        if (Math.abs(pts[i + 1] - y) > band) continue;
        const b = Math.round(((Math.atan2(pts[i + 2], pts[i]) / (Math.PI * 2)) + 1) * HULL_BINS) % HULL_BINS, d = Math.hypot(pts[i], pts[i + 2]);
        if (d > r[b]) r[b] = d;
      }
      let out: Float32Array | null = r.some((v) => v > 0) ? new Float32Array(HULL_BINS) : null;
      if (out) for (let b = 0; b < HULL_BINS; b++) { let m = 0; for (let k = -2; k <= 2; k++) m = Math.max(m, r[(b + k + HULL_BINS) % HULL_BINS]); out[b] = m; } // un poco de margen entre ángulos
      // caras planas con pocos vértices dejan ángulos vacíos: se rellenan con sus vecinos; si falta más de la mitad, no hay cuerpo a esa altura
      if (out && out.filter((v) => v === 0).length > HULL_BINS / 2) out = null;
      if (out) { const o = out, src = Float32Array.from(o); for (let b = 0; b < HULL_BINS; b++) if (!src[b]) { let l = 1, r2 = 1; while (!src[(b - l + HULL_BINS) % HULL_BINS]) l++; while (!src[(b + r2) % HULL_BINS]) r2++; o[b] = (src[(b - l + HULL_BINS) % HULL_BINS] * r2 + src[(b + r2) % HULL_BINS] * l) / (l + r2); } }
      cache.set(key, out); return out;
    };
    rebuildAccessories();
  }

  // ---------- Accesorios (todos empiezan ocultos; dress() muestra los puestos)
  const BLACK = mat(0x2a2a55, 0x14143a), RED = mat(0xff4d6d, 0xff2d55), GOLD = mat(0xffc107, 0xffc107), BLUE = mat(0x2f6bff), WHITE = mat(0xffffff, 0xcfd6ff), NEON = new THREE.MeshBasicMaterial({ color: 0x17ff93, transparent: true, opacity: 0.55 });
  const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);
  const cyl = (rt: number, rb: number, h: number, m: THREE.Material, open = false) => mesh(new THREE.CylinderGeometry(rt, rb, h, 22, 1, open), m);
  const box = (w: number, h: number, d: number, m: THREE.Material) => mesh(new THREE.BoxGeometry(w, h, d), m);
  const ball = (r: number, m: THREE.Material) => mesh(new THREE.SphereGeometry(r, 14, 10), m);
  const grp = (pos: [number, number, number], ...c: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...c); g.position.set(...pos); g.visible = false; return g; };
  const anim: Record<string, (t: number, speed: number) => void> = {};

  function rebuildAccessories() {
    for (const o of Object.values(accessories)) body.remove(o);
    accessories = {};
    const A = anchors;
    const set = (id: string, g: THREE.Group) => { g.scale.setScalar(A.sc); accessories[id] = g; body.add(g); };
    const head = (...c: THREE.Object3D[]) => grp([0, A.headTop, 0], ...c);
    const face = (...c: THREE.Object3D[]) => grp([0, A.faceY, A.faceZ], ...c);
    const sc = 1 / A.sc;

    // Cabeza
    set("party", head(at(mesh(new THREE.ConeGeometry(0.28, 0.6, 20), RED), 0, 0.3, 0), at(ball(0.08, GOLD), 0, 0.62, 0), at(cyl(0.285, 0.285, 0.05, GOLD), 0, 0.06, 0)));
    set("tophat", head(at(cyl(0.52, 0.52, 0.05, BLACK), 0, 0.03, 0), at(cyl(0.32, 0.32, 0.42, BLACK), 0, 0.25, 0), at(cyl(0.325, 0.325, 0.08, RED), 0, 0.1, 0)));
    set("crown", head(at(cyl(0.32, 0.32, 0.2, GOLD, true), 0, 0.1, 0), ...Array.from({ length: 5 }, (_, k) => { const x = Math.cos((k * 2 * Math.PI) / 5) * 0.28, z = Math.sin((k * 2 * Math.PI) / 5) * 0.28; return [at(mesh(new THREE.ConeGeometry(0.07, 0.24, 8), GOLD), x, 0.3, z), at(ball(0.045, mat([0xff3b6b, 0x3bd9ff, 0x7dff6b][k % 3], [0xff3b6b, 0x3bd9ff, 0x7dff6b][k % 3])), x, 0.44, z)]; }).flat()));
    accessories.crown.scale.multiplyScalar(1.4); accessories.crown.position.y -= 0.03;
    set("wizard", head(at(mesh(new THREE.ConeGeometry(0.34, 0.85, 22), BLUE), 0, 0.42, 0), at(cyl(0.5, 0.5, 0.04, BLUE), 0, 0.02, 0), at(ball(0.06, GOLD), 0.1, 0.35, -0.3), at(ball(0.05, GOLD), -0.15, 0.55, -0.2), at(ball(0.04, GOLD), 0.05, 0.7, -0.1)));
    const halo = mesh(new THREE.TorusGeometry(0.42, 0.065, 12, 40).rotateX(Math.PI / 2 - 0.25), new THREE.MeshBasicMaterial({ color: 0xfff1a0 }));
    set("halo", head(at(halo, 0, 0.42, 0)));
    anim.halo = (t) => { accessories.halo.children[0].position.y = 0.42 + Math.sin(t * 2.5) * 0.04; accessories.halo.rotation.y = t * 0.8; };
    // Audífonos (medidas del mundo; origen arriba de la cabeza): las copas a la altura de las orejeras, encima de los brazos,
    // y el aro sigue el contorno de la cabeza (lados rectos, esquinas redondas) inclinado hacia atrás para no tocar la antena
    const earY = -0.21, HPX = A.bodyW * 1.06 + 0.02, HPZ = 0.27;
    const hpPts = [[1, 0], [1, 0.12], [0.97, 0.2], [0.88, 0.255], [0.6, 0.275], [0, 0.28]];
    const hpCurve = new THREE.CatmullRomCurve3([...hpPts.map(([x, y]) => [-x, y] as number[]), ...hpPts.slice(0, -1).reverse().map(([x, y]) => [x, y])].map(([x, y]) => new THREE.Vector3(x * HPX * sc, (earY + y) * sc, (y / 0.28) * HPZ * sc)));
    const band = mesh(new THREE.TubeGeometry(hpCurve, 48, 0.045 * sc, 8), BLACK);
    set("headphones", head(band, ...[-1, 1].map((s) => at(cyl(0.17 * sc, 0.17 * sc, 0.13 * sc, RED).rotateZ(Math.PI / 2), s * (HPX + 0.05) * sc, earY * sc, 0))));

    // Orejas de gato: dos conos en las esquinas de arriba con el interior rosa
    const ear = (x: number) => at(grp([0, 0, 0], at(mesh(new THREE.ConeGeometry(0.3 * sc, 0.62 * sc, 4), mat(0x3a3a7a)), 0, 0.28 * sc, 0), at(mesh(new THREE.ConeGeometry(0.18 * sc, 0.44 * sc, 4), mat(0xff8fc0, 0xff8fc0)), 0, 0.24 * sc, -0.1 * sc)), x, 0, 0);
    const earA = ear(-0.5 * A.bodyW * sc), earB = ear(0.5 * A.bodyW * sc);
    earA.visible = earB.visible = true; earA.rotation.z = 0.2; earB.rotation.z = -0.2;
    set("catears", head(earA, earB));
    anim.catears = (t) => { earA.rotation.z = 0.2 + Math.max(0, Math.sin(t * 1.3) - 0.9) * 2; earB.rotation.z = -0.2; };
    // Casco espacial: cúpula de cristal, aro metálico y luz
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false });
    const domeR = Math.max(A.bodyW, A.bodyD) * sc * 1.12;
    const dome = mesh(new THREE.SphereGeometry(domeR, 32, 20), glass);
    const rim = mesh(new THREE.TorusGeometry(domeR * 0.82, 0.08 * sc, 12, 40).rotateX(Math.PI / 2), mat(0xe8eeff, 0xaab4ff, { metalness: 0.1, roughness: 0.4 }));
    const lamp = ball(0.06 * sc, mat(0xff4d4d, 0xff4d4d));
    set("spacehelmet", grp([0, (A.headTop + A.faceY) / 2 - 0.1, 0], dome, at(rim, 0, -domeR * 0.55, 0), at(lamp, domeR * 0.75, -domeR * 0.45, -domeR * 0.45)));
    anim.spacehelmet = (t) => { (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.4 + Math.abs(Math.sin(t * 3)); };


    // Gorra de hélice: la hélice gira más rápido con la velocidad
    const prop = new THREE.Group();
    prop.add(at(box(0.62 * sc, 0.035, 0.1 * sc, mat(0xffc107, 0xaa7a00)), 0, 0, 0), at(box(0.1 * sc, 0.035, 0.62 * sc, mat(0xffc107, 0xaa7a00)), 0, 0, 0));
    const propVisor = mesh(new THREE.CylinderGeometry(0.44 * sc, 0.44 * sc, 0.03, 26, 1, false, Math.PI * 0.5, Math.PI), mat(0x2f6bff, 0x102a80)); propVisor.position.set(0, 0.01, -0.46 * sc * 0.5); propVisor.rotation.x = -0.15;
    set("propeller", head(at(mesh(new THREE.SphereGeometry(0.46 * sc, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe53935, 0x7a1010)), 0, 0, 0), at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16 * sc, 8), BLACK), 0, 0.48 * sc, 0), at(prop, 0, 0.56 * sc, 0), at(mesh(new THREE.TorusGeometry(0.46 * sc, 0.03, 8, 30, Math.PI), mat(0x2f6bff, 0x102a80)).rotateX(Math.PI / 2).rotateY(Math.PI), 0, 0.01, 0), propVisor));
    anim.propeller = (t, sp) => { prop.rotation.y = t * (6 + sp * 1.6); };
    // Gorro de chef: copa abombada con pliegues
    set("chef", head(at(cyl(0.4 * sc, 0.4 * sc, 0.16 * sc, WHITE), 0, 0.08 * sc, 0), ...[[-0.2, 0.34], [0.2, 0.34], [0, 0.4], [-0.1, 0.52], [0.12, 0.5]].map(([x, y]) => at(ball(0.22 * sc, WHITE), x * sc, y * sc, ((x as number) * 0.4) * sc))));
    // Cinta ninja: banda con placa metálica y nudo con colas
    const bandN = mesh(new THREE.TorusGeometry(1, 0.07 * sc, 8, 40).rotateX(Math.PI / 2), mat(0x1c1c3a, 0x0a0a20));
    bandN.scale.set(A.bodyW * 1.14 * sc, 1, A.bodyD * 1.14 * sc);
    const plate = box(0.5 * sc, 0.16 * sc, 0.04, mat(0xdfe6ff, 0x8899cc, { metalness: 0.5, roughness: 0.3 }));
    const knot = (z: number) => at(box(0.07 * sc, 0.34 * sc, 0.03, mat(0x1c1c3a, 0x0a0a20)), z * 0.1 * sc, -0.12 * sc, A.bodyD * 1.14 * sc);
    set("headband", grp([0, A.headTop - 0.3, 0], bandN, at(plate, 0, 0, -A.bodyD * 1.14 * sc), knot(-1), knot(1)));
    accessories.headband.children[2].rotation.z = 0.25; accessories.headband.children[3].rotation.z = -0.25;
    anim.headband = (t, sp) => { const k = Math.sin(t * 6) * 0.1 + Math.min(sp / 20, 0.5); accessories.headband.children[2].rotation.x = k; accessories.headband.children[3].rotation.x = k * 1.2; };
    // Sombrero vaquero: ala curva y cinta con estrella
    const brimC = mat(0x8a5a2b, 0x3a2410);
    const brim = mesh(new THREE.CylinderGeometry(0.62 * sc, 0.62 * sc, 0.04, 30), brimC);
    set("cowboy", head(brim, at(cyl(0.34 * sc, 0.4 * sc, 0.34 * sc, brimC), 0, 0.2 * sc, 0), at(cyl(0.405 * sc, 0.405 * sc, 0.07 * sc, mat(0x3a2410)), 0, 0.08 * sc, 0), at(mesh(new THREE.OctahedronGeometry(0.07 * sc), GOLD), 0, 0.09 * sc, -0.41 * sc)));
    accessories.cowboy.children[0].scale.set(1, 1, 0.85);
    for (const id of ["propeller", "chef", "cowboy"]) { accessories[id].scale.multiplyScalar(1.45); accessories[id].position.y -= 0.04; }

    // Gorro de lana: cúpula roja con aro acanalado y pompón
    set("beanie", head(at(mesh(new THREE.SphereGeometry(0.46 * sc, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe53935, 0x6a1010)), 0, 0, 0), at(mesh(new THREE.TorusGeometry(0.46 * sc, 0.07 * sc, 8, 28).rotateX(Math.PI / 2), mat(0xc62828, 0x500c0c)), 0, 0.03, 0), at(ball(0.13 * sc, WHITE), 0, 0.49 * sc, 0)));
    accessories.beanie.scale.multiplyScalar(1.45); accessories.beanie.position.y -= 0.04;
    // Sombrero pirata: copa negra, ala ancha con dos picos hacia arriba, ribete dorado y calavera
    const pBlack = mat(0x16162e, 0x0a0a1c);
    const brimP = mesh(new THREE.CylinderGeometry(0.82 * sc, 0.82 * sc, 0.06 * sc, 32), pBlack);
    brimP.scale.set(1, 1, 0.78);
    const wingP = (sd: number) => { const w = box(0.42 * sc, 0.06 * sc, 0.5 * sc, pBlack); w.position.set(sd * 0.7 * sc, 0.1 * sc, 0); w.rotation.z = sd * 0.5; return w; };
    const trimP = mesh(new THREE.TorusGeometry(0.82 * sc, 0.025 * sc, 6, 40).rotateX(Math.PI / 2), GOLD);
    trimP.scale.set(1, 1, 0.78); trimP.position.y = 0.03 * sc;
    const bone = (r: number) => { const b = box(0.24 * sc, 0.04 * sc, 0.03, WHITE); b.rotation.z = r; b.position.set(0, 0.19 * sc, -0.5 * sc); return b; };
    set("pirate", head(brimP, trimP, wingP(-1), wingP(1), at(cyl(0.38 * sc, 0.46 * sc, 0.34 * sc, pBlack), 0, 0.2 * sc, 0), at(ball(0.09 * sc, WHITE), 0, 0.24 * sc, -0.49 * sc), bone(0.6), bone(-0.6), at(cyl(0.465 * sc, 0.465 * sc, 0.07 * sc, RED), 0, 0.07 * sc, 0)));
    accessories.pirate.scale.multiplyScalar(1.3); accessories.pirate.position.y -= 0.02;
    // Corona de flores: aro de hojas con flores de colores
    const leafRing = mesh(new THREE.TorusGeometry(1, 0.05 * sc, 8, 40).rotateX(Math.PI / 2), mat(0x2e9b4a, 0x0f4a1c));
    leafRing.scale.set(A.bodyW * 1.06 * sc, 1, A.bodyD * 1.06 * sc);
    const bloom = (a: number, col: number) => { const f = new THREE.Group(); f.add(ball(0.17 * sc, mat(col, col)), at(ball(0.07 * sc, GOLD), 0, 0.1 * sc, 0)); f.position.set(Math.sin(a) * A.bodyW * 1.06 * sc, 0.03, Math.cos(a) * A.bodyD * 1.06 * sc); return f; };
    set("flowers", grp([0, A.headTop - 0.1, 0], leafRing, ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => bloom((k * Math.PI) / 4 + 0.2, [0xff5fa8, 0xffd54a, 0xffffff, 0xff8a5f][k % 4]))));

    // Cara (origen: centro de los ojos, sobre el frente de la pantalla). Ojo: el frente mira a -z, así que las piezas planas
    // (círculos, formas) se giran 180° para que se vean de frente (antes las pecas y los cristales no se veían).
    const lens = (m: THREE.Material, w: number, h: number) => [-1, 1].map((s) => at(mesh(new RoundedBoxGeometry(w, h, 0.04, 3, 0.04), m), s * A.eyeDX * sc, 0, -0.045));
    set("glasses", face(...[-1, 1].map((s) => at(mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 24), BLACK), s * A.eyeDX * sc, 0, -0.03)), at(box(0.1, 0.03, 0.03, BLACK), 0, 0.02, -0.03)));
    set("shades", face(...lens(BLACK, 0.3, 0.2), at(box(0.12, 0.04, 0.04, BLACK), 0, 0.04, -0.045)));
    set("monocle", face(at(mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 24), GOLD), A.eyeDX * sc, 0, -0.03), at(box(0.012, 0.35, 0.012, GOLD), A.eyeDX * sc + 0.1, -0.2, -0.03)));
    set("visor", face(at(mesh(new RoundedBoxGeometry(A.eyeDX * 2 * sc + 0.4, 0.2, 0.05, 3, 0.05), NEON), 0, 0, -0.045)));

    // Gafas de corazón
    const heart = new THREE.Shape(); heart.moveTo(0, -0.1); heart.bezierCurveTo(-0.22, 0.02, -0.14, 0.18, 0, 0.08); heart.bezierCurveTo(0.14, 0.18, 0.22, 0.02, 0, -0.1);
    const hg = new THREE.ExtrudeGeometry(heart, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 });
    const pinkM = mat(0xff4fa3, 0xff2d85), lensM = new THREE.MeshStandardMaterial({ color: 0x8a1c6a, transparent: true, opacity: 0.55, roughness: 0.1 });
    set("heartglasses", face(...[-1, 1].flatMap((s) => [at(mesh(hg.clone().scale(1.35 * sc, 1.35 * sc, 1), pinkM), s * A.eyeDX * sc, -0.01, -0.06), at(mesh(new THREE.ShapeGeometry(heart).scale(1.2 * sc, 1.2 * sc, 1).rotateY(Math.PI), lensM), s * A.eyeDX * sc, -0.01, -0.075)]), at(box(0.12, 0.03, 0.03, pinkM), 0, 0.03, -0.05)));
    // Gafas de estrella
    const star = new THREE.Shape();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.07 : 0.17, a = (k * Math.PI) / 5 + Math.PI / 2; star[k ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
    const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 });
    const yellowM = mat(0xffd54a, 0xcc9a00), darkLens = new THREE.MeshStandardMaterial({ color: 0x14143a, roughness: 0.15, metalness: 0.4 });
    set("starshades", face(...[-1, 1].flatMap((sd) => [at(mesh(starGeo.clone().scale(1.35 * sc, 1.35 * sc, 1), yellowM), sd * A.eyeDX * sc, 0, -0.07), at(mesh(new THREE.ShapeGeometry(star).scale(1.15 * sc, 1.15 * sc, 1).rotateY(Math.PI), darkLens), sd * A.eyeDX * sc, 0, -0.09)]), at(box(0.12, 0.03, 0.03, yellowM), 0, 0.05, -0.06)));
    // Gafas 3D: marco blanco y cristales rojo y cian
    const cardM = mat(0xf4f4ff, 0x9999bb), redL = new THREE.MeshStandardMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.6, roughness: 0.2 }), cyanL = new THREE.MeshStandardMaterial({ color: 0x35e0ff, transparent: true, opacity: 0.6, roughness: 0.2 });
    set("glasses3d", face(at(mesh(new RoundedBoxGeometry(A.eyeDX * 2 * sc + 0.5, 0.3, 0.04, 2, 0.03), cardM), 0, 0, -0.045), at(mesh(new RoundedBoxGeometry(0.3 * sc + 0.08, 0.2, 0.03, 2, 0.03), redL), -A.eyeDX * sc, 0, -0.075), at(mesh(new RoundedBoxGeometry(0.3 * sc + 0.08, 0.2, 0.03, 2, 0.03), cyanL), A.eyeDX * sc, 0, -0.075)));
    // Antifaz: franja morada con dos agujeros para los ojos
    const maskShape = new THREE.Shape();
    const mw = A.eyeDX * sc + 0.28, mh = 0.17;
    maskShape.moveTo(-mw, 0.05); maskShape.quadraticCurveTo(-mw, mh, -mw * 0.55, mh); maskShape.lineTo(mw * 0.55, mh); maskShape.quadraticCurveTo(mw, mh, mw, 0.05); maskShape.quadraticCurveTo(mw, -mh, mw * 0.5, -mh); maskShape.lineTo(-mw * 0.5, -mh); maskShape.quadraticCurveTo(-mw, -mh, -mw, 0.05);
    for (const sd of [-1, 1]) { const hole = new THREE.Path(); hole.absellipse(sd * A.eyeDX * sc, 0, 0.1, 0.085, 0, Math.PI * 2, true, 0); maskShape.holes.push(hole); }
    set("domino", face(at(mesh(new THREE.ExtrudeGeometry(maskShape, { depth: 0.04, bevelEnabled: false }), mat(0x6a2bd9, 0x3a1294)), 0, 0, -0.085)));
    // Bigote: dos rizos bajo la nariz
    const stache = (x: number) => { const m = mesh(new THREE.SphereGeometry(1, 16, 10).scale(0.26 * sc, 0.09 * sc, 0.07 * sc), mat(0xf2a65a, 0xb8641a)); m.position.set(x * 0.22 * sc, 0, 0); m.rotation.z = x * 0.3; return m; };
    const tip = (x: number) => at(ball(0.06 * sc, mat(0xf2a65a, 0xb8641a)), x * 0.46 * sc, 0.07 * sc, 0);
    set("mustache", face(at(stache(-1), 0, 0, 0), at(stache(1), 0, 0, 0), tip(-1), tip(1)));
    accessories.mustache.position.y -= 0.1; accessories.mustache.position.z -= 0.04;

    // ---- Temporada de Navidad
    // Gorro de Papá Noel: cono rojo doblado hacia atrás, borde de peluche y pompón
    const santaRed = mat(0xd81e2c, 0x5a0710, { roughness: 0.75 }), fur = mat(0xf4f6ff, 0x5a6080, { roughness: 1 });
    const santaCone = new THREE.Group();
    santaCone.add(at(mesh(new THREE.ConeGeometry(0.44 * sc, 0.62 * sc, 26), santaRed), 0, 0.31 * sc, 0), at(mesh(new THREE.ConeGeometry(0.2 * sc, 0.34 * sc, 18), santaRed), 0, 0.7 * sc, 0.1 * sc));
    santaCone.children[1].rotation.x = 0.9;
    const pom = at(ball(0.13 * sc, fur), 0, 0.82 * sc, 0.3 * sc);
    santaCone.add(pom);
    santaCone.rotation.x = 0.35; santaCone.position.y = 0.06 * sc;
    set("santahat", head(santaCone, at(mesh(new THREE.TorusGeometry(0.44 * sc, 0.11 * sc, 12, 32).rotateX(Math.PI / 2), fur), 0, 0.04 * sc, 0)));
    anim.santahat = (t, sp) => { santaCone.rotation.x = 0.35 + Math.sin(t * 5) * 0.04 + Math.min(sp / 40, 0.2); };
    // Cuernos de reno: diadema y astas con ramas
    const antlerM = mat(0x8a5530, 0x2a1408, { roughness: 0.8 });
    const branch = (len: number, r: number) => mesh(new THREE.CylinderGeometry(r * 0.7, r, len, 10).translate(0, len / 2, 0), antlerM);
    const antler = (s: number) => {
      const g = new THREE.Group(), main = branch(0.62 * sc, 0.06 * sc);
      main.rotation.z = -s * 0.35; g.add(main);
      for (const [y, a, l] of [[0.22, 1.1, 0.26], [0.4, 0.9, 0.22], [0.55, -0.2, 0.2]] as const) { const b = branch(l * sc, 0.04 * sc); b.position.set(s * Math.sin(0.35) * y * sc, Math.cos(0.35) * y * sc, 0); b.rotation.z = -s * a; g.add(b); }
      g.position.set(s * 0.3 * sc, 0, 0); g.visible = true; return g;
    };
    const hb = mesh(new THREE.TorusGeometry(0.4 * sc, 0.045 * sc, 8, 28, Math.PI), antlerM);
    set("antlers", head(at(hb, 0, -0.32 * sc, 0), antler(-1), antler(1), at(ball(0.07 * sc, mat(0xff3030, 0xff2020)), 0, -0.05 * sc, -(A.bodyD + 0.06) / (A.sc * 1.45))));
    // Gorro de duende: cono verde largo con campana, borde rojo en picos y cascabeles
    const elfG = mat(0x1fa04a, 0x0a3a18, { roughness: 0.7 }), elfR = mat(0xd81e2c, 0x5a0710);
    const elfCone = new THREE.Group();
    elfCone.add(at(mesh(new THREE.ConeGeometry(0.42 * sc, 1.0 * sc, 24), elfG), 0, 0.5 * sc, 0), at(ball(0.09 * sc, GOLD), 0, 1.02 * sc, 0));
    elfCone.rotation.x = 0.5;
    const points = Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2, c = mesh(new THREE.ConeGeometry(0.09 * sc, 0.18 * sc, 4), elfR); c.rotation.x = Math.PI; c.position.set(Math.cos(a) * 0.45 * sc, -0.06 * sc, Math.sin(a) * 0.45 * sc); return c; });
    set("elfhat", head(elfCone, at(cyl(0.46 * sc, 0.46 * sc, 0.12 * sc, elfR), 0, 0.02 * sc, 0), ...points, ...[0, 2, 4, 6, 8].map((k) => { const a = (k / 10) * Math.PI * 2; return at(ball(0.05 * sc, GOLD), Math.cos(a) * 0.47 * sc, -0.16 * sc, Math.sin(a) * 0.47 * sc); })));
    anim.elfhat = (t, sp) => { elfCone.rotation.x = 0.5 + Math.sin(t * 4) * 0.06 + Math.min(sp / 40, 0.25); elfCone.rotation.z = Math.sin(t * 2.3) * 0.05; };
    // Estrella de árbol: estrella dorada con volumen, brillo y base
    const starShape = new THREE.Shape();
    for (let k = 0; k < 10; k++) { const r = (k % 2 ? 0.17 : 0.4) * sc, a = Math.PI / 2 + (k * Math.PI) / 5; if (k) starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const starM = mat(0xffd23a, 0xffb300, { metalness: 0.6, roughness: 0.25 });
    const tStar = mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.08 * sc, bevelEnabled: true, bevelThickness: 0.04 * sc, bevelSize: 0.03 * sc, bevelSegments: 2 }).center(), starM);
    const starG = new THREE.Group(); starG.add(tStar); starG.position.y = 0.62 * sc;
    set("startopper", head(at(cyl(0.05 * sc, 0.16 * sc, 0.24 * sc, starM), 0, 0.12 * sc, 0), starG));
    anim.startopper = (t) => { starG.rotation.y = Math.sin(t * 1.2) * 0.5; starM.emissiveIntensity = 0.7 + Math.sin(t * 3) * 0.3; };
    for (const id of ["santahat", "antlers", "startopper"]) { accessories[id].scale.multiplyScalar(1.45); accessories[id].position.y -= 0.04; }
    accessories.elfhat.scale.multiplyScalar(1.2); accessories.elfhat.position.y += 0.04;
    // Luces de Navidad (cuerpo): cable verde alrededor del pecho con focos de colores que parpadean
    const wire = mesh(new THREE.TorusGeometry(1, 0.025, 6, 48).rotateX(Math.PI / 2), mat(0x1a5a2a, 0x082010));
    wire.scale.set((A.bodyW + 0.05) * sc, 1, (A.bodyD + 0.05) * sc);
    const COLS = [0xff3040, 0x2cff6a, 0xffd23a, 0x3a8bff];
    const bulbs = Array.from({ length: 12 }, (_, k) => {
      const a = (k / 12) * Math.PI * 2, m = mat(COLS[k % 4], COLS[k % 4]), b = ball(0.055 * sc, m);
      b.scale.set(1, 1.45, 1); b.position.set(Math.cos(a) * (A.bodyW + 0.05) * sc, -0.07 * sc, Math.sin(a) * (A.bodyD + 0.05) * sc); return b;
    });
    set("xmaslights", grp([0, A.chestY - 0.05, 0], wire, ...bulbs));
    anim.xmaslights = (t) => bulbs.forEach((b, k) => { (b.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.35 + (Math.sin(t * 3 + k * 1.7) > 0.2 ? 1.1 : 0); });

    // Cuerpo
    const bowPart = (s: number) => at(box(0.2, 0.14, 0.05, RED), s * 0.12, 0, 0);
    set("bow", grp([0, A.chestY - 0.12, A.faceZ * 1.05], bowPart(-1), bowPart(1), ball(0.06, RED)));
    accessories.bow.scale.multiplyScalar(1.5); bowY = accessories.bow.position.y;
    accessories.bow.children[0].rotation.z = 0.25;
    accessories.bow.children[1].rotation.z = -0.25;
    const ring = mesh(new THREE.TorusGeometry(1, 0.05, 10, 44).rotateX(Math.PI / 2).scale(1, 2.4, 1), mat(0xff8a1a, 0xff5a00)); // faja alta y pegada (antes un aro grueso que ondulaba)
    ring.scale.set((A.bodyW + 0.03) * sc, 1, (A.bodyD + 0.03) * sc);
    const tail = mesh(new THREE.BoxGeometry(0.16, 0.5, 0.05).translate(0, -0.22, 0), mat(0xff8a1a, 0xff5a00));
    set("scarf", grp([0, A.chestY - 0.22, 0], ring, at(tail, (A.bodyW - 0.12) * sc, 0, -(A.bodyD + 0.02) * sc)));
    anim.scarf = (t, sp) => { accessories.scarf.children[1].rotation.x = 0.2 + Math.min(sp / 20, 0.6) + Math.sin(t * 8) * 0.08; };
    // capa: tela con ondas, cuello dorado y broche con gema
    const capeMat = mat(0x7a2bff, 0x2a0a66, { roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide });
    const CW = A.bodyW * 1.55 * sc, CH = 1.15 * sc;
    const capeGeo = new THREE.PlaneGeometry(CW, CH, 10, 14);
    capeGeo.translate(0, -CH / 2, 0);
    const base = Float32Array.from(capeGeo.attributes.position.array as Float32Array);
    const cloth = mesh(capeGeo, capeMat);
    const ringW = (A.bodyW + 0.04) * sc, ringD = (A.bodyD + 0.04) * sc;
    const collar = mesh(new THREE.TorusGeometry(1, 0.07 * sc, 10, 40).rotateX(Math.PI / 2), GOLD);
    collar.scale.set(ringW, 1, ringD);
    const gem = ball(0.09 * sc, mat(0xff3b6b, 0xff3b6b));
    const clasp = (x: number) => at(ball(0.07 * sc, GOLD), x, 0, -ringD);
    set("cape", grp([0, A.backTop - 0.02, 0], collar, at(cloth, 0, 0, ringD * 0.98), clasp(-0.2 * sc), clasp(0.2 * sc), at(gem, 0, -0.04, -ringD - 0.02)));
    const pos = capeGeo.attributes.position as THREE.BufferAttribute;
    anim.cape = (t, sp) => {
      const fly = 0.1 + Math.min(sp / 14, 1) * 0.55; // con velocidad, la capa vuela hacia atrás
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], v = -y / CH; // v: 0 arriba, 1 abajo
        const wave = Math.sin(t * 6 - v * 5 + x * 3) * 0.07 * v;
        pos.setXYZ(i, x * (1 + v * 0.34), y * (1 - fly * 0.25 * v), v * fly * 0.9 * CH * 0.5 + wave * CH);
      }
      pos.needsUpdate = true; capeGeo.computeVertexNormals();
    };
    // Corbata
    const tieM = mat(0xe53935, 0x7a1010);
    set("tie", grp([0, A.chestY - 0.1, A.faceZ * 1.05], at(mesh(new THREE.ConeGeometry(0.1 * sc, 0.14 * sc, 4), tieM), 0, 0.06 * sc, 0), at(mesh(new THREE.ConeGeometry(0.12 * sc, 0.5 * sc, 4).rotateX(Math.PI), tieM), 0, -0.27 * sc, 0)));
    // Medalla: cinta en V y disco dorado con estrella
    const ribbon = (x: number, r: number) => { const b = box(0.1 * sc, 0.5 * sc, 0.03, mat(0xe53935, 0x7a1010)); b.position.set(x * sc, 0.2 * sc, 0); b.rotation.z = r; return b; };
    set("medal", grp([0, A.chestY - 0.1, A.faceZ * 1.05], ribbon(-0.12, 0.35), ribbon(0.12, -0.35), at(cyl(0.17 * sc, 0.17 * sc, 0.05, GOLD).rotateX(Math.PI / 2), 0, -0.12 * sc, 0), at(mesh(new THREE.OctahedronGeometry(0.07 * sc), mat(0xfff3b0, 0xfff3b0)), 0, -0.12 * sc, -0.04)));
    // Insignia de desarrollador: pantalla de terminal en el pecho
    const termM = new THREE.MeshBasicMaterial({ color: 0x00ff9c });
    set("devbadge", grp([0, A.chestY - 0.05, A.faceZ * 1.06], at(mesh(new RoundedBoxGeometry(0.46 * sc, 0.32 * sc, 0.04, 2, 0.03), mat(0x0b1a14, 0x04120c)), 0, 0, 0), at(box(0.28 * sc, 0.03, 0.02, termM), -0.03 * sc, 0.04 * sc, -0.03), at(box(0.18 * sc, 0.03, 0.02, termM), -0.08 * sc, -0.03 * sc, -0.03), at(box(0.04 * sc, 0.07 * sc, 0.02, termM), 0.12 * sc, -0.03 * sc, -0.03)));
    anim.devbadge = (t) => { termM.color.setHex(Math.sin(t * 8) > 0 ? 0x00ff9c : 0x00cc7a); };
    // Collar de cascabel: aro rojo, lazo y cascabel dorado
    const collar2 = mesh(new THREE.TorusGeometry(1, 0.06 * sc, 8, 44).rotateX(Math.PI / 2).scale(1, 1.6, 1), mat(0xe53935, 0x6a1010));
    collar2.scale.set((A.bodyW + 0.02) * sc, 1, (A.bodyD + 0.02) * sc);
    const bell = ball(0.1 * sc, mat(0xffd54a, 0xcc9a00, { metalness: 0.7, roughness: 0.25 }));
    const loop = (sd: number) => { const b = box(0.2 * sc, 0.1 * sc, 0.04, RED); b.position.x = sd * 0.12 * sc; b.rotation.z = sd * 0.3; return b; };
    set("bellcollar", grp([0, A.chestY - 0.2, 0], collar2, at(loop(-1), 0, 0, -(A.bodyD + 0.04) * sc), at(loop(1), 0, 0, -(A.bodyD + 0.04) * sc), at(bell, 0, -0.12 * sc, -(A.bodyD + 0.05) * sc)));
    anim.bellcollar = (t, sp) => { bell.position.x = Math.sin(t * (8 + sp)) * 0.025; };
    // Mochila escolar: cuerpo azul, bolsillo amarillo y asa
    set("backpack", grp([0, A.chestY + 0.3, (A.bodyD + 0.22) * sc], at(mesh(new RoundedBoxGeometry(0.62 * sc, 0.8 * sc, 0.3 * sc, 3, 0.07), mat(0x2f6bff, 0x102a80)), 0, 0, 0), at(mesh(new RoundedBoxGeometry(0.46 * sc, 0.3 * sc, 0.1 * sc, 2, 0.04), mat(0xffd54a, 0xaa7a00)), 0, -0.14 * sc, 0.2 * sc), at(mesh(new THREE.TorusGeometry(0.1 * sc, 0.025 * sc, 6, 16, Math.PI), mat(0xffd54a, 0xaa7a00)), 0, 0.41 * sc, 0)));
    // Alas de murciélago: membrana morada con tres picos
    const batShape = (sd: number) => { const sh = new THREE.Shape(); const pts: [number, number][] = [[0, 0.12], [0.35, 0.34], [0.8, 0.3], [0.95, 0.0], [0.7, 0.04], [0.55, -0.22], [0.38, 0.02], [0.2, -0.2], [0.08, -0.05]]; pts.forEach(([x, y], k) => sh[k ? "lineTo" : "moveTo"](x * sd, y)); sh.closePath(); return sh; };
    const batWing = (sd: number) => { const g = new THREE.Group(); const m = mesh(new THREE.ExtrudeGeometry(batShape(sd), { depth: 0.03, bevelEnabled: false }).scale(sc * 1.3, sc * 1.3, 1), mat(0x7a2bd9, 0x3a1294, { side: THREE.DoubleSide })); g.add(m); g.position.set(sd * 0.1 * sc, 0, 0); return g; };
    set("batwings", grp([0, A.chestY + 0.45, (A.bodyD + 0.1) * sc], batWing(-1), batWing(1)));
    anim.batwings = (t) => { const f = 0.2 + Math.sin(t * 7) * 0.2; // solo hacia atrás: antes entraban en la espalda
      accessories.batwings.children[0].rotation.set(0, f, -0.1 + f * 0.2); accessories.batwings.children[1].rotation.set(0, -f, 0.1 - f * 0.2); };
    // Mochila cohete: dos tanques con boquillas y llamas que crecen con la velocidad
    const tank = (x: number) => { const t = new THREE.Group(); t.add(cyl(0.12 * sc, 0.12 * sc, 0.6 * sc, mat(0xe6ecff, 0x6677aa, { metalness: 0.3, roughness: 0.35 })), at(cyl(0.125 * sc, 0.125 * sc, 0.07 * sc, RED), 0, 0.15 * sc, 0), at(mesh(new THREE.ConeGeometry(0.12 * sc, 0.16 * sc, 16), RED), 0, 0.37 * sc, 0), at(cyl(0.09 * sc, 0.12 * sc, 0.1 * sc, BLACK), 0, -0.34 * sc, 0)); t.position.x = x; return t; };
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: 0.9 });
    const flame = (x: number) => { const f = mesh(new THREE.ConeGeometry(0.1 * sc, 0.5 * sc, 12).rotateX(Math.PI).translate(0, -0.25 * sc, 0), flameMat); f.position.set(x, -0.4 * sc, 0); return f; };
    const fL = flame(-0.2 * sc), fR = flame(0.2 * sc);
    set("jetpack", grp([0, A.chestY + 0.35, (A.bodyD + 0.18) * sc], tank(-0.2 * sc), tank(0.2 * sc), at(box(0.5 * sc, 0.1 * sc, 0.06 * sc, BLACK), 0, 0.1 * sc, -0.1 * sc), fL, fR));
    anim.jetpack = (t, sp) => { const k = 0.5 + Math.min(sp / 14, 1) * 0.9 + Math.sin(t * 40) * 0.12; fL.scale.set(1, k, 1); fR.scale.set(1, k * (0.9 + Math.sin(t * 33) * 0.1), 1); };
    // alas: abanico de plumas sobre la espalda, que aletean
    const wing = (s: number) => {
      const w = new THREE.Group();
      [[0.75, 52], [0.68, 30], [0.58, 8], [0.46, -14]].forEach(([len, deg]) => {
        const f = mesh(new THREE.SphereGeometry(1, 16, 8).scale(len * sc, 0.1 * sc, 0.03).translate(s * len * sc, 0, 0), WHITE);
        f.rotation.z = s * (deg * Math.PI) / 180;
        w.add(f);
      });
      w.position.set(s * 0.34 * sc, 0, 0);
      return w;
    };
    set("wings", grp([0, A.chestY + 0.4, (A.bodyD + 0.1) * sc], wing(-1), wing(1)));
    anim.wings = (t) => { const f = 0.2 + Math.sin(t * 9) * 0.2; // solo hacia atrás: antes entraban en la espalda
      accessories.wings.children[0].rotation.set(0, f, 0); accessories.wings.children[1].rotation.set(0, -f, 0); };

    // ---- Detalles extra (v1.0.4): costuras, ribetes, brillos y piezas pequeñas que dan acabado a los accesorios.
    // Se AÑADEN a los modelos de arriba (no los reemplazan), así que posiciones y animaciones no cambian.
    const add = (id: string, ...c: THREE.Object3D[]) => { accessories[id]?.add(...c); };
    const ringAt = (r: number, tube: number, y: number, m: THREE.Material) => at(mesh(new THREE.TorusGeometry(r, tube, 8, 36).rotateX(Math.PI / 2), m), 0, y, 0);
    const seams = (r: number, y: number, n: number, m: THREE.Material, tube = 0.012) => Array.from({ length: n }, (_, k) => { const t = mesh(new THREE.TorusGeometry(r, tube, 6, 30, Math.PI), m); t.rotation.y = (k * Math.PI) / n; t.position.y = y; return t; });
    const SHEEN = mat(0x4a4a8a, 0x22225a, { metalness: 0.55, roughness: 0.25 }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
    const BLUE2 = mat(0x7b3bff, 0x3a1294), CREAM = mat(0xfff3c4, 0xb89a50), DKRED = mat(0xb71c1c, 0x4a0808);
    // Cabeza
    add("party", ringAt(0.2, 0.026, 0.15, GOLD), ringAt(0.135, 0.024, 0.3, BLUE), ringAt(0.07, 0.022, 0.45, GOLD),
      ...[[0.8, 0.1, 0xffd54a], [2.4, 0.2, 0x3bd9ff], [4.0, 0.28, 0x7dff6b], [5.3, 0.36, 0xffffff], [1.6, 0.4, 0xffd54a]].map(([a, y, col]) => { const r = 0.28 * (1 - (y as number) / 0.6) + 0.012; return at(ball(0.022, mat(col as number, col as number)), Math.cos(a as number) * r, (y as number) + 0.08, Math.sin(a as number) * r); }),
      ...[0, 1, 2].map((k) => { const r = box(0.014, 0.16, 0.014, mat([0xff4d6d, 0x3bd9ff, 0xffd54a][k], [0xff4d6d, 0x3bd9ff, 0xffd54a][k])); r.position.set(Math.cos(k * 2.1) * 0.05, 0.7, Math.sin(k * 2.1) * 0.05); r.rotation.set(0.5 * Math.cos(k * 2.1), 0, 0.5 * Math.sin(k * 2.1)); return r; }));
    add("tophat", ringAt(0.52, 0.018, 0.03, SHEEN), ringAt(0.32, 0.016, 0.46, SHEEN), at(box(0.11, 0.1, 0.02, GOLD), 0, 0.1, -0.325), at(box(0.06, 0.05, 0.025, BLACK), 0, 0.1, -0.33),
      at(mesh(new THREE.CylinderGeometry(0.325, 0.325, 0.02, 22), mat(0xfff3b0, 0xc8a840, { metalness: 0.5 })), 0, 0.15, 0));
    add("wizard", ringAt(0.5, 0.02, 0.04, GOLD), ringAt(0.285, 0.03, 0.13, BLUE2), at(box(0.1, 0.09, 0.02, GOLD), 0, 0.13, -0.29),
      at(mesh(new THREE.ConeGeometry(0.075, 0.28, 12), BLUE), 0.05, 0.92, 0).rotateZ(-0.7),
      ...[[0, 0.32, -0.21], [0.16, 0.5, -0.1], [-0.14, 0.24, -0.2]].map(([x, y, z]) => at(mesh(new THREE.OctahedronGeometry(0.05), mat(0xfff3b0, 0xffd23a)), x, y, z)),
      ...[1, 2, 3, 4].map((k) => at(ball(0.012, WHITE), Math.cos(k * 1.7) * 0.22, 0.15 + k * 0.1, Math.sin(k * 1.7) * 0.22 * 0.9)));
    const cupX = (HPX + 0.05) * sc, cupY = earY * sc;
    add("headphones", ...[-1, 1].flatMap((sd) => [at(mesh(new THREE.TorusGeometry(0.15 * sc, 0.035 * sc, 8, 24).rotateY(Math.PI / 2), mat(0x1a1a3a, 0x0a0a22)), sd * (cupX - 0.07 * sc), cupY, 0),
      at(mesh(new THREE.CylinderGeometry(0.1 * sc, 0.1 * sc, 0.03 * sc, 20).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x17ff93 })), sd * (cupX + 0.075 * sc), cupY, 0),
      at(mesh(new THREE.TorusGeometry(0.145 * sc, 0.02 * sc, 8, 24).rotateY(Math.PI / 2), SHEEN), sd * (cupX + 0.07 * sc), cupY, 0)]),
      at(box(0.26 * sc, 0.05 * sc, 0.1 * sc, mat(0x1a1a3a, 0x0a0a22)), 0, (earY + 0.28 + 0.03) * sc, HPZ * sc));
    const halo2 = mesh(new THREE.TorusGeometry(0.5, 0.022, 8, 48).rotateX(Math.PI / 2 - 0.25), new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.4 }));
    const sparks = new THREE.Group(); sparks.position.y = 0.42;
    [0, 1.6, 3.2, 4.7].forEach((a, k) => sparks.add(at(ball(0.028, new THREE.MeshBasicMaterial({ color: 0xffffff })), Math.cos(a) * 0.46, Math.sin(k * 2) * 0.03, Math.sin(a) * 0.46)));
    add("halo", at(halo2, 0, 0.42, 0), sparks);
    const haloAnim = anim.halo; anim.halo = (t, sp) => { haloAnim(t, sp); sparks.rotation.y = -t * 2.2; halo2.position.y = 0.42 + Math.sin(t * 2.5 + 0.6) * 0.04; };
    add("spacehelmet", at(cyl(0.012, 0.012, 0.3 * sc, mat(0xe8eeff, 0x8899cc)), 0, domeR * 0.95, 0), at(ball(0.04 * sc, mat(0x35e0ff, 0x35e0ff)), 0, domeR * 0.95 + 0.17 * sc, 0),
      ...[-1, 1].map((sd) => at(cyl(0.055 * sc, 0.055 * sc, 0.07 * sc, mat(0x8a96c8, 0x3a4470, { metalness: 0.6 })).rotateZ(Math.PI / 2), sd * domeR * 0.97, -domeR * 0.42, 0)),
      at(mesh(new THREE.TorusGeometry(domeR * 0.82, 0.02 * sc, 6, 40).rotateX(Math.PI / 2), mat(0x35e0ff, 0x35e0ff)), 0, -domeR * 0.55 + 0.05 * sc, 0));
    helmetRim = accessories.spacehelmet.children.filter((c) => c.position.y < -domeR * 0.3); // aro, luz y tornillos de abajo
    add("crown", at(mesh(new THREE.SphereGeometry(0.29, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc2185b, 0x6a0a30, { roughness: 0.8 })), 0, 0.05, 0), ringAt(0.325, 0.025, 0.0, GOLD), ringAt(0.325, 0.02, 0.2, GOLD),
      ...Array.from({ length: 10 }, (_, k) => at(ball(0.03, WHITE), Math.cos((k / 10) * Math.PI * 2) * 0.325, 0.1, Math.sin((k / 10) * Math.PI * 2) * 0.325)));
    add("propeller", ...seams(0.465 * sc, 0, 3, DKRED, 0.01));
    add("beanie", ...seams(0.465 * sc, 0, 8, DKRED, 0.009), ringAt(0.462 * sc, 0.009, 0.09, DKRED), ringAt(0.4 * sc, 0.008, 0.27 * sc, DKRED));
    add("chef", ringAt(0.402 * sc, 0.012, 0.08 * sc, mat(0xb8bfe0)), ringAt(0.402 * sc, 0.012, 0.13 * sc, mat(0xb8bfe0)), at(ball(0.035 * sc, GOLD), 0, 0.08 * sc, -0.41 * sc));
    add("cowboy", ...Array.from({ length: 8 }, (_, k) => at(ball(0.03 * sc, GOLD), Math.cos((k / 8) * Math.PI * 2 + 0.4) * 0.41 * sc, 0.085 * sc, Math.sin((k / 8) * Math.PI * 2 + 0.4) * 0.41 * sc)),
      ringAt(0.395 * sc, 0.018 * sc, 0.145 * sc, mat(0xd2a679)), at(box(0.1 * sc, 0.03 * sc, 0.36 * sc, mat(0x6a4220, 0x2a1408)), 0, 0.385 * sc, 0), ringAt(0.62 * sc, 0.014 * sc, 0.02 * sc, mat(0x5a3a1a, 0x2a1408)));
    add("flowers", ...Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4 + 0.2 + Math.PI / 8, l = mesh(new THREE.ConeGeometry(0.06 * sc, 0.22 * sc, 6), mat(0x2e9b4a, 0x0f4a1c)); l.position.set(Math.sin(a) * A.bodyW * 1.06 * sc, 0.06, Math.cos(a) * A.bodyD * 1.06 * sc); l.rotation.set(0.9 * Math.cos(a), 0, -0.9 * Math.sin(a)); return l; }));
    // Cara
    add("glasses", ...[-1, 1].flatMap((sd) => [at(box(0.012, 0.08, 0.008, glint.clone() as unknown as THREE.Material), sd * A.eyeDX * sc - 0.05, 0.05, -0.062).rotateZ(0.5), at(box(0.03, 0.05, 0.03, BLACK), sd * (A.eyeDX * sc + 0.165), 0, -0.02)]));
    add("shades", ...[-1, 1].flatMap((sd) => [at(box(0.012, 0.13, 0.006, glint), sd * A.eyeDX * sc - 0.07, 0.01, -0.072).rotateZ(0.55), at(box(0.012, 0.07, 0.006, glint), sd * A.eyeDX * sc - 0.02, -0.02, -0.072).rotateZ(0.55),
      at(box(0.31, 0.022, 0.05, mat(0xffc107, 0xaa7a00)), sd * A.eyeDX * sc, 0.105, -0.045)]));
    add("monocle", at(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.012, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.25, roughness: 0.05 })), A.eyeDX * sc, 0, -0.04),
      at(box(0.01, 0.08, 0.006, glint), A.eyeDX * sc - 0.05, 0.04, -0.062).rotateZ(0.5),
      ...Array.from({ length: 9 }, (_, k) => at(ball(0.018, GOLD), A.eyeDX * sc + 0.11 + Math.sin(k * 0.35) * 0.05, -0.2 - k * 0.075, -0.03)));
    const scan = box(0.03, 0.17, 0.01, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
    add("visor", at(scan, 0, 0, -0.075), at(box(A.eyeDX * 2 * sc + 0.4, 0.014, 0.012, new THREE.MeshBasicMaterial({ color: 0xd6fff0 })), 0, 0.105, -0.07), at(box(A.eyeDX * 2 * sc + 0.4, 0.014, 0.012, new THREE.MeshBasicMaterial({ color: 0xd6fff0 })), 0, -0.105, -0.07),
      ...[-1, 1].map((sd) => at(cyl(0.07, 0.07, 0.09, mat(0x8a96c8, 0x3a4470, { metalness: 0.6 })).rotateZ(Math.PI / 2), sd * (A.eyeDX * sc + 0.22), 0, -0.04)));
    anim.visor = (t) => { scan.position.x = Math.sin(t * 2.2) * (A.eyeDX * sc + 0.12); };
    add("domino", ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => at(ball(0.022, GOLD), sx * (A.eyeDX * sc + 0.24), sy * 0.075, -0.1)), ...[-1, 1].map((sd) => { const r = at(mesh(new THREE.TorusGeometry(0.1, 0.01, 6, 20), GOLD), sd * A.eyeDX * sc, 0, -0.115); r.scale.y = 0.85; return r; }));
    // Cuerpo
    add("bow", at(ball(0.085, DKRED), 0, 0, -0.02), ...[-1, 1].map((sd) => { const t = box(0.06, 0.2, 0.03, DKRED); t.position.set(sd * 0.06, -0.17, 0); t.rotation.z = sd * 0.3; return t; }),
      ...[[-0.15, 0.03], [0.14, -0.02], [-0.1, -0.04], [0.1, 0.04]].map(([x, y]) => at(ball(0.018, WHITE), x, y, -0.03)));
    add("tie", at(box(0.1 * sc, 0.1 * sc, 0.06, DKRED), 0, 0.02 * sc, -0.02), ...[0.2, 0.32, 0.44].map((y, k) => at(box((0.17 - k * 0.04) * sc, 0.025 * sc, 0.012, CREAM), 0, (-0.05 - (y - 0.2)) * sc, -0.07 + k * 0.012)), at(box(0.24 * sc, 0.025 * sc, 0.02, GOLD), 0, -0.2 * sc, -0.07));
    const sRing = (y: number, col: number) => { const r = mesh(new THREE.TorusGeometry(1, 0.03, 6, 40).rotateX(Math.PI / 2), mat(col, col)); r.scale.set((A.bodyW + 0.034) * sc, 1, (A.bodyD + 0.034) * sc); r.position.y = y; return r; };
    add("scarf", sRing(0.08, 0xfff3c4), sRing(-0.08, 0xfff3c4), at(ball(0.1 * sc, mat(0xff8a1a, 0xff5a00)), (A.bodyW - 0.12) * sc, 0, -(A.bodyD + 0.02) * sc)); // nudo encima de la cola
    const scarfTail = accessories.scarf?.children[1];
    scarfTail?.add(...[-0.06, -0.02, 0.02, 0.06].map((x) => at(box(0.025, 0.1, 0.04, mat(0xfff3c4, 0xb89a50)), x, -0.5, 0)), at(box(0.16, 0.02, 0.055, mat(0xfff3c4, 0xb89a50)), 0, -0.3, 0));
    add("medal", at(mesh(new THREE.TorusGeometry(0.17 * sc, 0.018, 8, 28), mat(0xb8860b, 0x805a00, { metalness: 0.7 })), 0, -0.12 * sc, -0.03), at(mesh(new THREE.TorusGeometry(0.11 * sc, 0.01, 6, 24), mat(0xb8860b, 0x805a00)), 0, -0.12 * sc, -0.03),
      at(box(0.03 * sc, 0.5 * sc, 0.012, WHITE), -0.12 * sc, 0.2 * sc, -0.02).rotateZ(0.35), at(box(0.03 * sc, 0.5 * sc, 0.012, WHITE), 0.12 * sc, 0.2 * sc, -0.02).rotateZ(-0.35));
    add("bellcollar", ...Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2 + 0.5; return at(ball(0.028 * sc, GOLD), Math.cos(a) * (A.bodyW + 0.02) * sc, 0.08 * sc, Math.sin(a) * (A.bodyD + 0.02) * sc); }), at(box(0.03 * sc, 0.1 * sc, 0.02, BLACK), 0, -0.12 * sc, -(A.bodyD + 0.1) * sc));
    add("backpack", at(box(0.34 * sc, 0.02, 0.014, mat(0x6a5000)), 0, -0.12 * sc, 0.16 * sc), at(ball(0.035 * sc, GOLD), 0.17 * sc, -0.12 * sc, 0.16 * sc), at(mesh(new THREE.TorusGeometry(0.07 * sc, 0.016, 6, 16, Math.PI), mat(0x102a80)), 0, 0.4 * sc, 0),
      ...[-1, 1].map((sd) => at(box(0.07 * sc, 0.62 * sc, 0.02, mat(0x102a80)), sd * 0.24 * sc, 0.0, -0.16 * sc)), at(ball(0.05 * sc, mat(0xff4d6d, 0xff2d55)), -0.28 * sc, -0.32 * sc, 0.1 * sc));
    add("jetpack", ...[-1, 1].flatMap((sd) => [ringAt(0.1 * sc, 0.02 * sc, -0.3 * sc, mat(0x8a96c8, 0x3a4470, { metalness: 0.7 })).translateX(sd * 0.2 * sc), at(ball(0.03 * sc, mat(0x35e0ff, 0x35e0ff)), sd * 0.2 * sc, 0.31 * sc, -0.1 * sc)]),
      at(box(0.46 * sc, 0.03 * sc, 0.05 * sc, mat(0xff4d6d, 0xff2d55)), 0, 0.03 * sc, -0.1 * sc));
    const wing2 = (sd: number) => { const w = new THREE.Group(); [[0.52, 42], [0.44, 20], [0.36, -2], [0.28, -22]].forEach(([len, deg]) => { const f = mesh(new THREE.SphereGeometry(1, 14, 6).scale(len * sc, 0.075 * sc, 0.025).translate(sd * len * sc, 0, 0), mat(0xdfe6ff, 0x8899cc)); f.rotation.z = sd * (deg * Math.PI) / 180; f.position.set(0, -0.1 * sc, 0.025); w.add(f); }); return w; };
    accessories.wings?.children[0].add(wing2(-1)); accessories.wings?.children[1].add(wing2(1));

    // ---- v1.0.7: 36 accesorios nuevos (12 de cabeza, 12 de cara y 12 de cuerpo)
    const rr = (w: number, h: number, d: number, m: THREE.Material, r = 0.03) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
    const fit = <T extends THREE.Object3D>(o: T) => { o.userData.fit = true; return o; }; // fitToBody() lo pega al contorno del cuerpo
    const R = 0.46 * sc; // radio de la cabeza donde se apoyan los sombreros (como el gorro de lana)
    const bigHat = (id: string, k = 1.45) => { accessories[id].scale.multiplyScalar(k); accessories[id].position.y -= 0.04; };
    const halfSph = (r: number, m: THREE.Material) => mesh(new THREE.SphereGeometry(r, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), m);
    const METAL = (c: number) => mat(c, 0x222233, { metalness: 0.8, roughness: 0.3 });
    // -- Cabeza
    set("hardhat", head(at(halfSph(R, mat(0xffc107, 0x7a5a00)), 0, 0, 0), at(cyl(R * 0.99, R * 1.18, 0.07, mat(0xc79000, 0x5a4000)), 0, 0.02, 0), at(box(0.1 * sc, 0.06, R * 1.8, mat(0xffa000, 0x6a4a00)), 0, R * 0.96, 0),
      at(cyl(0.07 * sc, 0.07 * sc, 0.07, METAL(0xc8d0e0)).rotateX(Math.PI / 2), 0, 0.2 * sc, -R * 0.97), at(ball(0.045 * sc, mat(0xffffff, 0xfff3b0)), 0, 0.2 * sc, -R * 1.03)));
    bigHat("hardhat");
    const brimCap = mesh(new THREE.CylinderGeometry(R * 0.95, R * 0.95, 0.045, 26, 1, false, Math.PI * 0.5, Math.PI), mat(0x103a9a, 0x081a4a)); brimCap.position.set(0, 0.02, -R * 0.55); brimCap.rotation.x = -0.18;
    set("basecap", head(at(halfSph(R, mat(0x1e63e6, 0x0a2a7a)), 0, 0, 0), brimCap, at(ball(0.05 * sc, mat(0xffffff, 0xaab4ff)), 0, R * 1.0, 0), at(mesh(new THREE.CircleGeometry(0.1 * sc, 18).rotateY(Math.PI), WHITE), 0, 0.2 * sc, -R * 0.99),
      ringAt(R * 1.0, 0.012, 0.01, mat(0xffffff, 0x99a0cc))));
    bigHat("basecap");
    set("beret", head(at(mesh(new THREE.SphereGeometry(R * 1.15, 26, 14).scale(1, 0.42, 1), mat(0xb71c1c, 0x5a0a0a, { roughness: 0.9 })), 0.06, 0.1, 0), at(cyl(0.025 * sc, 0.025 * sc, 0.09, mat(0x7a1010, 0x3a0808)), 0.06, 0.32 * sc, 0), ringAt(R * 0.96, 0.03, 0.03, mat(0x7a1010, 0x3a0808))));
    bigHat("beret", 1.4);
    set("strawhat", head(at(cyl(R * 1.75, R * 1.75, 0.04, mat(0xe8c26a, 0x6a5420, { roughness: 0.95 })), 0, 0.0, 0), at(cyl(R * 0.82, R * 0.9, 0.3 * sc, mat(0xe8c26a, 0x6a5420, { roughness: 0.95 })), 0, 0.15 * sc, 0), ringAt(R * 0.91, 0.035, 0.07, mat(0xd81e2c, 0x5a0710)),
      ringAt(R * 1.35, 0.012, 0.025, mat(0xc79a3a, 0x5a4010)), ringAt(R * 1.55, 0.012, 0.025, mat(0xc79a3a, 0x5a4010)), at(ball(0.045 * sc, mat(0xffffff, 0xfff3b0)), R * 0.9, 0.09, -0.02)));
    bigHat("strawhat", 1.3);
    const horn = (sd: number) => { const g = new THREE.Group(); const a = mesh(new THREE.ConeGeometry(0.075 * sc, 0.34 * sc, 12), mat(0xf3ecd2, 0x6a6244)); a.position.set(0, 0.17 * sc, 0); const b2 = mesh(new THREE.ConeGeometry(0.055 * sc, 0.26 * sc, 12), mat(0xf3ecd2, 0x6a6244)); b2.position.set(sd * 0.1 * sc, 0.38 * sc, 0); b2.rotation.z = -sd * 0.7; g.add(a, b2); g.position.set(sd * R * 0.98, 0.08, 0); g.rotation.z = -sd * 0.5; return g; };
    set("viking", head(at(halfSph(R, METAL(0xb8bfd0)), 0, 0, 0), ringAt(R * 1.0, 0.035, 0.02, METAL(0x8a96c8)), at(box(0.06 * sc, 0.3 * sc, 0.04, METAL(0x8a96c8)), 0, 0.15 * sc, -R * 0.99), horn(-1), horn(1),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => at(ball(0.022 * sc, GOLD), Math.cos((k / 8) * Math.PI * 2 + 0.3) * R * 1.0, 0.02, Math.sin((k / 8) * Math.PI * 2 + 0.3) * R * 1.0))));
    bigHat("viking");
    set("laurel", head(fit(ringAt(R * 1.0, 0.02, -0.08, mat(0x2e7d32, 0x0f3a12))), ...Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * Math.PI * 2; if (Math.abs(Math.sin(a - 0)) < 0.12 && Math.cos(a) < 0) return new THREE.Group(); const l = mesh(new THREE.SphereGeometry(1, 10, 6).scale(0.1 * sc, 0.022, 0.055 * sc), mat(0x43a047, 0x143a16)); l.position.set(Math.sin(a) * R * 1.02, -0.07 + (k % 2) * 0.03, Math.cos(a) * R * 1.02); l.rotation.y = a + Math.PI / 2; l.rotation.z = (k % 2 ? 1 : -1) * 0.35; return l; }),
      at(ball(0.05 * sc, GOLD), 0, -0.08, R * 1.02), at(box(0.04, 0.14, 0.02, GOLD), -0.04, -0.18, R * 1.02).rotateZ(0.3), at(box(0.04, 0.14, 0.02, GOLD), 0.04, -0.18, R * 1.02).rotateZ(-0.3)));
    bigHat("laurel", 1.45);
    const bearEar = (sd: number) => at(grp([0, 0, 0], at(ball(0.17 * sc, mat(0x8a5a2b, 0x3a2410)), 0, 0, 0), at(mesh(new THREE.SphereGeometry(0.1 * sc, 14, 10).scale(1, 1, 0.6), mat(0xe0b88a, 0x8a6a40)), 0, 0, -0.1 * sc)), sd * R * 0.8, 0.1 * sc, 0);
    const be1 = bearEar(-1), be2 = bearEar(1); be1.visible = be2.visible = true;
    set("bearears", head(be1, be2));
    bigHat("bearears", 1.4);
    const dhorn = (sd: number) => { const g = new THREE.Group(); const a = mesh(new THREE.ConeGeometry(0.09 * sc, 0.3 * sc, 14), mat(0xd81e2c, 0x6a0810, { metalness: 0.2, roughness: 0.3 })); a.position.y = 0.15 * sc; const b2 = mesh(new THREE.ConeGeometry(0.06 * sc, 0.22 * sc, 14), mat(0xd81e2c, 0x6a0810)); b2.position.set(-sd * 0.07 * sc, 0.34 * sc, 0); b2.rotation.z = sd * 0.8; g.add(a, b2); g.position.set(sd * R * 0.6, 0.02, 0); g.rotation.z = -sd * 0.25; return g; };
    const dh1 = dhorn(-1), dh2 = dhorn(1); dh1.visible = dh2.visible = true;
    set("devilhorns", head(dh1, dh2));
    bigHat("devilhorns", 1.4);
    const TR = R * 0.98, TY = -0.06, tz = (x: number) => -Math.sqrt(TR * TR - x * x); // sobre el aro: fitToBody los lleva con él
    const spike = (x: number, h: number) => at(mesh(new THREE.ConeGeometry(0.035 * sc, h * sc, 8).translate(0, (h / 2) * sc, 0), METAL(0xffd54a)), x * sc, TY, tz(x * sc)); // origen en la base: se ajusta a la altura del aro
    set("tiara", head(fit(at(mesh(new THREE.TorusGeometry(TR, 0.03, 8, 30, Math.PI * 1.1).rotateX(Math.PI / 2).rotateY(Math.PI * 1.05), METAL(0xffd54a)), 0, TY, 0)), spike(-0.3, 0.14), spike(-0.15, 0.22), spike(0, 0.3), spike(0.15, 0.22), spike(0.3, 0.14),
      at(mesh(new THREE.OctahedronGeometry(0.07 * sc).translate(0, 0.1 * sc, 0), mat(0xff6fb5, 0xff2d85)), 0, TY, tz(0) - 0.02), ...[-0.22, -0.075, 0.075, 0.22].map((x) => at(ball(0.025 * sc, WHITE), x * sc, TY, tz(x * sc) - 0.01))));
    bigHat("tiara", 1.45);
    const antenna = (sd: number) => { const g = new THREE.Group(); g.add(at(cyl(0.012, 0.012, 0.42 * sc, mat(0x9bd78a, 0x2a5a20)), 0, 0.21 * sc, 0), at(ball(0.07 * sc, mat(0x7dff6b, 0x3aff2a)), 0, 0.45 * sc, 0)); g.position.set(sd * R * 0.45, 0.0, 0); g.rotation.z = -sd * 0.35; g.visible = true; return g; };
    const an1 = antenna(-1), an2 = antenna(1);
    set("alienantenna", head(an1, an2));
    anim.alienantenna = (t, sp) => { an1.rotation.z = 0.35 + Math.sin(t * 3) * 0.12 + Math.min(sp / 40, 0.2); an2.rotation.z = -0.35 - Math.sin(t * 3 + 1) * 0.12 - Math.min(sp / 40, 0.2); };
    bigHat("alienantenna", 1.4);
    const tassel = new THREE.Group(); tassel.add(at(cyl(0.012, 0.012, 0.3 * sc, GOLD), 0, -0.15 * sc, 0), at(ball(0.04 * sc, GOLD), 0, -0.32 * sc, 0), at(cyl(0.04 * sc, 0.025 * sc, 0.1 * sc, GOLD), 0, -0.4 * sc, 0)); tassel.position.set(0.4 * sc, 0.28 * sc, 0.1 * sc);
    set("gradcap", head(at(cyl(R * 0.85, R * 0.9, 0.22 * sc, mat(0x16162e, 0x0a0a1c)), 0, 0.1 * sc, 0), at(box(R * 2.1, 0.045, R * 2.1, mat(0x1c1c3a, 0x0a0a20)), 0, 0.23 * sc, 0), at(ball(0.04 * sc, GOLD), 0, 0.26 * sc, 0), at(box(0.4 * sc, 0.012, 0.012, GOLD), 0.2 * sc, 0.255 * sc, 0), tassel));
    anim.gradcap = (t, sp) => { tassel.rotation.z = Math.sin(t * 4) * 0.12 + Math.min(sp / 30, 0.3); };
    bigHat("gradcap", 1.35);
    const flap = (sd: number) => at(mesh(new THREE.SphereGeometry(0.17 * sc, 14, 10).scale(0.6, 1.1, 1), mat(0x6a4220, 0x2a1408, { roughness: 0.9 })), sd * R * 1.1, -0.16 * sc, 0);
    set("pilotcap", head(at(halfSph(R, mat(0x7a4a20, 0x2a1408, { roughness: 0.85 })), 0, 0, 0), flap(-1), flap(1), ringAt(R * 1.0, 0.03, 0.01, mat(0x5a3a1a, 0x2a1408)),
      ...[-1, 1].map((sd) => at(mesh(new THREE.TorusGeometry(0.11 * sc, 0.028 * sc, 8, 20), METAL(0xc8d0e0)), sd * 0.17 * sc, 0.17 * sc, -R * 0.98)), ...[-1, 1].map((sd) => at(mesh(new THREE.CircleGeometry(0.1 * sc, 18).rotateY(Math.PI), new THREE.MeshStandardMaterial({ color: 0x35e0ff, transparent: true, opacity: 0.55, roughness: 0.1 })), sd * 0.17 * sc, 0.17 * sc, -R * 0.995))));
    bigHat("pilotcap", 1.4);
    // -- Cara (origen: centro de los ojos)
    const E = A.eyeDX * sc;
    set("aviators", face(...[-1, 1].flatMap((sd) => [at(mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.17, 0.19, 0.02), new THREE.MeshStandardMaterial({ color: 0x7a5a2a, transparent: true, opacity: 0.75, roughness: 0.1, metalness: 0.4 })), sd * E, -0.01, -0.07),
      at(mesh(new THREE.TorusGeometry(1, 0.018, 8, 28).scale(0.175, 0.195, 1), METAL(0xffd54a)), sd * E, -0.01, -0.065), at(box(0.01, 0.1, 0.006, glint), sd * E - 0.06, 0.04, -0.09).rotateZ(0.5)]),
      at(box(0.12, 0.02, 0.02, METAL(0xffd54a)), 0, 0.05, -0.065), at(box(0.12, 0.012, 0.02, METAL(0xffd54a)), 0, 0.1, -0.06)));
    set("goggles", face(...[-1, 1].flatMap((sd) => [at(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x35b6ff, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.2 })), sd * E, 0, -0.08), at(mesh(new THREE.TorusGeometry(0.15, 0.035, 10, 28), mat(0xff7a1a, 0x7a3000)), sd * E, 0, -0.1),
      at(box(0.01, 0.1, 0.006, glint), sd * E - 0.06, 0.04, -0.12).rotateZ(0.5)]), at(box(0.1, 0.07, 0.05, mat(0xff7a1a, 0x7a3000)), 0, 0, -0.09), at(box(0.2, 0.06, 0.03, mat(0x2a2a55, 0x14143a)), E + 0.27, 0, -0.01), at(box(0.2, 0.06, 0.03, mat(0x2a2a55, 0x14143a)), -E - 0.27, 0, -0.01)));
    const beardM = mat(0x6a4220, 0x2a1408, { roughness: 1 });
    set("beard", face(at(mesh(new THREE.SphereGeometry(1, 18, 12).scale(0.27, 0.13, 0.08), beardM), 0, -0.3, -0.06), at(mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.06, 0.16, 0.05), beardM), -0.3, -0.18, -0.045), at(mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.06, 0.16, 0.05), beardM), 0.3, -0.18, -0.045),
      at(mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.2, 0.05, 0.05), mat(0x7a5230, 0x3a2410, { roughness: 1 })), 0, -0.19, -0.09), at(mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.05, 0.08, 0.04), beardM), -0.1, -0.4, -0.05), at(mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.05, 0.08, 0.04), beardM), 0.1, -0.4, -0.05)));
    const brow = (sd: number) => { const b2 = rr(0.24, 0.07, 0.035, mat(0x14143a, 0x0a0a20), 0.02); b2.position.set(sd * E, 0.17, -0.06); b2.rotation.z = -sd * 0.28; return b2; };
    const br1 = brow(-1), br2 = brow(1); set("eyebrows", face(br1, br2));
    anim.eyebrows = (t) => { const k = Math.max(0, Math.sin(t * 1.7) - 0.75) * 0.12; br1.position.y = br2.position.y = 0.17 + k; };
    set("eyepatch", face(at(mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.17, 0.15, 0.03), mat(0x14143a, 0x0a0a20)), -E, 0, -0.07), at(box(0.75, 0.025, 0.012, mat(0x14143a, 0x0a0a20)), 0, 0.09, -0.04).rotateZ(-0.22), at(ball(0.02, WHITE), -E - 0.05, 0.03, -0.1), at(ball(0.012, WHITE), -E + 0.03, -0.03, -0.1)));
    const maskM = mat(0x1c1c3a, 0x0a0a20, { roughness: 0.95 });
    set("ninjamask", face(at(mesh(new THREE.SphereGeometry(1, 22, 14).scale(0.5, 0.15, 0.07), maskM), 0, -0.17, -0.06), at(box(0.8, 0.03, 0.03, mat(0xd81e2c, 0x5a0710)), 0, -0.04, -0.075), at(box(0.1, 0.2, 0.02, maskM), 0.42, -0.15, 0.0).rotateZ(-0.4), at(box(0.1, 0.2, 0.02, maskM), -0.42, -0.15, 0.0).rotateZ(0.4)));
    const half = (sd: number) => [at(mesh(new THREE.CircleGeometry(0.14, 24, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: 0xaee8ff, transparent: true, opacity: 0.4, roughness: 0.05, side: THREE.DoubleSide })), sd * E, 0.02, -0.07),
      at(mesh(new THREE.TorusGeometry(0.14, 0.014, 6, 24, Math.PI).rotateZ(Math.PI), METAL(0xc8d0e0)), sd * E, 0.02, -0.07), at(box(0.28, 0.014, 0.014, METAL(0xc8d0e0)), sd * E, 0.02, -0.07)];
    set("halfmoon", face(...half(-1), ...half(1), at(box(0.1, 0.014, 0.014, METAL(0xc8d0e0)), 0, 0.02, -0.07)));
    const blushM = new THREE.MeshBasicMaterial({ color: 0xff6fa8, transparent: true, opacity: 0.6 });
    set("blush", face(...[-1, 1].flatMap((sd) => [at(mesh(new THREE.CircleGeometry(0.1, 20).scale(1.2, 0.8, 1).rotateY(Math.PI), blushM), sd * 0.33, -0.14, 0.0),
      ...[-0.04, 0, 0.04].map((o) => at(box(0.012, 0.06, 0.006, new THREE.MeshBasicMaterial({ color: 0xffd0e4 })), sd * 0.33 + o, -0.14, -0.006).rotateZ(0.5))])));
    const bandM = mat(0xf0c9a0, 0x8a6a40);
    set("bandage", face(at(rr(0.3, 0.09, 0.03, bandM, 0.04), 0.32, -0.15, -0.05).rotateZ(0.6), at(rr(0.3, 0.09, 0.03, bandM, 0.04), 0.32, -0.15, -0.052).rotateZ(-0.6), at(box(0.1, 0.1, 0.034, mat(0xfff3e0, 0xb8a888)), 0.32, -0.15, -0.058),
      ...[-0.05, 0.05].map((d) => at(ball(0.012, mat(0xc89a70)), 0.32 + d, -0.15 + d * 0.3, -0.077))));
    set("clownnose", face(at(ball(0.085, mat(0xe53935, 0xaa1010, { roughness: 0.3 })), 0, -0.1, -0.09), at(ball(0.022, mat(0xffffff, 0xffffff)), -0.03, -0.07, -0.16)));
    const fr = [[-0.42, -0.1], [-0.36, -0.15], [-0.3, -0.09], [-0.25, -0.15], [-0.2, -0.1], [0.2, -0.1], [0.25, -0.15], [0.3, -0.09], [0.36, -0.15], [0.42, -0.1], [-0.07, -0.08], [0.07, -0.08]];
    set("freckles", face(...fr.map(([x, y], k) => at(mesh(new THREE.CircleGeometry(0.024 + (k % 3) * 0.006, 10).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0xff9a52 })), x, y, 0.0))));
    set("vrheadset", face(at(rr(0.92, 0.34, 0.16, mat(0xf2f4ff, 0x9aa0cc, { roughness: 0.35 }), 0.07), 0, 0, -0.08), at(rr(0.8, 0.24, 0.03, mat(0x0b0e2e, 0x05061c, { roughness: 0.2, metalness: 0.3 }), 0.05), 0, 0, -0.165), at(box(0.7, 0.02, 0.01, new THREE.MeshBasicMaterial({ color: 0x35e0ff })), 0, 0.09, -0.185), at(box(0.7, 0.02, 0.01, new THREE.MeshBasicMaterial({ color: 0xff6fd8 })), 0, -0.09, -0.185),
      at(ball(0.025, mat(0x7dff6b, 0x3aff2a)), 0.38, 0.13, -0.16), at(box(0.08, 0.2, 0.1, mat(0xf2f4ff, 0x9aa0cc)), 0.5, 0, 0), at(box(0.08, 0.2, 0.1, mat(0xf2f4ff, 0x9aa0cc)), -0.5, 0, 0)));
    // -- Cuerpo (origen: pecho)
    const bw = (A.bodyW + 0.03) * sc, bd = (A.bodyD + 0.03) * sc, ZF = -(A.bodyD + 0.07) * sc; // frente del torso (pegado al cuerpo; antes flotaba más adelante)
    const bodyRing = (y: number, tube: number, m: THREE.Material, k = 1) => { const t = mesh(new THREE.TorusGeometry(1, tube, 8, 44).rotateX(Math.PI / 2), m); t.scale.set(bw * k, 1, bd * k); t.position.y = y; return t; };
    // Faja de ropa (chaleco, bata, esmoquin, armadura): fina y alta como el cinturón; fitToBody la pega al contorno, por debajo de los brazos
    const bodyBand = (y: number, h: number, m: THREE.Material) => { const t = mesh(new THREE.TorusGeometry(1, 0.05, 8, 44).rotateX(Math.PI / 2).scale(1, h / 0.05, 1), m); t.scale.set(bw, 1, bd); t.position.y = y; return t; };
    const WH = mat(0xf4f6ff, 0x9aa0cc, { roughness: 0.8 });
    set("labcoat", grp([0, A.chestY - 0.1, 0], bodyBand(-0.1, 0.15, WH), at(box(0.2, 0.42, 0.03, WH), -0.15, -0.02, ZF + 0.0).rotateZ(0.12), at(box(0.2, 0.42, 0.03, WH), 0.15, -0.02, ZF + 0.0).rotateZ(-0.12), at(box(0.14, 0.12, 0.025, mat(0xe8ecff)), 0.2, -0.1, ZF - 0.025),
      at(box(0.015, 0.1, 0.012, mat(0x2f6bff, 0x102a80)), 0.21, -0.06, ZF - 0.04), at(ball(0.025, mat(0xc8d0e0)), 0, -0.05, ZF - 0.02), at(ball(0.025, mat(0xc8d0e0)), 0, -0.2, ZF - 0.02)));
    set("vest", grp([0, A.chestY - 0.12, 0], bodyBand(-0.07, 0.13, mat(0x1b3a6b, 0x0a1a3a)), at(box(0.24, 0.4, 0.03, mat(0x234a85, 0x0a1a3a)), -0.15, -0.02, ZF).rotateZ(0.1), at(box(0.24, 0.4, 0.03, mat(0x234a85, 0x0a1a3a)), 0.15, -0.02, ZF).rotateZ(-0.1),
      ...[0.06, -0.04, -0.14].map((y) => at(ball(0.025, GOLD), 0.03, y, ZF - 0.03)), at(box(0.1, 0.012, 0.012, GOLD), -0.17, 0.1, ZF - 0.025)));
    const leiCols = [0xff5fa8, 0xffd54a, 0xffffff, 0xff8a5f, 0xc58bff, 0xff4d6d];
    set("lei", grp([0, A.chestY - 0.05, 0], bodyRing(0.0, 0.015, mat(0x2e9b4a, 0x0f4a1c)), ...Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2, c = leiCols[k % 6]; const f = new THREE.Group(); f.add(ball(0.065 * sc, mat(c, c)), at(ball(0.03 * sc, GOLD), 0, 0.05 * sc, 0)); f.position.set(Math.sin(a) * bw, -0.03, Math.cos(a) * bd); return f; })));
    set("champbelt", grp([0, A.chestY - 0.32, 0], bodyRing(0, 0.07, mat(0x1c1c2a, 0x0a0a12)), at(cyl(0.2 * sc, 0.2 * sc, 0.05, METAL(0xffd54a)).rotateX(Math.PI / 2), 0, 0, ZF + 0.12), at(cyl(0.13 * sc, 0.13 * sc, 0.03, mat(0xb8860b, 0x805a00)).rotateX(Math.PI / 2), 0, 0, ZF + 0.098), at(mesh(new THREE.OctahedronGeometry(0.07 * sc), mat(0xff3b6b, 0xff3b6b)), 0, 0, ZF + 0.075),
      ...[-1, 1].flatMap((sd) => [at(ball(0.04 * sc, GOLD), sd * 0.3 * sc, 0, ZF + 0.2), at(ball(0.04 * sc, GOLD), sd * 0.46 * sc, 0, ZF + 0.32)])));
    // Armadura: peto (placa con arista central, gema y remaches), faja metálica con bordes dorados y espaldar
    const steel = METAL(0xaab4c8), steel2 = METAL(0xc8d0e0);
    set("armor", grp([0, A.chestY - 0.08, 0], bodyBand(-0.14, 0.13, steel),
      at(rr(0.72 * sc, 0.3, 0.06, steel2, 0.06), 0, -0.14, ZF - 0.01), at(box(0.72 * sc, 0.025, 0.02, GOLD), 0, 0.0, ZF - 0.04), at(box(0.72 * sc, 0.025, 0.02, GOLD), 0, -0.28, ZF - 0.04), at(box(0.04, 0.26, 0.04, steel), 0, -0.14, ZF - 0.04), at(rr(0.5 * sc, 0.34, 0.05, steel2, 0.05), 0, -0.12, -ZF - 0.05),
      at(mesh(new THREE.OctahedronGeometry(0.08 * sc), mat(0x2f6bff, 0x102a80)), 0, -0.08, ZF - 0.07), ...[-1, 1].flatMap((sd) => [at(ball(0.022, GOLD), sd * 0.24 * sc, -0.05, ZF - 0.04), at(ball(0.022, GOLD), sd * 0.24 * sc, -0.23, ZF - 0.04)])));
    const balloon = (x: number, y: number, c: number) => { const g = new THREE.Group(); const b2 = mesh(new THREE.SphereGeometry(0.19, 20, 14).scale(1, 1.2, 1), mat(c, c, { roughness: 0.2 })); b2.position.y = 0.85 + y; g.add(b2, at(cyl(0.004, 0.004, 0.85 + y, mat(0xdddddd)), 0, (0.85 + y) / 2, 0), at(mesh(new THREE.ConeGeometry(0.03, 0.05, 8).rotateX(Math.PI), mat(c, c)), 0, 0.66 + y, 0)); g.position.set(x, 0, 0); return g; };
    const bl = [balloon(-0.22, 0.05, 0xff4d6d), balloon(0.0, 0.2, 0x35b6ff), balloon(0.22, 0.0, 0xffd54a)];
    set("balloons", grp([0, A.chestY + 0.15, (A.bodyD + 0.1) * sc], ...bl));
    anim.balloons = (t, sp) => bl.forEach((b2, k) => { b2.rotation.z = Math.sin(t * 2 + k * 1.7) * 0.08; b2.rotation.x = 0.15 + Math.min(sp / 30, 0.3); });
    set("parachute", grp([0, A.chestY + 0.2, (A.bodyD + 0.2) * sc], at(rr(0.6 * sc, 0.8, 0.28 * sc, mat(0xff8a1a, 0x7a3a00), 0.07), 0, 0, 0), at(rr(0.5 * sc, 0.22, 0.1 * sc, mat(0x2e7d32, 0x0f3a12), 0.04), 0, -0.18, 0.18 * sc), at(box(0.5 * sc, 0.03, 0.03, mat(0x16162e)), 0, 0.2, 0.14 * sc),
      ...[-1, 1].map((sd) => at(box(0.07 * sc, 0.62, 0.03, mat(0xd81e2c, 0x5a0710)), sd * 0.2 * sc, 0.0, -0.17 * sc)), ...[-1, 1].map((sd) => at(box(0.07 * sc, 0.5, 0.025, mat(0xd81e2c, 0x5a0710)), sd * 0.2 * sc, -0.12, -(A.bodyD + 0.2) * sc + ZF * -1 * 0 + 0.0))));
    const gold1 = mat(0xe07a1f, 0x6a3000);
    set("guitar", grp([0, A.chestY + 0.15, (A.bodyD + 0.12) * sc], at(mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.28 * sc, 0.34 * sc, 0.08), gold1), 0, -0.1, 0).rotateZ(0.3), at(mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.2 * sc, 0.22 * sc, 0.08), gold1), 0.07, 0.2, 0).rotateZ(0.3),
      at(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20).rotateX(Math.PI / 2), mat(0x1a1a2a)), -0.03, -0.1, 0.07), at(box(0.07, 0.62, 0.04, mat(0x5a3a1a, 0x2a1408)), 0.2, 0.5, 0).rotateZ(0.3), at(box(0.1, 0.14, 0.04, mat(0x2a1a0a)), 0.37, 0.86, 0).rotateZ(0.3),
      ...[0, 1, 2].map((k) => at(box(0.008, 0.8, 0.006, mat(0xdddddd, 0x888888)), 0.14 + (k - 1) * 0.012, 0.36, 0.05).rotateZ(0.3))));
    const ponchoM = mat(0xe07a1f, 0x6a3000, { roughness: 0.95, side: THREE.DoubleSide });
    set("poncho", grp([0, A.chestY - 0.05, 0], at(mesh(new THREE.CylinderGeometry(bw * 0.92, bw * 1.5, 0.52, 28, 1, true), ponchoM), 0, -0.1, 0), ringAt(bw * 1.12, 0.028, 0.02, mat(0xffe08a, 0x8a6a20)), ringAt(bw * 1.3, 0.028, -0.15, mat(0x2f6bff, 0x102a80)), ringAt(bw * 1.45, 0.03, -0.3, mat(0xffe08a, 0x8a6a20)),
      ...Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return at(box(0.02, 0.1, 0.02, mat(0xffe08a, 0x8a6a20)), Math.sin(a) * bw * 1.5, -0.36, Math.cos(a) * bd * 1.5 / 1.0); })));
    const tailG = new THREE.Group(); tailG.add(at(mesh(new THREE.SphereGeometry(1, 18, 12).scale(0.14 * sc, 0.4 * sc, 0.14 * sc), mat(0xe8651a, 0x6a2a00, { roughness: 1 })), 0, 0.3 * sc, 0), at(mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.1 * sc, 0.14 * sc, 0.1 * sc), mat(0xfff3e8, 0x8a8068, { roughness: 1 })), 0, 0.68 * sc, 0)); tailG.rotation.z = -0.3;
    set("foxtail", grp([0, A.chestY - 0.4, (A.bodyD + 0.05) * sc], tailG));
    anim.foxtail = (t, sp) => { tailG.rotation.z = -0.3 + Math.sin(t * 4) * 0.25; tailG.rotation.x = 0.25 + Math.min(sp / 30, 0.4); };
    // Audífonos al cuello: aro por detrás (abierto adelante) y copas en las esquinas delanteras, sin tocar los brazos
    const npx = bw * 0.95, npz = bd * 0.95, npCup = (sd: number) => { const g = new THREE.Group(), a0 = Math.atan2(-npz * 0.588, sd * npx * 0.809);
      g.add(at(cyl(0.14 * sc, 0.14 * sc, 0.11 * sc, mat(0x1c1c3a, 0x0a0a20)).rotateZ(Math.PI / 2), 0.07 * sc, 0, 0), at(cyl(0.09 * sc, 0.09 * sc, 0.03, new THREE.MeshBasicMaterial({ color: 0xff6fd8 })).rotateZ(Math.PI / 2), 0.14 * sc, 0, 0));
      g.position.set(sd * npx * 0.809, -0.02, -npz * 0.588); g.rotation.y = -a0; return g; };
    set("neckphones", grp([0, A.chestY - 0.03, 0], (() => { const n = mesh(new THREE.TorusGeometry(1, 0.03, 8, 40, Math.PI * 1.4).rotateX(Math.PI / 2).rotateY(Math.PI * 0.2), mat(0x2a2a55, 0x14143a)); n.scale.set(npx, 1, npz); return n; })(), npCup(-1), npCup(1)));
    set("tuxedo", grp([0, A.chestY - 0.12, 0], bodyBand(-0.07, 0.13, mat(0x14143a, 0x0a0a20)), at(box(0.2, 0.4, 0.03, mat(0xf8f9ff, 0xa0a4cc)), 0, -0.03, ZF), at(box(0.12, 0.42, 0.03, mat(0x0b0b1c)), -0.17, -0.02, ZF - 0.01).rotateZ(0.12), at(box(0.12, 0.42, 0.03, mat(0x0b0b1c)), 0.17, -0.02, ZF - 0.01).rotateZ(-0.12),
      at(ball(0.04, mat(0xd81e2c, 0xaa1010)), 0, 0.15, ZF - 0.03), ...[0.08, -0.04, -0.16].map((y) => at(ball(0.022, GOLD), 0, y, ZF - 0.03))));
    // ---- Regalo de Navidad (v1.1.0): taza de chocolate y barba de Papá Noel (exclusivos del paquete)
    const mugRed = mat(0xc8202e, 0x4a0710, { roughness: 0.45 }), cocoaM = mat(0x4a2a14, 0x1a0c04, { roughness: 0.9 }), marsh = mat(0xfff4e8, 0xa09080, { roughness: 1 });
    const wisps = [0, 1, 2].map(() => ball(0.06 * sc, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false })));
    set("cocoamug", head(
      at(cyl(0.2 * sc, 0.17 * sc, 0.34 * sc, mugRed), 0, 0.17 * sc, 0),
      at(cyl(0.205 * sc, 0.2 * sc, 0.05 * sc, mat(0xfff4e8, 0x8a7a6a)), 0, 0.2 * sc, 0),
      at(cyl(0.18 * sc, 0.18 * sc, 0.02 * sc, cocoaM), 0, 0.335 * sc, 0),
      at(mesh(new THREE.TorusGeometry(0.1 * sc, 0.03 * sc, 8, 18, Math.PI).rotateZ(-Math.PI / 2), mugRed), 0.19 * sc, 0.17 * sc, 0),
      at(rr(0.08 * sc, 0.07 * sc, 0.08 * sc, marsh, 0.025), -0.06 * sc, 0.37 * sc, 0.02 * sc), at(rr(0.07 * sc, 0.06 * sc, 0.07 * sc, marsh, 0.02), 0.05 * sc, 0.365 * sc, -0.05 * sc), at(rr(0.06 * sc, 0.06 * sc, 0.06 * sc, marsh, 0.02), 0.04 * sc, 0.37 * sc, 0.06 * sc),
      ...wisps));
    bigHat("cocoamug", 1.25);
    anim.cocoamug = (t) => wisps.forEach((w, i) => { const k = (t * 0.35 + i / 3) % 1; w.position.set(Math.sin(t * 2 + i * 2) * 0.05 * sc, (0.45 + k * 0.5) * sc, 0); (w.material as THREE.MeshBasicMaterial).opacity = 0.4 * Math.sin(k * Math.PI); w.scale.setScalar(0.6 + k); });
    const snowFur = mat(0xf6f8ff, 0x6a7090, { roughness: 1 }), fluff = (rx: number, ry: number, x: number, y: number, z = -0.07) => at(mesh(new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, 0.09), snowFur), x, y, z);
    set("santabeard", face(
      ...[-0.32, -0.16, 0, 0.16, 0.32].map((x, i) => fluff(0.1, 0.1, x, -0.3 - (i % 2) * 0.02)),
      ...[-0.22, -0.08, 0.08, 0.22].map((x) => fluff(0.1, 0.1, x, -0.43, -0.065)),
      fluff(0.09, 0.09, 0, -0.54, -0.06), fluff(0.07, 0.16, -0.36, -0.16, -0.05), fluff(0.07, 0.16, 0.36, -0.16, -0.05),
      at(mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.17, 0.06, 0.07), snowFur), -0.11, -0.17, -0.09).rotateZ(0.28), at(mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.17, 0.06, 0.07), snowFur), 0.11, -0.17, -0.09).rotateZ(-0.28)));
    // Patillas: las gafas llegan hasta los lados de la cabeza y siguen hacia atrás (antes eran solo un frente flotando)
    const hFace = hullAt?.(A.faceY, 0.05);
    const sideX = ((hFace ? hFace[0] : 0.76) + 0.02) / A.sc, frontZ = (-((hFace ? hFace[(HULL_BINS * 3) / 4] : 0.47) + 0.015) - A.faceZ) / A.sc;
    const temples = (id: string, m: THREE.Material, y = 0.02, x0 = 0.28) => add(id, ...[-1, 1].flatMap((sd) => [
      at(box(sideX - x0, 0.03, 0.025, m), sd * (x0 + sideX) / 2, y, frontZ - 0.005),
      at(box(0.03, 0.03, 0.42, m), sd * sideX, y, frontZ + 0.2),
      at(ball(0.022, m), sd * sideX, y, frontZ)]));
    temples("glasses", BLACK); temples("shades", BLACK, 0.04); temples("heartglasses", pinkM, 0.03); temples("starshades", yellowM, 0.05); temples("glasses3d", cardM, 0.06, 0.4);
    temples("aviators", mat(0xc8a040, 0x6a5010, { metalness: 0.7, roughness: 0.3 }));
    fitToBody();
    applyWorn();
  }

  /** Ajusta los aros (cuellos, cinturones, bufanda, luces…) al contorno real del cuerpo en vez de a una elipse:
   *  el cuerpo es una caja redondeada y una elipse se le mete en las esquinas. También mueve lo que va colgado del aro. */
  function fitToBody() {
    if (!hullAt) return;
    const rel = (o: THREE.Object3D, withScale = true) => { // matriz del objeto relativa a `body`
      const m = new THREE.Matrix4(), t = new THREE.Matrix4();
      for (let n: THREE.Object3D | null = o; n && n !== body; n = n.parent) {
        n.updateMatrix();
        t.copy(n.matrix);
        if (n === o && !withScale) t.compose(n.position, n.quaternion, new THREE.Vector3(1, 1, 1));
        m.premultiply(t);
      }
      return m;
    };
    const hullR = (h: Float32Array, a: number) => { const f = ((a / (Math.PI * 2)) + 1) * HULL_BINS, b0 = Math.floor(f) % HULL_BINS, b1 = (b0 + 1) % HULL_BINS, k = f - Math.floor(f); return h[b0] * (1 - k) + h[b1] * k; };
    const v = new THREE.Vector3(), c = new THREE.Vector3();
    for (const acc of Object.values(accessories)) {
      const rings: { r: THREE.Mesh; sx: number; sz: number; gap: number; g0: number }[] = [];
      acc.traverse((o) => {
        const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry & { parameters?: { radius?: number } };
        if (!g || g.type !== "TorusGeometry" || (g.parameters?.radius !== 1 && !o.userData.fit)) return;
        g.computeBoundingBox(); if (g.boundingBox!.max.y - g.boundingBox!.min.y > 0.4) return; // solo aros horizontales
        rings.push({ r: o as THREE.Mesh, sx: o.scale.x, sz: o.scale.z, gap: 0, g0: g.parameters?.radius ?? 1 });
      });
      if (!rings.length) continue;
      const M = rel(rings[0].r); c.set(0, 0, 0).applyMatrix4(M);
      const center = { x: c.x, z: c.z };
      for (const ring of rings) {
        const r = ring.r;
        const Ms = rel(r), Mn = rel(r, false), inv = Mn.clone().invert(), pa = r.geometry.attributes.position;
        c.set(0, 0, 0).applyMatrix4(Ms);
        // el aro viejo quedaba aplastado de lado por su escala: se mantiene ese grosor
        const k = Math.min(1, (ring.sx + ring.sz) / 2), g0 = (r.geometry as THREE.BufferGeometry & { parameters: { radius: number } }).parameters.radius;
        let tube = 0; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); tube = Math.max(tube, Math.hypot(v.x, v.z) - g0); }
        const tubeW = tube * k * new THREE.Vector3().setFromMatrixScale(Mn).x;
        r.geometry.computeBoundingBox(); const bb = r.geometry.boundingBox!, halfH = ((bb.max.y - bb.min.y) / 2) * new THREE.Vector3().setFromMatrixScale(Mn).y;
        const h = hullAt(c.y, Math.max(tubeW, halfH) + 0.04); if (!h) continue; // toda la altura de la faja: si no, las esquinas asomaban por encima
        ring.gap = tubeW + 0.012;
        const out = new Float32Array(pa.count * 3);
        for (let i = 0; i < pa.count; i++) {
          v.fromBufferAttribute(pa, i);
          const cl = new THREE.Vector3(v.x, 0, v.z).setLength(g0), off = v.clone().sub(cl).multiply(new THREE.Vector3(k, 1, k));
          const P = cl.clone().applyMatrix4(Ms), a = Math.atan2(P.z - center.z, P.x - center.x), R = hullR(h, a) + tubeW + 0.012;
          const D = off.applyMatrix3(new THREE.Matrix3().setFromMatrix4(Mn));
          const W = new THREE.Vector3(center.x + Math.cos(a) * R, P.y, center.z + Math.sin(a) * R).add(D).applyMatrix4(inv);
          out[i * 3] = W.x; out[i * 3 + 1] = W.y; out[i * 3 + 2] = W.z;
        }
        r.geometry = r.geometry.clone(); r.geometry.setAttribute("position", new THREE.BufferAttribute(out, 3)); r.geometry.computeVertexNormals(); r.geometry.computeBoundingSphere();
        r.scale.set(1, 1, 1);
      }
      // lo que cuelga del aro (flores, focos, broches…): se mueve hacia fuera o dentro igual que su aro
      const { sx, sz, gap, g0 } = rings[0], s0 = acc.scale.x, Macc = rel(acc);
      for (const ch of acc.children) {
        if (rings.some((x) => x.r === ch)) continue;
        const x = ch.position.x, z = ch.position.z, rr = Math.hypot(x, z); if (rr < 0.05) continue;
        const a0 = Math.atan2(z, x), ell = g0 / Math.hypot(Math.cos(a0) / sx, Math.sin(a0) / sz); // radio de la elipse vieja en ese ángulo
        if (Math.abs(rr - ell) > ell * 0.35) continue;
        const P = ch.position.clone().applyMatrix4(Macc), h = hullAt(P.y, 0.06); if (!h) continue;
        const newR = (hullR(h, Math.atan2(P.z - center.z, P.x - center.x)) + gap) / s0 + (rr - ell);
        ch.position.x = Math.cos(a0) * newR; ch.position.z = Math.sin(a0) * newR;
      }
    }
  }
  function applyWorn() {
    for (const [id, o] of Object.entries(accessories)) o.visible = worn.includes(id);
    // con sombrero cerrado la antena se esconde debajo (antes lo atravesaba)
    antennaBone?.scale.setScalar(worn.some((id) => HIDES_ANTENNA.has(id)) ? 0.001 : 1);
    // con barba, el aro del casco espacial la cortaba y el moño quedaba tapado: se quita el aro y el moño baja
    const beard = worn.includes("beard") || worn.includes("santabeard");
    for (const o of helmetRim) o.visible = !beard;
    if (accessories.bow) accessories.bow.position.y = bowY - (beard ? 0.2 : 0);
  }
  rebuildAccessories();

  // ---------- Movimiento
  let blink = 2;
  let skinHue = 0, cycle = false, metal = false, finish = "";
  return {
    group: hero,
    /** Herramienta de iconos: deja visible solo ese accesorio (null = todo como estaba). */
    solo(id: string | null, withHero = false) {
      const acc = Object.values(accessories);
      for (const c of body.children) c.visible = id ? (acc.includes(c) ? c === accessories[id] : withHero) : acc.includes(c) ? worn.includes(Object.keys(accessories).find((k) => accessories[k] === c) ?? "") : true;
    },
    /** Herramienta de iconos: centro y tamaño del accesorio en el mundo. */
    box(id: string) { const b = new THREE.Box3().setFromObject(accessories[id]), c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()); return { c: [c.x, c.y, c.z], s: [z.x, z.y, z.z] }; },
    /** Dónde salen las chispas. */
    headWorld(out: THREE.Vector3) { return out.set(hero.position.x, 1.8 + hero.position.y, 0); },
    /** Se pone lo que lleva el jugador. `hue` y `trail` los usa el que llama (cuerpo y estela). */
    dress(ids: string[]) {
      worn = ids;
      applyWorn();
      aura.set(ids.map((id) => ITEMS.find((i) => i.id === id)).find((i) => i?.slot === "aura")?.aura ?? null);
      const skin = ids.map((id) => ITEMS.find((i) => i.id === id)).find((i) => i?.slot === "skin");
      skinHue = ((skin?.hue ?? 0) * Math.PI) / 180;
      cycle = skin?.finish === "cycle";
      finish = skin?.finish ?? "";
      SAT.value = finish === "metal" ? 0.12 : finish === "dark" ? 0.25 : finish === "dev" ? 0.8 : finish === "pearl" ? 0.2 : skin?.sat ?? 1;
      BRIGHT.value = finish === "dark" ? 0.2 : finish === "dev" ? 0.26 : finish === "pearl" ? 1.4 : skin?.bright ?? 1;
      glowOn = finish === "dark" || finish === "dev";
      metal = skin?.finish === "metal"; bodyMat?.setMetal(metal || finish === "dark");
    },
    update(s: HeroState) {
      const swing = Math.sin(s.T * 1.6) * 0.8;
      const hasModel = !!modelBase;
      // piernas y brazos
      legL.rotation.x = swing * (hasModel ? 0.55 : 1);
      legR.rotation.x = -swing * (hasModel ? 0.55 : 1);
      armL.rotation.x = -swing * (hasModel ? 0.5 : 0.9);
      armR.rotation.x = swing * (hasModel ? 0.5 : 0.9);
      if (s.celebrate > 0) { const w = Math.sin(s.time * 18) * 0.4; armL.rotation.x = armR.rotation.x = -0.4 + w; }

      const air = Math.abs(Math.sin(s.jump * Math.PI)) * 1.6 + s.hop * 0.25;
      hero.position.y = air + (s.reduce ? 0 : Math.abs(Math.sin(s.T * 1.6)) * 0.08);
      // estirar al saltar, aplastar al caer
      const stretch = 1 + (s.jump > 0.5 ? 0.14 : s.jump > 0 ? -0.1 : 0) * Math.min(1, s.jump * 2);
      hero.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
      hero.rotation.y = s.celebrate > 0 ? s.celebrate * Math.PI * 4 : 0;
      hero.position.x = (s.x ?? 0) + (Math.random() - 0.5) * s.shake * 0.25;
      // inclinación: se echa hacia adelante al correr rápido y se balancea al pisar
      body.rotation.x = -Math.min(s.speed / 60, 0.22);
      body.rotation.z = s.reduce ? 0 : Math.sin(s.T * 1.6) * 0.04;

      // cara
      blink -= s.dt;
      const closed = blink < 0.12 && blink > 0;
      if (blink <= 0) blink = 2 + Math.random() * 2.5;
      if (lids) lids.scale.y = closed || s.sad > 0.5 ? 1 : 0.001;
      if (bulbGlow) { const k = 0.18 + Math.sin(s.time * 4) * 0.07 + Math.min(s.boost, 1) * 0.5; (bulbGlow.material as THREE.MeshBasicMaterial).opacity = k; bulbGlow.scale.setScalar(1 + k * 0.6); }
      if (antennaBone && !s.reduce) { antennaBone.rotation.z = Math.sin(s.T * 1.6 + 0.6) * 0.12; antennaBone.rotation.x = -Math.min(s.speed / 40, 0.25) + Math.sin(s.T * 3.2) * 0.05; } // la antena se balancea al correr
      if (!hasModel) {
        antenna.rotation.z = Math.sin(s.time * 5) * 0.25 + swing * 0.15;
        (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + Math.sin(s.time * 6) * 0.3 + s.boost;
        sEyeL.scale.y = sEyeR.scale.y = closed ? 0.1 : s.sad > 0 ? 0.6 : 1;
        sMouth.scale.set(s.sad > 0 ? 0.6 : 1 + s.boost * 0.8, s.sad > 0 ? 1 : 1 + s.boost * 3, 1);
      }
      // destello rojo al fallar (el color verde gira hasta el rojo)
      HUE.value = (finish === "pearl" ? s.time * 0.45 : cycle ? s.time * 1.4 : skinHue) + s.flash * -2.6;
      if (bodyMaterial) { // obsidiana y desarrollador: brillo propio que late
        const m = bodyMaterial;
        if (glowOn) { if (m.emissiveMap) m.needsUpdate = true; m.emissive.set(finish === "dev" ? 0x00ff9c : 0x17ff93); m.emissiveMap = null; m.emissiveIntensity = (finish === "dev" ? 0.4 : 0.1) + Math.sin(s.time * 3) * 0.06; }
        else if (!metal && m.emissiveMap === null) { m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.28; m.needsUpdate = true; }
      }
      // accesorios con vida propia
      for (const id of worn) anim[id]?.(s.time, s.speed);
      aura.update(s.time, s.reduce);
    },
  };
}
