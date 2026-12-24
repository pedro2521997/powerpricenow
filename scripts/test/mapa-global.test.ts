import { describe, expect, it } from "vitest";
import { paisDe, paisesEn, paisesRuta } from "../../apps/global/src/scripts/mapa/paises";
import { DE_SERIE, normalizar } from "../../apps/global/src/scripts/mapa/preferencias";
import { aSitios } from "../../apps/global/src/scripts/mapa/geocodificar";
import { conDescuento, costeReal } from "../../apps/global/src/lib/ahorro";
import { TEXTOS_O } from "../../apps/global/src/lib/textos-mapa-opciones";

describe("países del mapa", () => {
  it("sabe en qué país cae cada ciudad", () => {
    const ciudades: [string, [number, number], string | null][] = [
      ["Madrid", [-3.7, 40.42], "ES"], ["Vigo", [-8.72, 42.24], "ES"], ["Badajoz", [-6.97, 38.88], "ES"], ["Palma", [2.65, 39.57], "ES"], ["Las Palmas", [-15.43, 28.12], "ES"], ["Barcelona", [2.17, 41.39], "ES"],
      ["Lisboa", [-9.14, 38.72], "PT"], ["Oporto", [-8.61, 41.15], "PT"], ["Faro", [-7.93, 37.02], "PT"],
      ["París", [2.35, 48.86], "FR"], ["Niza", [7.26, 43.7], "FR"], ["Lille", [3.06, 50.63], "FR"], ["Estrasburgo", [7.75, 48.57], "FR"], ["Ajaccio", [8.74, 41.92], "FR"], ["Brest", [-4.49, 48.39], "FR"],
      ["Roma", [12.5, 41.9], "IT"], ["Turín", [7.69, 45.07], "IT"], ["Palermo", [13.36, 38.12], "IT"], ["Cagliari", [9.11, 39.22], "IT"], ["Trieste", [13.77, 45.65], "IT"], ["Lecce", [18.17, 40.35], "IT"],
      ["Múnich", [11.58, 48.14], null], ["Zúrich", [8.54, 47.37], null], ["Bruselas", [4.35, 50.85], null], ["Londres", [-0.12, 51.5], null],
    ];
    expect(ciudades.map(([n, c]) => [n, paisDe(c)])).toEqual(ciudades.map(([n, , cc]) => [n, cc]));
  });
  it("solo ve los países que asoman en pantalla", () => {
    expect(paisesEn([-9.3, 38.6, -9, 38.8])).toEqual(["PT"]);
    expect(paisesEn([-4, 40.2, -3.4, 40.6])).toEqual(["ES"]);
    expect(paisesEn([-2.2, 43.1, -1.3, 43.6]).sort()).toEqual(["ES", "FR"]);
    expect(paisesEn([13, 52.3, 13.8, 52.7])).toEqual([]);
  });
  it("una ruta de Múnich a Barcelona cruza Francia y España", () => {
    expect(paisesRuta([[11.58, 48.14], [8.54, 47.37], [6.2, 46.1], [4.83, 45.76], [3, 42.6], [2.9, 42.2], [2.17, 41.39]]).sort()).toEqual(["ES", "FR"]);
  });
});

describe("ajustes guardados", () => {
  it("sin nada guardado, los de serie", () => expect(normalizar(null)).toEqual(DE_SERIE));
  it("descarta valores raros y conserva los buenos", () => {
    const r = normalizar({ litros: -3, consumo: 7.2, estilo: "neon" as never, descuentos: { repsol: 5, shell: -2, bp: "x" as never }, marcas: ["repsol", 3 as never], vecinos: false });
    expect(r).toEqual({ ...DE_SERIE, consumo: 7.2, descuentos: { repsol: 5 }, marcas: ["repsol"], vecinos: false });
  });
});

describe("ahorro", () => {
  it("aplica el descuento en céntimos por litro", () => {
    expect(conDescuento(1.459, 5)).toBe(1.409);
    expect(conDescuento(1.459)).toBe(1.459);
  });
  it("ir más lejos solo compensa si ahorra más de lo que gasta", () => {
    const coche = { litros: 50, consumo: 6.5 };
    expect(costeReal(1.4, 3, coche)).toBeLessThan(costeReal(1.5, 0, coche));
    expect(costeReal(1.49, 10, coche)).toBeGreaterThan(costeReal(1.5, 0, coche));
  });
});

describe("direcciones", () => {
  it("sin repetidos y con la ciudad y el país", () => {
    const f = (p: object) => ({ geometry: { coordinates: [11.5, 48.1] as [number, number] }, properties: p });
    const r = aSitios([f({ name: "München", country: "Deutschland", osm_key: "place", state: "Bayern" }), f({ name: "München", country: "Deutschland", osm_key: "place", state: "Bayern" }), f({ street: "Marienplatz", housenumber: "1", city: "München", country: "Deutschland" }), f({})]);
    expect(r.map((x) => `${x.nombre} · ${x.detalle}`)).toEqual(["München · Bayern, Deutschland", "Marienplatz 1 · München, Deutschland"]);
  });
});

describe("textos de las opciones", () => {
  it("todos los idiomas tienen los mismos huecos que el español", () => {
    const huecos = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const [lang, t] of Object.entries(TEXTOS_O))
      for (const [k, v] of Object.entries(t)) {
        expect(v, `${lang}.${k}`).not.toBe("");
        expect(huecos(v), `${lang}.${k}`).toEqual(huecos(TEXTOS_O.es[k as keyof typeof t]));
      }
  });
});
