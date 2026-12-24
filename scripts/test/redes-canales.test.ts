import { describe, expect, it } from "vitest";
// @ts-expect-error módulo .mjs sin tipos
import { publicacionCoche, publicacionPromo } from "../redes-canales.mjs";

describe("canal de powerpricenow", () => {
  it("tiene contenido propio los siete días, sin depender de la red", () => {
    for (let i = 0; i < 7; i++) {
      const f = new Date(Date.parse("2026-12-14T12:00:00Z") + i * 864e5).toISOString().slice(0, 10);
      const c = publicacionCoche(f);
      expect(c.redes).toEqual(["telegram"]);
      expect(c.texto.length).toBeGreaterThan(80);
      expect(c.texto).not.toMatch(/NaN|undefined|null/);
    }
  });

  it("solo invita al canal de la luz los sábados", () => {
    expect(publicacionPromo("2026-12-12").redes).toEqual(["telegram"]);
    expect(publicacionPromo("2026-12-11")).toBeNull();
  });
});
