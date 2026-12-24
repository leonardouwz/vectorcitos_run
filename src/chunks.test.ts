import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { ACTIVE, advance, BEHIND, CHUNK, createChunks } from "./chunks";

describe("tramos del mapa", () => {
  it("siempre cubren desde detrás de Vectorcito hasta pasada la niebla, sin huecos ni tramos repetidos", () => {
    const s = { z: BEHIND + 2, order: [0, 1, 2, 3, 4] };
    let entered = 0;
    for (let i = 0; i < 5000; i++) {
      for (const e of advance(s, (i % 7) * 0.13)) { entered++; expect(s.order[ACTIVE - 1]).toBe(e); }
      expect(s.z).toBeGreaterThanOrEqual(BEHIND); // el primero empieza detrás de la cámara (z = 7,5)
      expect(s.z - ACTIVE * CHUNK).toBeLessThanOrEqual(7.5 - 130); // el último llega más allá de la niebla de «Muy fácil»
      expect([...s.order].sort()).toEqual([0, 1, 2, 3, 4]);
    }
    expect(entered).toBeGreaterThan(30);
  });

  it("caben en el presupuesto: un tramo por cuadro, una malla cada uno y pocos triángulos", () => {
    const c = createChunks(new THREE.Group(), false);
    c.update(0, 0); expect(c.group.children.length).toBe(1);
    for (let i = 0; i < 6; i++) c.update(0, 0);
    expect(c.group.children.length).toBe(5);
    const tris = c.group.children.map((g) => (g.children[0] as THREE.Mesh).geometry.attributes.position.count / 3);
    for (const t of tris) expect(t).toBeLessThan(9000);
  });
});
