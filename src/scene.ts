import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Diff } from "./content";
import { ITEMS } from "./cosmetics";
import { profile } from "./quality";
import * as perf from "./perf";
import { createAtlas } from "./atlas3d";
import { createHero } from "./hero";
import { createParticles } from "./trails";
import { createWorld, type Theme } from "./world";

/** Hacia dónde mira la cámara de la tienda según lo que se elige. */
export type ShopFocus = "spin" | "head" | "face" | "front" | "back";

export function createScene(canvas: HTMLCanvasElement) {
  // En teléfonos se cuida la batería: sin brillo de neón y con menos detalle.
  const prof = profile(), low = !prof.neon, lite = prof.lite;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: prof.aa, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, prof.maxPR));
  renderer.info.autoReset = false; // se reinicia a mano cada cuadro para contar todos los pasos de dibujo (también con brillo)
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x050429, 25, 95);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 220);

  scene.add(new THREE.HemisphereLight(0xaab4ff, 0x1a1040, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(4, 8, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6a8cff, 0.9); // luz de contorno desde atrás
  rim.position.set(-5, 4, -8);
  scene.add(rim);

  const world = createWorld(scene, { low, lite });
  const atlas = createAtlas(scene, camera, lite ? 10 : 16, lite);
  const envTex = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; // reflejos para el cromado
  const hero = createHero(scene, envTex);
  const icon = { on: false, bg: 0x000000, cam: null as null | { a: number; d: number; y: number; ly: number; lx: number; lz: number } }; // herramienta de iconos (ver `__icon` más abajo); se declara aquí porque el cuadro de dibujo lo lee desde el primer cuadro
  const hidden: THREE.Object3D[] = [];
  const iconFill = new THREE.DirectionalLight(0xffffff, 2.2); iconFill.position.set(-3, 5, -9);

  // Brillo de neón (solo en pantallas grandes)
  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  if (!low) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.55, 0.82);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  // Chispas y estelas (src/trails.ts)
  const fx = createParticles(scene, renderer, low, lite);
  let trailOn = false;
  const o = new THREE.Vector3();
  const burst = (hex: number, n: number, power: number) => { hero.headWorld(o); fx.burst(o.x, o.y, hex, n, power); };

  // Error: onda roja que sale de Vectorcito y estrellitas de mareo que giran sobre su cabeza
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2), ringMat);
  ring.visible = false; scene.add(ring);
  const dizzy = new THREE.Group();
  const dizzyMat = new THREE.MeshBasicMaterial({ color: 0xffd54a });
  for (let k = 0; k < 4; k++) dizzy.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.16), dizzyMat));
  dizzy.visible = false; scene.add(dizzy);
  let wave = 0; // 0 = sin onda; sube a 1 mientras se expande

  // Estado
  type Mode = "menu" | "play" | "shop" | "hub" | "atlas";
  let followed = false, atlasLift = 0, prevMode: Mode = "menu"; // atlasLift: cuánto se sube la vista para dejar libre la parte de abajo
  let hubSpin = false; // en la tienda, Vectorcito gira para verse por todos lados
  let hubCx = 0.4, hubCy = 0.3, hubH = 0, hubAng = 0, hubFocus: ShopFocus = "spin"; // centro del escenario libre, como fracción de la pantalla
  let mode: Mode = "menu";
  let kbdOn = false; // ¿hay teclado de colores en pantalla? Cambia dónde se ve a Vectorcito.
  let free: { top: number; bottom: number } | null = null; // franja libre entre la frase y ese teclado (px de pantalla): ahí tiene que verse Vectorcito entero
  let progress = 0, speed = 3, boost = 0, shake = 0, jump = 0, celebrate = 0, hop = 0, sad = 0, flash = 0, travelled = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    bloom?.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  addEventListener("resize", resize);
  resize();

  // Resolución adaptable: si el equipo no da la talla, baja la nitidez poco a poco (y la sube si sobra).
  const maxPR = Math.min(devicePixelRatio, prof.maxPR);
  let pr = maxPR, frames = 0, acc = 0, slow = 0, lastDir = 0, flips = 0; // flips: veces que cambió de sentido (subir/bajar)
  let lastStep: { from: number; avgBefore: number } | null = null, drsLocked = false; // bucle de control: se verifica el efecto de cada bajada
  let place = "", settle = 0; // escena que se está midiendo y segundos que se le dan para terminar de armarse
  const adapt = (dt: number) => {
    // Escena nueva: lo medido en la anterior ya no vale, y armarla da cuadros lentos que harían creer que bajar la resolución no sirvió (y la dejarían arriba para siempre)
    const now = `${mode}|${atlas.kind}|${world.accent}`;
    if (now !== place) { place = now; settle = 1.2; lastStep = null; drsLocked = false; frames = 0; acc = 0; }
    if (settle > 0) { settle -= dt; return; }
    acc += dt;
    if (++frames < 90 && acc < 2) return; // cada 90 cuadros o cada 2 segundos, lo que llegue primero (así un equipo muy lento también reacciona rápido)
    const avg = acc / frames; frames = 0; acc = 0;
    if (perf.exp.res !== null) { if (pr !== perf.exp.res) { pr = perf.exp.res; renderer.setPixelRatio(pr); resize(); } return; } // experimento del diagnóstico: resolución fija
    // ¿Sirvió la última bajada? Si el tiempo por cuadro no mejoró al menos un 8 %, el cuello de botella no son los píxeles (p. ej. la composición
    // de la interfaz sobre el lienzo): se deshace para no perder nitidez a cambio de nada y se deja de bajar.
    if (lastStep) {
      const step = lastStep; lastStep = null;
      if (pr < step.from && avg > step.avgBefore * 0.92) { pr = step.from; renderer.setPixelRatio(pr); resize(); drsLocked = true; return; }
    }
    // Calidad automática en un equipo lento: ya sin bajar más la resolución, se apaga el brillo de neón (lo más caro)
    slow = prof.auto && composer && pr <= 1 && avg > 0.045 ? slow + 1 : 0;
    if (slow >= 2 && composer) { composer = null; bloom = null; resize(); }
    // Como en el PerformanceMonitor de drei: si sube y baja la resolución una y otra vez (cada cambio redibuja el lienzo), tras 3 vaivenes solo se permite bajar
    // Objetivo ~40 FPS: por debajo baja la resolución (hasta el mínimo del perfil; en equipos modestos llega a 0,75), por encima la sube
    let next = avg > 0.026 ? Math.max(prof.minPR, pr - 0.25) : avg < 0.0175 ? Math.min(maxPR, pr + 0.25) : pr;
    const dir = Math.sign(next - pr);
    if (dir > 0 && flips >= 3) next = pr;
    if (dir < 0 && drsLocked) next = pr;
    if (next !== pr) { if (lastDir && dir !== lastDir) flips++; lastDir = dir; if (dir < 0) lastStep = { from: pr, avgBefore: avg }; pr = next; renderer.setPixelRatio(pr); resize(); }
  };

  const gpuInfo = (() => { try { const gl = renderer.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); return x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ""; } catch { return ""; } })();
  perf.bind({ gpu: gpuInfo, bloom: () => !!composer, draw: () => { const i = renderer.info; return { pr: +renderer.getPixelRatio().toFixed(2), calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures }; } });

  const smoothPos = new THREE.Vector3(), smoothLook = new THREE.Vector3();
  const lookAhead = (c: THREE.Camera) => c.getWorldDirection(new THREE.Vector3()).multiplyScalar(12).add(c.position);

  const clock = new THREE.Clock();
  // Tiempo de GPU por cuadro (extensión de consulta de tiempos; muchos móviles no la ofrecen y entonces el informe dice n/d)
  const gl2 = renderer.getContext() as WebGL2RenderingContext;
  const tq = typeof gl2.createQuery === "function" ? (gl2.getExtension("EXT_disjoint_timer_query_webgl2") as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null) : null;
  const gpuQs: WebGLQuery[] = [];
  const gpuPoll = () => {
    while (tq && gpuQs.length) {
      const q = gpuQs[0];
      if (!gl2.getQueryParameter(q, gl2.QUERY_RESULT_AVAILABLE)) break;
      if (!gl2.getParameter(tq.GPU_DISJOINT_EXT)) perf.mark("gpu", Number(gl2.getQueryParameter(q, gl2.QUERY_RESULT)) / 1e6);
      gl2.deleteQuery(q); gpuQs.shift();
    }
  };
  let lastFrameT = 0;
  const tick = () => {
    const tA = performance.now();
    if (perf.exp.cap) { // experimento del diagnóstico: tope de FPS (se salta el cuadro y el tiempo se acumula en el siguiente)
      const now = performance.now();
      if (now - lastFrameT < 1000 / perf.exp.cap - 3) { requestAnimationFrame(tick); return; }
      lastFrameT = now;
    }
    const rawDt = clock.getDelta();
    perf.frame(rawDt * 1000);
    const dt = Math.min(rawDt, 0.05);
    if (rawDt < 0.6) adapt(rawDt); // los cuadros muy largos (pestaña en segundo plano) no cuentan
    const time = clock.elapsedTime;
    const target = (mode === "play" ? 6 + progress * 10 : 3) + boost * 12;
    speed += (target - speed) * Math.min(1, dt * 4);
    boost = Math.max(0, boost - dt * 2.5);
    shake = Math.max(0, shake - dt * 2.2);
    wave = Math.max(0, wave - dt * 1.6);
    jump = Math.max(0, jump - dt * 2.2);
    celebrate = Math.max(0, celebrate - dt * 0.4);
    hop = Math.max(0, hop - dt * 6);
    sad = Math.max(0, sad - dt * 2);
    flash = Math.max(0, flash - dt * 4);

    const run = reduce ? 0 : speed * dt;
    travelled += run;
    if (mode === "atlas") { world.follow(camera.position.z, atlas.kind === "cities" ? 2.2 : 1.3); followed = true; } else if (followed) { world.follow(null); followed = false; }
    world.update(dt, mode === "atlas" ? 0 : run, time, speed, mode === "play");
    if (mode === "atlas" && atlas.heroMoving()) hop = Math.max(hop, 0.7); // camina a saltitos hacia el nivel elegido
    hero.update({ dt, time, T: travelled, speed, jump, hop, boost, sad, celebrate, shake, flash, reduce, x: mode === "atlas" ? atlas.heroPos.x : undefined });
    if (mode === "atlas") { hero.group.position.y += atlas.heroPos.y; hero.group.position.z = atlas.heroPos.z; } else hero.group.position.z = 0;
    atlas.setVisible(mode === "atlas");


    // onda de error y mareo
    if (wave > 0 && !reduce) {
      const k = 1 - wave; // 0 → 1
      ring.visible = true; ring.position.set(hero.group.position.x, 0.08, 0); ring.scale.setScalar(0.6 + k * 7); ringMat.opacity = wave * 0.9;
    } else ring.visible = false;
    if (sad > 0 && !reduce) {
      dizzy.visible = true; hero.headWorld(o); dizzy.position.set(o.x, o.y + 0.55, 0);
      dizzy.children.forEach((c, i) => { const a = time * 7 + (i * Math.PI) / 2; c.position.set(Math.cos(a) * 0.55, Math.sin(time * 9 + i) * 0.08, Math.sin(a) * 0.35); c.rotation.y = time * 5; });
    } else dizzy.visible = false;

    camera.fov = 60 + boost * 5 + (mode === "play" ? Math.min(speed / 4, 4) : 0);
    camera.updateProjectionMatrix();

    fx.update(dt, time, speed, hero.group.position.x, hero.group.position.y, trailOn && !reduce && mode !== "atlas");

    if (mode === "atlas") {
      atlas.update(dt, time, camera.aspect > 1.05, atlasLift);
    } else if (mode === "hub") {
      // Vectorcito se ve en el escenario libre: a la izquierda del panel en pantallas anchas; arriba del panel en verticales.
      const wide = camera.aspect > 1.05;
      // Tienda: la vista depende de lo que se mira. Cabeza y el resto giran; cara se queda de frente (con un vaivén);
      // en cuerpo, lo de la espalda (alas, mochila…) se ve por detrás y lo del pecho (medalla, corbata…) por delante.
      const shop = hubSpin, F = hubFocus;
      if (!shop) hubAng = Math.sin(time * 0.25) * 0.35;
      else if (F === "spin" || F === "head") hubAng += dt * 0.45;
      else { const goal = (F === "back" ? 0 : Math.PI) + Math.sin(time * 0.7) * 0.22, diff = Math.atan2(Math.sin(goal - hubAng), Math.cos(goal - hubAng)); hubAng += diff * (1 - Math.exp(-dt * 3)); }
      const a = hubAng;
      // tamaño: en la tienda Vectorcito llena la mitad del escenario libre (en el teléfono, más cerca si se oculta el panel)
      const frameH = F === "face" ? 1.5 : F === "head" ? 2.1 : 3, lookY = F === "face" ? 1.7 : F === "head" ? 1.85 : 1.2;
      // más lejos de 6,8 los edificios se meten entre la cámara y Vectorcito
      const d = shop && hubH > 0 ? THREE.MathUtils.clamp(frameH / (2 * Math.tan((camera.fov * Math.PI) / 360) * (F === "face" || F === "head" ? 0.42 : 0.62) * hubH), 3.8, 6.8) : wide ? 8.4 : 9.6;
      const want = new THREE.Vector3(Math.sin(a) * d, shop ? lookY + d * 0.13 : wide ? 2.2 : 2.6, Math.cos(a) * d);
      const right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
      // Se mira un poco al lado de Vectorcito para que él caiga justo en el centro del escenario libre (hubCx, hubCy: fracciones de pantalla)
      const target = new THREE.Vector3(0, shop ? lookY : 1.15, 0), k = 2 * Math.tan((camera.fov * Math.PI) / 360) * d;
      if (wide) target.addScaledVector(right, (0.5 - hubCx) * k * camera.aspect);
      else target.y -= (0.5 - hubCy) * k;
      // al llegar desde otra vista la cámara se desliza en vez de saltar
      if (prevMode !== "hub") { smoothPos.copy(prevMode === "atlas" ? camera.position : want); smoothLook.copy(prevMode === "atlas" ? lookAhead(camera) : target); }
      const f = 1 - Math.exp(-dt * 5);
      smoothPos.lerp(want, f); smoothLook.lerp(target, f);
      camera.position.copy(smoothPos); camera.lookAt(smoothLook);
    } else if (mode === "shop") {
      // gancho de pruebas: window.__shopCam = { a, d, y, ly } fija la cámara para sacar primeros planos de cada accesorio (no se usa en el juego)
      const dbg = (window as unknown as { __shopCam?: { a: number; d: number; y: number; ly: number; lx?: number; lz?: number } }).__shopCam;
      const a = dbg ? dbg.a : time * 0.45; // da la vuelta completa para ver todos los accesorios, por delante y por detrás
      camera.position.set((dbg?.lx ?? 0) + Math.sin(a) * (dbg?.d ?? 8.5), dbg?.y ?? 1.6, (dbg?.lz ?? 0) + Math.cos(a) * (dbg?.d ?? 8.5));
      camera.lookAt(dbg?.lx ?? 0, dbg?.ly ?? -0.1, dbg?.lz ?? 0);
    } else if (mode === "menu") {
      const wide = camera.aspect > 1.2;
      camera.position.set(Math.sin(time * 0.25) * (wide ? 3 : 6), wide ? 2.6 : 3.2, 8);
      // en pantallas anchas Vectorcito queda a la derecha; en teléfonos verticales, abajo, fuera de los botones
      camera.lookAt(wide ? -4.6 : 0, wide ? 1.7 : camera.aspect < 0.75 ? 6.1 : 3.4, 0);
    } else {
      camera.position.set(0, (kbdOn ? 2.3 : 3) + progress * 0.4, 7.5);
      camera.lookAt(0, kbdOn ? 2.6 : 4.4, -6);
    }
    // iPhone y iPad: el teclado de pantalla tapa la parte de abajo del lienzo. La escena se encuadra en lo que queda a la vista
    const seen = mode === "play" && window.visualViewport && window.visualViewport.scale === 1 ? window.visualViewport.height : innerHeight;
    if (mode === "play" && kbdOn && free) { // con las teclas abiertas: tan lejos como haga falta para que quepa, y centrado en la franja libre
      const d = THREE.MathUtils.clamp((seen * 3) / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(40, (free.bottom - free.top) * 0.86)), 7.5, 22);
      camera.position.set(0, 1.5 + d * 0.13, d); camera.lookAt(0, 1.4, 0);
      camera.aspect = innerWidth / seen; camera.setViewOffset(innerWidth, seen, 0, seen / 2 - (free.top + free.bottom) / 2, innerWidth, innerHeight);
    } else if (innerHeight - seen > 100) { camera.aspect = innerWidth / seen; camera.setViewOffset(innerWidth, seen, 0, 0, innerWidth, innerHeight); }
    else if (camera.view?.enabled) { camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
    prevMode = mode;
    if (shake > 0 && !reduce && mode !== "shop") { // la cámara se sacude con el error
      const m = shake * shake * 0.35;
      camera.position.x += (Math.random() - 0.5) * m; camera.position.y += (Math.random() - 0.5) * m;
      camera.rotation.z += (Math.random() - 0.5) * m * 0.06;
    }
    renderer.info.reset();
    const tR = performance.now();
    perf.mark("update", tR - tA);
    if (!perf.exp.noRender) {
      const q = tq && perf.recording() && gpuQs.length < 8 ? gl2.createQuery() : null;
      if (q && tq) gl2.beginQuery(tq.TIME_ELAPSED_EXT, q);
      if (icon.on) {
        scene.background = new THREE.Color(icon.bg); scene.fog = null;
        const c = icon.cam; if (c) { camera.position.set(c.lx + Math.sin(c.a) * c.d, c.y, c.lz + Math.cos(c.a) * c.d); camera.lookAt(c.lx, c.ly, c.lz); }
      }
      if (composer && !icon.on) composer.render(); else renderer.render(scene, camera);
      if (q && tq) { gl2.endQuery(tq.TIME_ELAPSED_EXT); gpuQs.push(q); }
    }
    perf.mark("render", performance.now() - tR);
    gpuPoll();
    requestAnimationFrame(tick);
  };
  tick();

  let themeNow: Diff | "menu" = "menu";
  // Herramienta para generar iconos (scripts/render-icons.cjs): muestra solo un accesorio sobre un fondo liso. No se usa en el juego.
  (window as unknown as { __icon: unknown }).__icon = {
    start(id: string, withHero = false) {
      icon.on = true; icon.bg = 0x000000; hidden.length = 0;
      scene.add(iconFill); // luz de frente (la luz del juego da desde atrás) y más intensidad: los iconos salen más vivos
      for (const c of scene.children) if ((c as THREE.Light).isLight && c !== iconFill) (c as THREE.Light).intensity *= 1.5;
      for (const c of scene.children) if (c !== hero.group && !(c as THREE.Light).isLight && c.visible) { c.visible = false; hidden.push(c); }
      hero.solo(id, withHero);
    },
    bg(hex: number) { icon.bg = hex; },
    cam(c: { a: number; d: number; y: number; ly: number; lx: number; lz: number }) { icon.cam = c; },
    box: (id: string) => hero.box(id),
    stop() { icon.on = false; icon.cam = null; scene.background = null; scene.remove(iconFill); for (const c of scene.children) if ((c as THREE.Light).isLight) (c as THREE.Light).intensity /= 1.5; hidden.forEach((c) => (c.visible = true)); hero.solo(null); },
  };
  return {
    /** Costo de dibujar el último cuadro (para medir rendimiento). */
    stats() { const i = renderer.info; return { pr: +renderer.getPixelRatio().toFixed(2), calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures }; },
    theme(d: Diff | "menu", place = 0) { themeNow = d; world.setTheme(d as Theme, place); },
    /** Tema y modo actuales (para las pruebas). */
    now: () => ({ theme: themeNow, mode }),
    mode(m: Mode) { mode = m; progress = 0; world.setProgress(0); },
    /** Menú principal: gira o no, y dónde queda el centro del escenario libre (fracciones de la pantalla). */
    hub(spin: boolean, cx: number, cy: number, focus: ShopFocus = "spin", h = 0) { hubSpin = spin; hubCx = cx; hubCy = cy; hubFocus = focus; hubH = h; },
    /** Mapa 3D (src/atlas3d.ts). `lift`: cuánto se sube la vista para dejar libre la parte de abajo. */
    atlas: Object.assign(atlas, { lift(v: number) { atlasLift = v; } }),
    /** Muestra lo que lleva puesto el jugador: accesorios, color y estela. */
    dress(worn: Record<string, string | undefined>) {
      const ids = Object.values(worn).filter((x): x is string => !!x);
      hero.dress(ids);
      const item = ITEMS.find((i) => ids.includes(i.id) && i.slot === "trail");
      trailOn = !!item;
      fx.set(item?.id ?? null, item?.shape ?? "dot");
      world.setTrail(typeof item?.trail === "number" ? item.trail : null);
    },
    /** Con teclado de colores abajo, Vectorcito se ve en el espacio libre del medio (`gap`: dónde empieza y acaba, en px). */
    layout(kbd: boolean, gap: { top: number; bottom: number } | null = null) { kbdOn = kbd; free = gap; },
    progress(p: number) { progress = p; world.setProgress(p); },
    key() { hop = 1; },
    word() { boost = 1; jump = 1; burst(0x17ff93, 14, 4); },
    error() { shake = 1; sad = 1.2; flash = 1; wave = 1; burst(0xff5050, 18, 4.5); },
    win() { celebrate = 1; burst(0xffc107, 40, 8); burst(0x17ff93, 30, 6); },
  };
}
