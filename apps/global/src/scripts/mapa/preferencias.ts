// Lo que cada visitante guarda en su navegador para el mapa: su coche, sus descuentos, los filtros, el aspecto del
// mapa y sus gasolineras favoritas. Nada de esto se envía a ningún sitio.

export type Estilo = "positron" | "liberty" | "dark";
export type Nav = "" | "google" | "apple" | "waze";
export type OrdenCerca = "distancia" | "precio" | "compensa";
export type OrdenRuta = "precio" | "paso" | "compensa";

export interface Preferencias {
  litros: number;
  consumo: number;
  /** id de la marca → céntimos por litro */
  descuentos: Record<string, number>;
  estilo: Estilo;
  colores: "pais" | "zona";
  nav: Nav;
  vecinos: boolean;
  recordar: boolean;
  abiertas: boolean;
  siempre: boolean;
  sinAutopista: boolean;
  /** Marcas elegidas en los filtros (ids); vacío = todas */
  marcas: string[];
  ordenCerca: OrdenCerca;
  ordenRuta: OrdenRuta;
}

export const DE_SERIE: Preferencias = {
  litros: 50, consumo: 6.5, descuentos: {}, estilo: "positron", colores: "pais", nav: "", vecinos: true, recordar: true,
  abiertas: false, siempre: false, sinAutopista: false, marcas: [], ordenCerca: "distancia", ordenRuta: "precio",
};

/** Lee y escribe JSON en localStorage; en navegación privada o sin permiso no guarda nada, pero tampoco falla. */
export function leer<T>(clave: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? "null") as T | null;
  } catch {
    return null;
  }
}
export function guardar(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    /* sin almacenamiento */
  }
}

const entre = (v: unknown, min: number, max: number, si: number) => (typeof v === "number" && v >= min && v <= max ? v : si);

/** Lo guardado, validado campo a campo: un valor raro o de otra versión no rompe el mapa. */
export function normalizar(g: Partial<Preferencias> | null): Preferencias {
  const d = DE_SERIE;
  const uno = <T extends string>(v: unknown, de: readonly T[], si: T): T => (de.includes(v as T) ? (v as T) : si);
  const bool = (v: unknown, si: boolean) => (typeof v === "boolean" ? v : si);
  g ??= {};
  return {
    litros: entre(g.litros, 1, 2000, d.litros),
    consumo: entre(g.consumo, 1, 60, d.consumo),
    descuentos: Object.fromEntries(Object.entries(g.descuentos ?? {}).filter(([, c]) => typeof c === "number" && c > 0 && c <= 100)),
    estilo: uno(g.estilo, ["positron", "liberty", "dark"], d.estilo),
    colores: uno(g.colores, ["pais", "zona"], d.colores),
    nav: uno(g.nav, ["", "google", "apple", "waze"], d.nav),
    vecinos: bool(g.vecinos, d.vecinos),
    recordar: bool(g.recordar, d.recordar),
    abiertas: bool(g.abiertas, false),
    siempre: bool(g.siempre, false),
    sinAutopista: bool(g.sinAutopista, false),
    marcas: Array.isArray(g.marcas) ? g.marcas.filter((x) => typeof x === "string") : [],
    ordenCerca: uno(g.ordenCerca, ["distancia", "precio", "compensa"], d.ordenCerca),
    ordenRuta: uno(g.ordenRuta, ["precio", "paso", "compensa"], d.ordenRuta),
  };
}
