// Atlas: el mapa 3D interactivo del juego.
//   · "cities": el mapa principal, con una ciudad por mundo (dificultad) a lo largo de un camino que se pierde en el horizonte.
//   · "levels": el mapa de un mundo: un camino en zigzag con un nodo por nivel, hasta el horizonte.
// Es el mismo motor para los dos: una lista de anclas (ciudades o niveles) sobre un camino, una cámara que se
// desliza por él y un raycaster para tocar cada ancla. Agregar niveles o mundos solo alarga la lista.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Diff } from "./content";
import { meadowIsland, meadowSegment, SEG } from "./meadow-map";

export type NodeState = "done" | "open" | "now" | "locked";
export interface Anchor { id: string; state: NodeState; n?: number; stars?: number; /** mundo de la ciudad o del nivel */ city?: Diff; accent: number }
export type AtlasKind = "cities" | "levels";

const ROAD_Y = 0.1;
const PAD_Y = 0.32;

/** Zigzag dinámico: cada tramo gira a un lado distinto y con distinta amplitud. */
const lane = (i: number, amp: number) => Math.sin(i * 0.95 + Math.sin(i * 0.41) * 1.3) * amp;

const texCache = new Map<string, THREE.CanvasTexture>();
function glyphTexture(key: string, draw: (g: CanvasRenderingContext2D) => void) {
  let t = texCache.get(key);
  if (t) return t;
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!; draw(g);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}
const numberTex = (n: number, col: string) => glyphTexture(`n${n}${col}`, (g) => {
  g.font = "800 84px 'Inter', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 12; g.strokeStyle = "rgba(3,6,28,.9)"; g.strokeText(String(n), 64, 70); g.fillStyle = col; g.fillText(String(n), 64, 70);
});
const lockTex = (col = "#b0b6dd", hole = "#1c2155") => glyphTexture(`lock${col}`, (g) => {
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 12; g.lineCap = "round";
  g.beginPath(); g.arc(64, 54, 22, Math.PI, 0); g.stroke();
  g.beginPath(); g.roundRect(34, 54, 60, 46, 10); g.fill();
  g.fillStyle = hole; g.beginPath(); g.arc(64, 76, 6, 0, Math.PI * 2); g.fill();
});

