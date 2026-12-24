// Horarios de las gasolineras en un formato común, corto, que entienden el script de descarga
// (scripts/estaciones-global.mjs) y el mapa del navegador.
//
//  "24"                      → abierta siempre
//  "0600-2200;…;" (7 días)   → de lunes a domingo, separados por «;»; vacío = cerrada; varios tramos con «+»;
//                              «24» = todo el día. «0600-0200» cierra a las 2 del día siguiente.
//  null                      → no se sabe

const DIA = 1440;
const DIAS_ES = ["L", "M", "X", "J", "V", "S", "D"];

/** «7:30», «07.30», «07:30:00» → «0730» */
const hm = (s) => {
  const m = /^\s*(\d{1,2})[:.](\d{2})/.exec(s ?? "");
  return m && Number(m[1]) <= 24 && Number(m[2]) < 60 ? m[1].padStart(2, "0") + m[2] : null;
};
const minutos = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(2));

/** Junta los tramos de cada día. `dias`: 7 listas de [desde, hasta] («0600», «2200»), o "24". */
function componer(dias) {
  const l = dias.map((d) => {
    if (d === "24") return "24";
    // «00:00-23:59» y «00:00-00:00» son todo el día.
    if (d.some(([a, b]) => a === "0000" && ["2359", "0000", "2400"].includes(b))) return "24";
    return d.map(([a, b]) => `${a}-${b === "2400" || b === "2359" ? "0000" : b}`).join("+");
  });
  if (l.every((x) => x === "24")) return "24";
  return l.every((x) => !x) ? null : l.join(";");
}

/** Ministerio español: «L-V: 07:00-14:00 y 16:00-20:00; S: 09:00-14:00». */
export function horarioEs(texto) {
  const dias = [[], [], [], [], [], [], []];
  const partes = String(texto ?? "").split(";").map((x) => x.trim()).filter(Boolean);
  // Unas trescientas ponen solo el lunes: es un dato incompleto, no gasolineras que abren un día por semana.
  if (!partes.length || (partes.length === 1 && /^[LMXJVSD]:/.test(partes[0]))) return null;
  for (const p of partes) {
    const m = /^([LMXJVSD])(?:-([LMXJVSD]))?:\s*(.+)$/.exec(p);
    if (!m) return null;
    const a = DIAS_ES.indexOf(m[1]);
    const b = m[2] ? DIAS_ES.indexOf(m[2]) : a;
    let tramos = "24";
    if (!/^24H$/i.test(m[3])) {
      tramos = m[3].split(/\s+y\s+/).map((t) => t.split("-").map(hm));
      if (tramos.some((t) => t.length !== 2 || !t[0] || !t[1])) return null;
    }
    for (let d = a; d <= b; d++) dias[d] = tramos;
  }
  return componer(dias);
}

/** Francia: JSON con los siete días y si hay surtidor automático las 24 h (se paga con tarjeta aunque esté cerrada). */
export function horarioFr(texto) {
  let j = texto;
  try {
    if (typeof texto === "string") j = JSON.parse(texto);
  } catch {
    return null;
  }
  if (!j) return null;
  if (j["@automate-24-24"] === "1") return "24";
  const dias = [[], [], [], [], [], [], []];
  for (const d of [j.jour ?? []].flat()) {
    const i = Number(d["@id"]) - 1;
    if (!(i >= 0 && i < 7) || d["@ferme"] === "1") continue;
    dias[i] = [d.horaire ?? []].flat().map((h) => [hm(h["@ouverture"]), hm(h["@fermeture"])]).filter(([a, b]) => a && b && !(a === b && a !== "0000"));
  }
  return componer(dias);
}

/** Tramos de un día en minutos; los que pasan de medianoche terminan más allá de 1440. */
function tramosDe(h, dia) {
  if (h === "24") return [[0, DIA]];
  const x = h.split(";")[dia] ?? "";
  if (x === "24") return [[0, DIA]];
  return x.split("+").filter(Boolean).map((t) => {
    const [a, b] = t.split("-").map(minutos);
    return [a, b <= a ? b + DIA : b];
  });
}

/**
 * ¿Está abierta? `dia` 0 = lunes, `min` = minutos desde medianoche (hora de la gasolinera).
 * `hasta`: minuto del día en que cierra («1320»); `desde`: a qué hora abre y dentro de cuántos días.
 */
export function estadoHorario(h, dia, min) {
  if (!h) return null;
  if (h === "24") return { abierta: true, siempre: true };
  const ayer = tramosDe(h, (dia + 6) % 7).map(([a, b]) => [a - DIA, b - DIA]);
  const hoy = tramosDe(h, dia);
  let tramo = [...ayer, ...hoy].find(([a, b]) => min >= a && min < b);
  if (tramo) {
    // Si cierra a medianoche y mañana abre a las 0:00, sigue abierta: se encadena.
    let fin = tramo[1];
    for (let d = 1; d <= 7 && fin === d * DIA; d++) {
      const sig = tramosDe(h, (dia + d) % 7).find(([a]) => a === 0);
      if (!sig) break;
      fin = d * DIA + sig[1];
    }
    return { abierta: true, hasta: fin % DIA, dias: Math.floor((fin - 1) / DIA) };
  }
  for (let d = 0; d < 7; d++) {
    const t = tramosDe(h, (dia + d) % 7).filter(([a]) => d > 0 || a > min).sort((x, y) => x[0] - y[0])[0];
    if (t) return { abierta: false, desde: t[0], dias: d };
  }
  return { abierta: false };
}

/** Día (0 = lunes) y minuto actuales en una zona horaria. */
export function ahoraEn(tz, fecha = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(fecha).map((x) => [x.type, x.value]));
  return { dia: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday), min: Number(p.hour) * 60 + Number(p.minute) };
}

/** Lista de horarios distintos y, para cada gasolinera, cuál es el suyo (-1 si no se sabe): ocupa mucho menos. */
export function empaquetar(horarios) {
  const h = [];
  const idx = new Map();
  const hi = horarios.map((x) => {
    if (!x) return -1;
    if (!idx.has(x)) idx.set(x, h.push(x) - 1);
    return idx.get(x);
  });
  return { h, hi };
}
