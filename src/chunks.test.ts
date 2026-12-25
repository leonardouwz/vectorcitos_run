import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { ACTIVE, advance, BEHIND, createChunks, landIsland, LANDS, landSegment, PLACES, SEG } from "./chunks";
import { CHUNK } from "./kit";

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

  const tris = (m: THREE.Mesh) => m.geometry.attributes.position.count / 3;

  it.each(Object.entries(LANDS))("%s: un tramo por cuadro, una malla cada uno y dentro del presupuesto de triángulos", (_, land) => {
    const c = createChunks(new THREE.Group(), false);
    c.reset(0, land); c.update(0); expect(c.group.children.length).toBe(1);
    for (let i = 0; i < 6; i++) c.update(0);
    expect(c.group.children.length).toBe(PLACES);
    for (const g of c.group.children) { const m = g.children[0] as THREE.Mesh; expect(tris(m)).toBeLessThan(12000); expect(Number.isFinite(m.geometry.boundingSphere!.radius)).toBe(true); }
    const other = Object.values(LANDS).find((l) => l !== land)!; // al cambiar de mapa se sueltan los tramos del anterior
    c.reset(0, other); expect(c.group.children.length).toBe(0);
  });

  it.each(Object.entries(LANDS))("%s: camino de niveles e isla dentro del presupuesto, y cinco nombres en cada idioma", (_, land) => {
    const step = 7.4, path = Array.from({ length: 260 }, (_, i) => new THREE.Vector3(Math.sin(i / 9) * 4.6, 0, 2 - i));
    for (let s = 0; s < 30 / SEG; s++) expect(tris(landSegment(land!, s, step, path, false))).toBeLessThan(9000);
    expect(tris(landIsland(land!, false, false))).toBeLessThan(6000);
    expect(land!.names.es.length).toBe(PLACES); expect(land!.names.en.length).toBe(PLACES); expect(land!.places.length).toBe(PLACES);
  });
});