/** Letra grabada en la tecla de un nivel. */
const keyTex = (txt: string, col: string) => glyphTexture(`k${txt}${col}`, (g) => { g.font = "800 92px 'Inter', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(txt, 64, 70); });

const mat = (color: number, emissive = 0, k = 0.5, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: emissive ? k : 0, roughness: 0.55, metalness: 0.15, ...extra });

// ---------- Ciudades (una por mundo)
function city(d: Diff, locked: boolean, accent: number): THREE.Group {
  const g = new THREE.Group();
  const grey = (c: number) => (locked ? 0x3b4070 : c);
  const em = (c: number) => (locked ? 0x14173a : c);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.5, 40), mat(locked ? 0x20244f : 0x151a4a, locked ? 0 : accent, 0.18));
  base.position.y = 0.25; g.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.1, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: locked ? 0x4a5088 : accent }));
  rim.position.y = 0.52; g.add(rim);
  const box = (w: number, h: number, dd: number, x: number, z: number, color: number, emissive = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), mat(grey(color), em(emissive), 0.45));
    m.position.set(x, 0.5 + h / 2, z); g.add(m); return m;
  };
  const rnd = (s: number) => { const v = Math.sin(s * 91.7) * 43758.5; return v - Math.floor(v); };
  if (d === "easy") { // costa: faro y casitas
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 4.2, 18), mat(grey(0xf4f1ea)));
    tower.position.set(0, 2.6, 0); g.add(tower);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 0.5, 18), mat(grey(0xff6b4a)));
    band.position.set(0, 2.4, 0); g.add(band);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12), mat(grey(0xffd97a), em(0xffc857), 1.2));
    top.position.set(0, 5, 0); g.add(top);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.8, 18), mat(grey(0xff6b4a)));
    roof.position.set(0, 5.7, 0); g.add(roof);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.4, r = 2.3 + rnd(k) * 0.8; box(0.9 + rnd(k + 3) * 0.4, 0.7 + rnd(k + 7) * 0.5, 0.9, Math.cos(a) * r, Math.sin(a) * r, k % 2 ? 0xffd9a8 : 0xfff1d6, 0xffa94d); }
  } else if (d === "medium") { // ciudad de cristal: torres medianas
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k < 4 ? 0.9 : 2.5 + rnd(k) * 0.7, h = 1.8 + rnd(k + 2) * 3.2; box(0.9 + rnd(k + 5) * 0.5, h, 0.9 + rnd(k + 9) * 0.5, Math.cos(a) * r * (k < 4 ? 0.6 : 1), Math.sin(a) * r * (k < 4 ? 0.6 : 1), 0x2a6f9e, 0x2fd3ff); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.07, 8, 48), new THREE.MeshBasicMaterial({ color: locked ? 0x4a5088 : 0x7df0ff }));
    ring.position.y = 6.1; ring.rotation.x = Math.PI / 2; ring.name = "spin"; g.add(ring);
  } else if (d === "hard") { // megaciudad de neón: rascacielos altos con antena
    for (let k = 0; k < 15; k++) { const a = (k / 15) * Math.PI * 2 * 1.3, r = k < 5 ? rnd(k) * 1.2 : 1.7 + rnd(k) * 2, h = 2.4 + rnd(k + 4) * 6.4; box(0.75 + rnd(k + 1) * 0.5, h, 0.75 + rnd(k + 6) * 0.5, Math.cos(a) * r, Math.sin(a) * r, 0x4a2a8a, 0xc65bff); }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 3, 8), mat(grey(0xdadaff)));
    mast.position.set(0, 9.6, 0); g.add(mast);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: locked ? 0x4a5088 : 0xff5d8f }));
    beacon.position.set(0, 11.2, 0); beacon.name = "pulse"; g.add(beacon);
  } else if (d === "veryEasy") { // aldea en la pradera: un gran árbol y casitas de tejado verde
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 2.6, 12), mat(grey(0x8a5a35)));
    trunk.position.set(0, 1.8, 0); g.add(trunk);
    for (let k = 0; k < 3; k++) { const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 - k * 0.3, 0), mat(grey(0x5fd36b), em(0x2f8a3a), 0.25)); crown.position.set((k - 1) * 0.5, 3.6 + k * 0.9, (k % 2) * 0.3); g.add(crown); }
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.6, r = 2.6 + rnd(k) * 0.6, x = Math.cos(a) * r, z = Math.sin(a) * r;
      box(0.9, 0.7, 0.9, x, z, 0xfff4dc, 0xffe7a8);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.6, 4), mat(grey(0x2fbf5a)));
      roof.position.set(x, 1.5, z); roof.rotation.y = Math.PI / 4; g.add(roof);
    }
  } else if (d === "extreme") { // volcán con cráter encendido
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 3.4, 5.2, 9), mat(grey(0x3a1a18), em(0x5a0d05), 0.25, { flatShading: true }));
    cone.position.y = 3.1; g.add(cone);
    const lava = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 16), new THREE.MeshBasicMaterial({ color: locked ? 0x4a5088 : 0xff5a1f }));
    lava.position.y = 5.72; lava.name = "pulse"; g.add(lava);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, r = 3.2 + rnd(k) * 0.5; const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + rnd(k + 2) * 0.3, 0), mat(grey(0x2a1414), em(0xff3a1a), 0.3)); rock.position.set(Math.cos(a) * r, 0.75, Math.sin(a) * r); g.add(rock); }
  } else { // práctica: cúpula de entrenamiento y teclas gigantes
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(grey(0xffe27a), em(0xffc857), 0.35, { transparent: true, opacity: locked ? 0.85 : 0.65 }));
    dome.position.y = 0.5; g.add(dome);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, r = 3.1; const key = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5 + rnd(k) * 0.4, 0.9), mat(grey(k % 2 ? 0xfff0b0 : 0xffd24a), em(0xffb400), 0.4)); key.position.set(Math.cos(a) * r, 0.75, Math.sin(a) * r); key.rotation.y = a; g.add(key); }
  }
  return g;
}

