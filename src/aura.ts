// Aura de Vectorcito: un resplandor suave a su alrededor (anillo en el suelo, envoltura de luz y partículas).
// Pensado para verse bien sin cegar: todo es translúcido, de movimiento lento y sin parpadeos.
import * as THREE from "three";

export interface AuraStyle {
  c1: number; c2: number;
  /** Anillo girando en el suelo. */
  ring?: boolean;
  /** Envoltura de luz tenue (más visible en el borde). */
  shell?: boolean;
  /** Cómo se mueven las partículas. */
  mode: "orbit" | "rise" | "helix" | "fall" | "stars";
  n: number; size: number; spin: number;
  /** El color recorre todo el arcoíris despacio. */
  rainbow?: boolean;
}

const MAX_N = 48;
const CENTER_Y = 1.1;
const GLOBAL = 0.8; // tope de intensidad de todo el aura (por si se ve muy fuerte)

const common = `uniform float uTime; uniform vec3 uC1; uniform vec3 uC2; uniform float uRainbow; uniform float uOp;
vec3 hsv(float h){ vec3 p = abs(fract(vec3(h) + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0); return clamp(p - 1.0, 0.0, 1.0); }
vec3 tint(float k){ return uRainbow > 0.5 ? mix(hsv(k + uTime * 0.05), vec3(1.0), 0.15) : mix(uC1, uC2, k); }`;

function dot(): THREE.Texture {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,0.55)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createAura() {
  const group = new THREE.Group();
  group.visible = false;
  const uniforms = { uTime: { value: 0 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uRainbow: { value: 0 }, uOp: { value: 1 } };
  const addMat = (vs: string, fs: string) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

  // anillo del suelo: dos aros finos con rayitas que giran
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.5, 96, 1), addMat(
    `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    `${common} varying vec2 vP; void main(){
      float r = length(vP), a = atan(vP.y, vP.x);
      float edge = smoothstep(0.85, 0.95, r) * (1.0 - smoothstep(1.3, 1.5, r));
      float arc = 0.5 + 0.5 * sin(a * 6.0 + uTime * 0.9);
      float thin = smoothstep(0.02, 0.0, abs(r - 1.2)) * 0.9;
      float k = 0.5 + 0.5 * sin(a * 2.0 - uTime * 0.6);
      gl_FragColor = vec4(tint(k), (edge * (0.1 + 0.18 * arc) + thin * 0.4) * uOp);
    }`));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
  group.add(ring);

  // envoltura: brillo suave en el borde, que sube de un color al otro
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.5, 40, 28), addMat(
    `varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = position.y / 1.5 * 0.5 + 0.5; gl_Position = projectionMatrix * mv; }`,
    `${common} varying vec3 vN; varying vec3 vV; varying float vY; void main(){
      float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
      float pulse = 0.9 + 0.1 * sin(uTime * 1.1);
      gl_FragColor = vec4(tint(vY), f * 0.24 * pulse * uOp);
    }`));
  shell.scale.set(0.95, 1.0, 0.95); shell.position.y = CENTER_Y;
  group.add(shell);

  // partículas
  const pos = new Float32Array(MAX_N * 3), col = new Float32Array(MAX_N * 3), phase = Array.from({ length: MAX_N }, (_, i) => (i * 0.61803) % 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pm = new THREE.PointsMaterial({ map: dot(), size: 0.2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 * GLOBAL, sizeAttenuation: true });
  const pts = new THREE.Points(geo, pm);
  pts.frustumCulled = false;
  group.add(pts);

  let st: AuraStyle | null = null;
  const c1 = new THREE.Color(), c2 = new THREE.Color(), tmp = new THREE.Color();
  const paint = (t: number) => {
    if (!st) return;
    for (let i = 0; i < st.n; i++) {
      if (st.rainbow) tmp.setHSL((phase[i] + t * 0.05) % 1, 0.6, 0.62); else tmp.copy(c1).lerp(c2, phase[(i * 7) % MAX_N]);
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    geo.attributes.color.needsUpdate = true;
  };

  return {
    group,
    set(style: AuraStyle | null) {
      st = style; group.visible = !!style;
      if (!style) return;
      c1.set(style.c1); c2.set(style.c2);
      uniforms.uC1.value.copy(c1); uniforms.uC2.value.copy(c2); uniforms.uRainbow.value = style.rainbow ? 1 : 0;
      ring.visible = !!style.ring; shell.visible = !!style.shell;
      geo.setDrawRange(0, style.n); pm.size = style.size;
      paint(0);
    },
    update(time: number, reduce: boolean) {
      if (!st) return;
      const t = reduce ? 0 : time;
      uniforms.uTime.value = t;
      if (st.rainbow) paint(t);
      const { n, spin, mode } = st;
      for (let i = 0; i < n; i++) {
        const p = phase[i], a = p * Math.PI * 2 * 5 + t * spin;
        let x = 0, y = CENTER_Y, z = 0;
        if (mode === "orbit") { const r = 1.15 + 0.12 * Math.sin(p * 40 + t); x = Math.cos(a) * r; z = Math.sin(a) * r; y = CENTER_Y + Math.sin(p * 20 + t * 0.7) * 0.7; }
        else if (mode === "stars") { const r = 1.35 + 0.35 * ((p * 13) % 1); x = Math.cos(a) * r; z = Math.sin(a) * r; y = CENTER_Y + (((p * 7) % 1) - 0.5) * 2.0 + Math.sin(t * 0.5 + p * 30) * 0.1; }
        else if (mode === "rise") { const k = (p + t * 0.1 * (0.6 + 0.8 * ((p * 3) % 1))) % 1, r = 0.7 + 0.4 * ((p * 11) % 1); y = k * 2.4; x = Math.cos(a * 0.3 + k * 2) * r; z = Math.sin(a * 0.3 + k * 2) * r; }
        else if (mode === "fall") { const k = (p + t * 0.08 * (0.6 + 0.8 * ((p * 3) % 1))) % 1, r = 0.6 + 0.7 * ((p * 11) % 1); y = 2.6 - k * 2.6; x = Math.cos(a * 0.5) * r + Math.sin(t + p * 20) * 0.12; z = Math.sin(a * 0.5) * r; }
        else { const k = ((i / 2 | 0) / (n / 2) + t * 0.08) % 1, s = i % 2 ? Math.PI : 0, ang = k * Math.PI * 6 + t * spin * 0.5 + s; y = k * 2.4; x = Math.cos(ang) * 0.95; z = Math.sin(ang) * 0.95; }
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
