// Cuánto cuesta de verdad repostar en una gasolinera: el combustible más el que se gasta en ir y volver.
// Lo usan las listas del mapa («¿compensa ir más lejos?»).

/** Por carretera se recorre más que en línea recta: factor medio habitual. */
export const RODEO = 1.3;

export interface Coche {
  /** Litros de cada repostaje */
  litros: number;
  /** l/100 km */
  consumo: number;
}

/** Coste (€) de llenar `litros` a `precio` yendo a `km` en línea recta y volviendo. */
export function costeReal(precio: number, km: number, c: Coche): number {
  const ida = km * RODEO;
  return precio * (c.litros + (2 * ida * c.consumo) / 100);
}

/** Precio con el descuento propio (céntimos por litro); nunca negativo. */
export const conDescuento = (precio: number, centimos = 0): number => Math.max(0, Math.round((precio - centimos / 100) * 1000) / 1000);