/** `AHEAD`: cuántos niveles por delante del foco se dibujan (menos en calidad baja). */
export function createAtlas(scene: THREE.Scene, camera: THREE.PerspectiveCamera, AHEAD = 16, lite = false) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const world = new THREE.Group(); root.add(world);
  const ray = new THREE.Raycaster();
  let kind: AtlasKind = "levels";
  let anchors: Anchor[] = [];
  let pos: THREE.Vector3[] = [];
  let nodes: THREE.Group[] = [];
  let clickables: THREE.Object3D[] = [];
  /** Tramos del camino: solo se dibujan los que están cerca del foco (anchas desde `a` hasta `b`). */
  let chunks: { mesh: THREE.Mesh; a: number; b: number }[] = [];
  let active = false;
  let focusT = 0, focusN = 0, hover = -1, selected = -1;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  // Vectores de trabajo reutilizados: nada de `new` dentro del cuadro (el recolector de basura provoca tirones en tablets)
  const tmpF = new THREE.Vector3(), tmpDesired = new THREE.Vector3(), tmpLook = new THREE.Vector3(), tmpP = new THREE.Vector3();
  // Geometrías y materiales que comparten todos los niveles
  const G = { pad: new THREE.CylinderGeometry(1.05, 1.2, 0.34, 32), ring: new THREE.TorusGeometry(1.1, 0.07, 8, 40).rotateX(Math.PI / 2), star: new THREE.OctahedronGeometry(0.2), key: new RoundedBoxGeometry(2.3, 0.5, 2.3, 2, 0.16), cap: new RoundedBoxGeometry(1.8, 0.34, 1.75, 2, 0.13), face: new THREE.PlaneGeometry(1.35, 1.5).rotateX(-Math.PI / 2) };
  Object.values(G).forEach((g) => { g.userData.shared = true; });
  const matCache = new Map<string, THREE.Material>();
  const cached = <M extends THREE.Material>(key: string, make: () => M) => { let m = matCache.get(key) as M | undefined; if (!m) { m = make(); matCache.set(key, m); } return m; };
  let snap = true, moving = true;
  const heroSpot = new THREE.Vector3(), heroNow = new THREE.Vector3();
  let heroMoved = 0;

  const spacing = () => (kind === "cities" ? 21 : 7.4);
  const amp = () => (kind === "cities" ? 8 : 4.6);

  function clear() {
    for (const o of [...world.children]) { world.remove(o); o.traverse((c) => { const m = c as THREE.Mesh; if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); }); }
    nodes = []; clickables = []; chunks = [];
  }

  /** Cinta del camino a lo largo de la curva, entre dos parámetros (0 a 1). */
  function ribbon(curve: THREE.CatmullRomCurve3, w: number, color: number, opacity: number, t0 = 0, t1 = 1, lift = 0) {
    const steps = Math.max(8, Math.round((t1 - t0) * curve.points.length * 14));
    const verts: number[] = [], idx: number[] = [], up = new THREE.Vector3(0, 1, 0);
    for (let s = 0; s <= steps; s++) {
      const t = t0 + ((t1 - t0) * s) / steps, p = curve.getPoint(t), tg = curve.getTangent(t), side = new THREE.Vector3().crossVectors(tg, up).normalize().multiplyScalar(w / 2);
      verts.push(p.x - side.x, p.y + lift, p.z - side.z, p.x + side.x, p.y + lift, p.z + side.z);
      if (s < steps) { const a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - lift * 100, polygonOffsetUnits: -2 - lift * 100 }));
    m.frustumCulled = false; m.renderOrder = 1 + Math.round(lift * 100);
    return m;
  }

  /** Nivel de «Muy fácil»: una tecla gigante en el camino, con su número grabado. */
  function keyNode(a: Anchor, i: number): THREE.Group {
    const g = new THREE.Group(), st = a.state;
    const [base, cap, ink] = st === "locked" ? [0x77828e, 0xc3cbd0, "#56616c"] : st === "done" ? [0x1c9b57, 0xfff1d6, "#17663b"] : st === "now" ? [0x0fcf78, 0x8dffc6, "#05351e"] : [0x3d7fd6, 0xfff1d6, "#1f4f94"];
    const body = new THREE.Mesh(G.key, cached(`kb${st}`, () => mat(base, base, 0.25))), top = new THREE.Mesh(G.cap, cached(`kc${st}`, () => mat(cap, cap, st === "now" ? 0.45 : 0.12)));
    body.position.y = 0.12; top.position.y = 0.36;
    const map = st === "locked" ? lockTex("#4a5560", "#c3cbd0") : keyTex(String(a.n ?? i + 1), ink);
    const face = new THREE.Mesh(G.face, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); face.position.y = 0.55; face.userData.tier = 1;
    g.add(body, top, face);
    if (st === "done") for (let k = 0; k < 3; k++) {
      const on = k < (a.stars ?? 0), s = new THREE.Mesh(G.star, cached(`star${on}`, () => new THREE.MeshBasicMaterial({ color: on ? 0xffc857 : 0x3b4070 })));
      s.position.set((k - 1) * 0.55, 1.5 + (k === 1 ? 0.15 : 0), -0.7); s.name = on ? "star" : ""; s.userData.tier = 2; g.add(s);
    }
    if (st === "now") { const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.25, 5, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 2.9; beam.name = "beam"; beam.userData.tier = 2; g.add(beam); }
    for (const m of [body, top, face]) { m.userData.i = i; clickables.push(m); }
    return g;
  }

  function levelNode(a: Anchor, i: number): THREE.Group {
    const g = new THREE.Group();
    const locked = a.state === "locked", done = a.state === "done", now = a.state === "now";
    const col = locked ? 0x2a2f66 : done ? 0x15c981 : now ? 0x17ff93 : 0x4a64ff;
    const pad = new THREE.Mesh(G.pad, cached(`pad${col}-${locked}-${now}`, () => mat(col, locked ? 0 : col, now ? 0.9 : 0.35)));
    pad.position.y = PAD_Y - 0.17 + 0.17; g.add(pad);
    const ringCol = locked ? 0x4a5088 : now ? 0xffffff : a.accent;
    const ring = new THREE.Mesh(G.ring, cached(`ring${ringCol}`, () => new THREE.MeshBasicMaterial({ color: ringCol })));
    ring.position.y = PAD_Y + 0.18; ring.name = now ? "pulse" : ""; g.add(ring);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: locked ? lockTex() : numberTex(a.n ?? i + 1, done ? "#eafff5" : now ? "#06210f" : "#ffffff"), depthWrite: false, transparent: true }));
    label.scale.set(1.5, 1.5, 1); label.position.y = 1.25; g.add(label);
    if (done) {
      for (let k = 0; k < 3; k++) {
        const on = k < (a.stars ?? 0);
        const s = new THREE.Mesh(G.star, cached(`star${on}`, () => new THREE.MeshBasicMaterial({ color: on ? 0xffc857 : 0x3b4070 })));
        s.position.set((k - 1) * 0.55, 2.35 + (k === 1 ? 0.15 : 0), 0); s.name = on ? "star" : ""; g.add(s);
      }
    }
    if (now) { // haz de luz y flecha: aquí se sigue
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 5, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x17ff93, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false }));
      beam.position.y = 2.9; beam.name = "beam"; g.add(beam);
    }
    pad.userData.i = i; label.userData.i = i; ring.userData.i = i;
    ring.userData.tier = 1; label.userData.tier = 1; g.traverse((c) => { if (c.name === "star" || c.name === "beam" || (c instanceof THREE.Mesh && c.geometry instanceof THREE.OctahedronGeometry)) c.userData.tier = 2; });
    clickables.push(pad, label);
    return g;
  }

  function cityNode(a: Anchor, i: number): THREE.Group {
    const g = a.city === "veryEasy" ? new THREE.Group().add(meadowIsland(lite)) : city(a.city ?? "easy", a.state === "locked", a.accent);
    if (a.state === "locked") {
      const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: lockTex(), depthWrite: false, transparent: true }));
      l.scale.set(2.6, 2.6, 1); l.position.y = 4.6; g.add(l);
    }
    g.traverse((c) => { c.userData.i = i; });
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 10, 12), new THREE.MeshBasicMaterial({ visible: false })); // área de toque generosa
    hit.position.y = 5; hit.userData.i = i; g.add(hit);
    clickables.push(hit);
    return g;
  }

  let meadow = false, decorPath: THREE.Vector3[] = [], decorNext = 0; // decorado de «Muy fácil»: se arma un trozo por cuadro y se guarda para la próxima visita
  const decor: THREE.Mesh[] = [];

  function build(a: Anchor[], k: AtlasKind) {
    clear(); kind = k; anchors = a; meadow = k === "levels" && a[0]?.city === "veryEasy"; decorNext = 0;
    pos = a.map((_, i) => new THREE.Vector3(lane(i + (k === "cities" ? 2 : 0), amp()), 0, -i * spacing()));
    if (a.length >= 1) {
      const pts = [new THREE.Vector3(pos[0].x, ROAD_Y, spacing() * 0.28), ...pos.map((p) => new THREE.Vector3(p.x, ROAD_Y, p.z)), new THREE.Vector3(pos[pos.length - 1].x * 0.4, ROAD_Y, pos[pos.length - 1].z - spacing() * 2.5)];
      const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
      const accent = a[0].accent;
      if (meadow) decorPath = curve.getPoints(pts.length * 8);
      const L = pts.length - 1, CH = 6, wRoad = k === "cities" ? 2.6 : 1.5;
      // tramo recorrido: se ilumina hasta el último nodo hecho o en curso
      let last = -1; a.forEach((x, i) => { if (x.state === "done" || x.state === "now") last = i; });
      const tLit = last >= 0 ? Math.min(1, (last + 1.15) / L) : 0;
      for (let c = 0; c * CH < L; c++) {
        const t0 = (c * CH) / L, t1 = Math.min(1, ((c + 1) * CH) / L);
        const add = (m: THREE.Mesh) => { world.add(m); chunks.push({ mesh: m, a: c * CH - 1, b: (c + 1) * CH - 1 }); };
        if (meadow) { // camino de tierra; lo ya recorrido lleva una línea dorada
          add(ribbon(curve, 2.7, 0xa87f4c, 1, t0, t1)); add(ribbon(curve, 2.3, 0xcfa26a, 1, t0, t1, 0.02));
          if (tLit > t0) add(ribbon(curve, 0.5, 0xffe07a, 1, t0, Math.min(t1, tLit), 0.04));
          continue;
        }
        add(ribbon(curve, wRoad, 0x3a4290, 0.7, t0, t1));
        add(ribbon(curve, 0.16, 0xffffff, 0.35, t0, t1, 0.06));
        if (tLit > t0) add(ribbon(curve, wRoad, accent, 0.8, t0, Math.min(t1, tLit), 0.03));
      }
    }
    a.forEach((x, i) => {
      const n = k === "cities" ? cityNode(x, i) : meadow ? keyNode(x, i) : levelNode(x, i);
      n.position.copy(pos[i]); world.add(n); nodes.push(n);
      if (k === "levels") n.scale.setScalar(0.001); // aparece con un pequeño rebote
      n.userData.born = i * 0.045;
      n.userData.anim = []; n.traverse((c) => { if (c.name === "pulse" || c.name === "beam" || c.name === "star" || c.name === "spin") (n.userData.anim as THREE.Object3D[]).push(c); });
    });
  }

  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  /** Punto del camino (con decimales). Devuelve un vector compartido: úsalo enseguida y no lo guardes. */
  const frac = (f: number): THREE.Vector3 => {
    if (!pos.length) return tmpF.set(0, 0, 0);
    const i0 = clamp(Math.floor(f), 0, pos.length - 1), i1 = clamp(i0 + 1, 0, pos.length - 1), t = clamp(f - i0, 0, 1);
    return tmpF.copy(pos[i0]).lerp(pos[i1], t);
  };

  let age = 0;
  return {
    get active() { return active; },
    get count() { return anchors.length; },
    /** Verdadero mientras la cámara o Vectorcito todavía se están moviendo. */
    get moving() { return moving; },
    get kind() { return kind; },
    /** Cuántos nodos se están dibujando ahora (para pruebas). */
    get visibleNodes() { return nodes.filter((n) => n.visible).length; },
    /** Muestra el mapa con sus anclas. `focus`: a cuál mira la cámara. */
    show(k: AtlasKind, a: Anchor[], focus: number, instant = false) {
      build(a, k); root.visible = true; active = true; age = 0;
      focusT = clamp(focus, 0, Math.max(0, a.length - 1)); if (instant) focusN = focusT; else focusN = clamp(focusT - 2.5, 0, a.length); // llega "volando" desde atrás
      selected = -1; hover = -1; snap = instant; moving = true;
      if (!instant) { camPos.copy(camera.position); camLook.copy(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(14).add(camera.position)); } // la cámara parte de donde estaba
      this.hero(focusT, true);
    },
    hide() { active = false; root.visible = false; },
    /** La escena lo llama cada cuadro: el mapa solo se dibuja en el modo "atlas". */
    setVisible(on: boolean) { root.visible = on && active; },
    focus(i: number) { focusT = clamp(i, 0, Math.max(0, anchors.length - 1)); },
    nudge(d: number) { focusT = clamp(focusT + d, 0, Math.max(0, anchors.length - 1)); },
    get focusIndex() { return Math.round(focusT); },
    /** Posición (con decimales) por la que va la cámara: sirve para atenuar lo que queda lejos del foco. */
    get focusValue() { return focusN; },
    select(i: number) { selected = i; },
    /** Mueve a Vectorcito a un ancla (con un saltito si no es instantáneo). */
    hero(i: number, instant = false) {
      if (!pos.length) return;
      const p = pos[clamp(i, 0, pos.length - 1)]; heroSpot.set(p.x, PAD_Y + 0.12, p.z + (kind === "cities" ? 5.2 : 0));
      if (instant) heroNow.copy(heroSpot);
      heroMoved = 1;
    },
    heroPos: heroNow,
    heroMoving() { return heroNow.distanceTo(heroSpot) > 0.15; },
    /** Índice de ancla bajo el puntero (o -1). */
    pick(cx: number, cy: number): number {
      const r = (camera as THREE.PerspectiveCamera);
      const el = document.getElementById("scene")!.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((cx - el.left) / el.width) * 2 - 1, -(((cy - el.top) / el.height) * 2 - 1)), r);
      const h = ray.intersectObjects(clickables.filter((o) => o.parent?.visible && o.visible), false)[0];
      return h ? (h.object.userData.i as number) : -1;
    },
    setHover(i: number) { hover = i; },
    /** Posición en pantalla (px) de un punto sobre el ancla; `on` = está a la vista. */
    project(i: number, dy = 2.6) {
      const p = pos[i]; if (!p) return { x: 0, y: 0, on: false };
      const v = tmpP.set(p.x, dy, p.z).project(camera);
      return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, on: v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15 };
    },
    /** Cámara y animaciones de cada cuadro. `inset`: cuánto sube la vista para dejar libre la parte de abajo (0 a 0.3). */
    update(dt: number, time: number, wide: boolean, lift: number) {
      if (!active) return;
      age += dt;
      focusN += (focusT - focusN) * Math.min(1, dt * 5);
      if (Math.abs(focusT - focusN) < 0.003) focusN = focusT; // llega y se detiene (no se acerca para siempre)
      const f = frac(focusN);
      const cities = kind === "cities";
      // Vista desde arriba y un poco atrás (como un mapa de juego): lo cercano se ve grande y lo lejano sube hacia el horizonte
      const desired = tmpDesired.set(f.x * 0.6, (cities ? 15 : 9.2) + (wide ? 0 : 1.5), f.z + (cities ? 15 : 8.6) + (wide ? 0 : 2.4));
      const look = tmpLook.set(f.x * 0.8, 0.2 - lift * (cities ? 10 : 7), f.z - (cities ? 13 : 8.5));
      if (snap) { camPos.copy(desired); camLook.copy(look); snap = false; moving = false; }
      else { const k = 1 - Math.exp(-dt * 4.5); camPos.lerp(desired, k); camLook.lerp(look, k); if (camPos.distanceTo(desired) < 0.004) camPos.copy(desired); if (camLook.distanceTo(look) < 0.004) camLook.copy(look); moving = camPos.distanceTo(desired) > 0 || camLook.distanceTo(look) > 0 || focusN !== focusT; }
      camera.position.copy(camPos); camera.lookAt(camLook);
      // Vectorcito camina hacia su ancla
      heroNow.lerp(heroSpot, 1 - Math.exp(-dt * 5)); if (heroNow.distanceTo(heroSpot) < 0.01) heroNow.copy(heroSpot);
      // El camino se dibuja a medida que avanzas: lo que quedó atrás se quita y lo de adelante aparece con más o menos detalle según la cercanía
      const windowed = kind === "levels";
      if (meadow && decorNext * SEG < anchors.length) { // primero lo que está cerca del foco
        const n = Math.ceil(anchors.length / SEG), s = (Math.max(0, Math.floor(focusT / SEG) - 1) + decorNext++) % n;
        const m = (decor[s] ??= meadowSegment(s, spacing(), decorPath, lite));
        world.add(m); chunks.push({ mesh: m, a: s * SEG - 1, b: (s + 1) * SEG });
      }
      chunks.forEach((c) => { c.mesh.visible = !windowed || (c.b >= focusN - 3 && c.a <= focusN + AHEAD); });
      nodes.forEach((n, i) => {
        const born = n.userData.born as number, dist = i - focusN;
        const want = !windowed || (dist >= -3 && dist <= AHEAD) ? 1 : 0;
        const ap = ((n.userData.ap as number | undefined) ?? 0) + (want - ((n.userData.ap as number | undefined) ?? 0)) * Math.min(1, dt * 7);
        n.userData.ap = Math.abs(want - ap) < 0.01 ? want : ap;
        n.visible = (n.userData.ap as number) > 0;
        if (!n.visible) return;
        if (windowed) {
          const tier = dist <= 4 ? 2 : dist <= 9 ? 1 : 0;
          if (n.userData.tier !== tier) { n.userData.tier = tier; n.traverse((c) => { const t = c.userData.tier as number | undefined; if (t !== undefined) c.visible = t <= tier; }); }
        }
        if (kind === "levels") { const t = clamp((age - born) / 0.4, 0, 1), s = t < 1 ? 1 - Math.pow(1 - t, 3) * Math.cos(t * 7) : 1; n.scale.setScalar(Math.max(0.001, s * (n.userData.ap as number))); }
        const lift2 = (i === hover ? 0.18 : 0) + (i === selected ? 0.3 : 0);
        n.position.y += (lift2 - n.position.y) * Math.min(1, dt * 10);
        for (const c of n.userData.anim as THREE.Object3D[]) {
          if (c.name === "pulse") c.scale.setScalar(1 + Math.sin(time * 3) * 0.06);
          else if (c.name === "beam") c.scale.set(1 + Math.sin(time * 2.4) * 0.08, 1, 1 + Math.sin(time * 2.4) * 0.08);
          else if (c.name === "star") { c.rotation.y = time * 2 + i; c.position.y = (meadow ? 1.55 : 2.35) + Math.sin(time * 2.2 + i) * 0.08; }
          else if (c.name === "spin") c.rotation.z = time * 0.8;
        }
        if (kind === "cities") n.rotation.y = Math.sin(time * 0.3 + i) * 0.06;
      });
      void heroMoved;
    },
  };
}
