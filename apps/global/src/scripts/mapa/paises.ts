// Qué países con mapa se ven en pantalla o cruza una ruta, con contornos aproximados: así solo se descargan las
// gasolineras que hacen falta (mirar Lisboa no baja las 11.000 de España).

export type Punto = [number, number];
/** [oeste, sur, este, norte] */
export type Caja = [number, number, number, number];

const caja = (o: number, s: number, e: number, n: number): Punto[] => [[o, s], [e, s], [e, n], [o, n]];

/** Anillos [lon, lat] de cada país: el continente y las islas, con un pequeño margen. */
const CONTORNOS: Record<string, Punto[][]> = {
  ES: [
    [[-9.4, 43.9], [-1.6, 43.6], [0.7, 42.95], [3.5, 42.6], [3.4, 41.6], [1, 40.4], [4.6, 40.3], [4.5, 39.6], [1.1, 38.4], [-0.4, 37.5], [-2, 36.5], [-5.5, 35.8], [-7.5, 37.1], [-7.5, 37.5], [-7, 38.2], [-7.4, 39.5], [-6.9, 40.3], [-6.9, 41], [-6.3, 41.6], [-6.7, 41.95], [-8.2, 41.8], [-8.95, 41.85], [-9.4, 42.5]],
    caja(-18.3, 27.5, -13.3, 29.5),
    caja(-5.45, 35.8, -5.2, 36),
    caja(-3.05, 35.2, -2.85, 35.4),
  ],
  PT: [
    [[-9.6, 38.5], [-9, 41.95], [-8.1, 42.2], [-6.5, 42], [-6.1, 41.6], [-6.7, 40.9], [-6.8, 40.3], [-7, 39.6], [-6.9, 38.2], [-7.3, 37.5], [-7.3, 36.9], [-9.1, 36.9]],
    caja(-31.5, 36.8, -24.9, 39.9),
    caja(-17.4, 32.5, -16.2, 33.2),
  ],
  FR: [
    [[-5.2, 48.7], [-1.7, 49.8], [1.5, 50.95], [2.6, 51.15], [4.3, 50.1], [6, 49.55], [8.3, 49], [7.6, 47.5], [6.9, 47.3], [6, 46.2], [7.1, 45.95], [7.2, 45.2], [6.6, 45.1], [7.1, 44.2], [7.75, 44.1], [7.5, 43.7], [6.2, 42.9], [3, 43.1], [3.2, 42.4], [0.7, 42.7], [-1.8, 43.3], [-1.3, 44.5], [-1.4, 46], [-2.9, 47.2], [-4.9, 47.8]],
    caja(8.5, 41.3, 9.6, 43.05),
  ],
  IT: [
    [[6.6, 45.1], [7, 45.95], [8, 46.1], [8.5, 46.5], [9.2, 45.9], [9.4, 46.5], [10.5, 46.95], [12.2, 47.1], [13.8, 46.6], [13.85, 45.6], [12.6, 45.2], [12.5, 44.2], [13.7, 43.6], [14.3, 42.5], [16.2, 42], [18.6, 40.1], [17.1, 38.9], [16, 37.8], [15.2, 36.6], [12.3, 37.4], [12.4, 38.3], [15.5, 38.4], [15.5, 40], [13, 41.1], [10.3, 42.4], [9.8, 44], [8.8, 44.2], [7.6, 43.7], [7, 44.2]],
    caja(8.1, 38.8, 9.9, 41.35),
  ],
};

function dentro([x, y]: Punto, anillo: Punto[]): boolean {
  let si = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i];
    const [xj, yj] = anillo[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) si = !si;
  }
  return si;
}

/** País con mapa en el que cae un punto, o null. */
export function paisDe(p: Punto): string | null {
  return Object.keys(CONTORNOS).find((cc) => CONTORNOS[cc].some((a) => dentro(p, a))) ?? null;
}

/** Países con mapa que asoman en una caja. */
export function paisesEn([o, s, e, n]: Caja): string[] {
  const N = 8;
  const puntos: Punto[] = [];
  for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) puntos.push([o + ((e - o) * a) / N, s + ((n - s) * b) / N]);
  return Object.keys(CONTORNOS).filter((cc) =>
    CONTORNOS[cc].some((an) => an.some(([x, y]) => x >= o && x <= e && y >= s && y <= n) || puntos.some((p) => dentro(p, an))),
  );
}

/** Países con mapa por los que pasa una ruta. */
export function paisesRuta(coords: Punto[]): string[] {
  const paso = Math.max(1, Math.floor(coords.length / 400));
  const r = new Set<string>();
  for (let i = 0; i < coords.length; i += paso) {
    const cc = paisDe(coords[i]);
    if (cc) r.add(cc);
  }
  const fin = coords.length ? paisDe(coords[coords.length - 1]) : null;
  if (fin) r.add(fin);
  return [...r];
}

/** Dónde va la etiqueta con el precio medio de cada país. */
export const CENTRO: Record<string, Punto> = { ES: [-2.4, 41.2], PT: [-8.5, 38.3], FR: [2.4, 46.8], IT: [12.4, 42.8] };
