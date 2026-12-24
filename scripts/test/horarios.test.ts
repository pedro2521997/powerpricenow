import { describe, expect, it } from "vitest";
// @ts-expect-error módulo .mjs sin tipos
import { ahoraEn, empaquetar, estadoHorario, horarioEs, horarioFr } from "../../apps/global/src/lib/horarios.mjs";
import { conDescuento, costeReal } from "../../apps/global/src/lib/ahorro";

const hm = (h: number, m = 0) => h * 60 + m;

describe("Horarios de las gasolineras", () => {
  it("lee los del Ministerio español", () => {
    expect(horarioEs("L-D: 24H")).toBe("24");
    expect(horarioEs("L-D: 00:00-23:59")).toBe("24");
    expect(horarioEs("L-V: 7:00-14:00 y 16:00-20:00; S: 09:00-14:00")).toBe(`${"0700-1400+1600-2000;".repeat(5)}0900-1400;`);
    expect(horarioEs("L: 06:00-22:00")).toBeNull(); // solo el lunes: dato incompleto
    expect(horarioEs("")).toBeNull();
    expect(horarioEs("consultar")).toBeNull();
  });

  it("lee los franceses, con surtidor automático o sin él", () => {
    expect(horarioFr('{"@automate-24-24":"1","jour":[]}')).toBe("24");
    const jour = (id: number, x: object) => ({ "@id": String(id), "@ferme": "", ...x });
    const h = { horaire: { "@ouverture": "08.00", "@fermeture": "19.30" } };
    expect(horarioFr({ "@automate-24-24": "", jour: [jour(1, h), jour(2, { horaire: [{ "@ouverture": "08.00", "@fermeture": "12.00" }, { "@ouverture": "14.00", "@fermeture": "19.00" }] }), jour(7, { "@ferme": "1", ...h })] })).toBe("0800-1930;0800-1200+1400-1900;;;;;");
    expect(horarioFr({ "@automate-24-24": "", jour: [jour(1, {}), jour(2, {})] })).toBeNull();
    expect(horarioFr("no es json")).toBeNull();
  });

  it("sabe si está abierta y cuándo cambia", () => {
    const h = horarioEs("L-V: 07:00-14:00 y 16:00-20:00; S: 09:00-14:00");
    expect(estadoHorario(h, 0, hm(8))).toMatchObject({ abierta: true, hasta: hm(14) });
    expect(estadoHorario(h, 0, hm(15))).toMatchObject({ abierta: false, desde: hm(16), dias: 0 });
    expect(estadoHorario(h, 5, hm(15))).toMatchObject({ abierta: false, desde: hm(7), dias: 2 }); // sábado tarde → lunes
    expect(estadoHorario("24", 3, 10)).toEqual({ abierta: true, siempre: true });
    expect(estadoHorario(null, 3, 10)).toBeNull();
  });

  it("entiende los horarios que pasan de medianoche", () => {
    const h = horarioEs("L-D: 06:00-02:00");
    expect(estadoHorario(h, 2, hm(1))).toMatchObject({ abierta: true, hasta: hm(2) });
    expect(estadoHorario(h, 2, hm(3))).toMatchObject({ abierta: false, desde: hm(6) });
    expect(estadoHorario(horarioEs("L-D: 06:00-00:00"), 2, hm(23, 50))).toMatchObject({ abierta: true, hasta: 0 });
    // Viernes 24 h y sábado hasta las 22:00: el viernes por la noche cierra el sábado a las 22:00.
    expect(estadoHorario(horarioEs("L-V: 24H; S: 00:00-22:00; D: 06:00-00:00"), 4, hm(23))).toMatchObject({ abierta: true, hasta: hm(22), dias: 1 });
  });

  it("usa la hora de la gasolinera, no la del visitante", () => {
    const f = new Date("2026-12-24T23:30:00Z");
    expect(ahoraEn("Europe/Madrid", f)).toEqual({ dia: 4, min: 30 });
    expect(ahoraEn("Atlantic/Canary", f)).toEqual({ dia: 3, min: hm(23, 30) });
  });

  it("agrupa los horarios repetidos", () => {
    expect(empaquetar(["24", null, "24", "x"])).toEqual({ h: ["24", "x"], hi: [0, -1, 0, 1] });
  });
});

describe("¿Compensa ir más lejos?", () => {
  const coche = { litros: 50, consumo: 7 };
  it("suma el combustible del viaje de ida y vuelta", () => {
    expect(costeReal(1.5, 0, coche)).toBe(75);
    // 10 km en línea recta ≈ 26 km de ida y vuelta ≈ 1,82 l
    expect(costeReal(1.5, 10, coche)).toBeCloseTo(77.73, 2);
    // 5 céntimos menos a 10 km: casi todo el ahorro se va en el viaje
    expect(costeReal(1.45, 10, coche)).toBeGreaterThan(costeReal(1.5, 0, coche));
  });
  it("aplica el descuento en céntimos por litro", () => {
    expect(conDescuento(1.459, 10)).toBe(1.359);
    expect(conDescuento(1.459)).toBe(1.459);
    expect(conDescuento(0.05, 10)).toBe(0);
  });
});
