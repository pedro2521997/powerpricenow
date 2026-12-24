// Publicaciones extra de los canales de Telegram (las usa scripts/redes.mjs). Solo Telegram: en X cada tuit cuesta.
//
//   por la mañana, contenido del día · gasolina y diésel de hoy · provincia del día
//
// El contenido del día de powerpricenow no necesita los precios del Ministerio (lunes, Europa; miércoles, lo que se
// ahorra en un depósito; domingo, la semana; el resto, una guía): así el canal no se queda callado si fallan.
//
// Todo sale de datos reales: data/ del repositorio y /data/bot-es/ de la web.

import { existsSync, readFileSync, readdirSync } from "node:fs";

const DATA = new URL("../data/", import.meta.url);
const GUIAS_COCHE = new URL("../apps/global/src/guias/es/", import.meta.url);
const LUZ = "https://comparadortarifaluz.es";
const PPN = "https://powerpricenow.com";

const num = (v, d = 3) => v.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const sumarDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const fechaLarga = (f) => new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(`${f}T12:00:00Z`)).replace(",", "");
/** Número de día (para rotar aparatos, guías y provincias sin repetir en semanas). */
const nDia = (f) => Math.floor(Date.parse(`${f}T12:00:00Z`) / 864e5);
export const diaSemana = (f) => new Date(`${f}T12:00:00Z`).getUTCDay();

async function json(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

// ---------------- Canal powerpricenow: contenido del día ----------------

function guias(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => {
      const t = readFileSync(new URL(f, dir), "utf8");
      const campo = (k) => t.match(new RegExp(`^${k}: "(.*)"$`, "m"))?.[1]?.replace(/\\"/g, '"');
      return { slug: f.slice(0, -3), titulo: campo("titulo"), respuesta: campo("respuesta") };
    })
    .filter((g) => g.titulo && g.respuesta);
}

/** Resúmenes diarios de gasolineras guardados, del más antiguo al más reciente, entre dos fechas (incluidas). */
function resumenes(desde, hasta) {
  const dir = new URL("carburantes/resumen/", DATA);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((f) => f.slice(0, 10))
    .filter((f) => f >= desde && f <= hasta)
    .sort()
    .map((f) => JSON.parse(readFileSync(new URL(`${f}.json`, dir), "utf8")));
}

/** Lunes: la gasolina en España, sus vecinos y Europa (boletín semanal de la Comisión Europea). */
export function cocheEuropa() {
  const d = JSON.parse(readFileSync(new URL("carburantes-ue.json", DATA), "utf8"));
  const v = (cc, k) => d.conImpuestos[cc]?.[k]?.at(-1) ?? null;
  const pais = (cc) => new Intl.DisplayNames(["es"], { type: "region" }).of(cc === "EL" ? "GR" : cc);
  const orden = Object.keys(d.conImpuestos).filter((cc) => cc !== "EU" && v(cc, "euro95") != null).sort((a, b) => v(a, "euro95") - v(b, "euro95"));
  const puesto = orden.indexOf("ES") + 1;
  if (!puesto || orden.length < 15) return null;
  const linea = (cc) => `${pais(cc)}: ${num(v(cc, "euro95"))} €/l${v(cc, "diesel") != null ? ` · diésel ${num(v(cc, "diesel"))}` : ""}`;
  return {
    texto: [
      `🇪🇺 <b>La gasolina en Europa esta semana</b>`,
      ``,
      `España es el ${puesto}.º país más barato de ${orden.length} para la gasolina 95.`,
      ``,
      `🇪🇸 ${linea("ES")}`,
      v("FR", "euro95") != null ? `🇫🇷 ${linea("FR")}` : null,
      v("PT", "euro95") != null ? `🇵🇹 ${linea("PT")}` : null,
      ``,
      `🟢 La más barata: ${linea(orden[0])}`,
      `🔴 La más cara: ${linea(orden.at(-1))}`,
      ``,
      `Media de la semana del ${fechaLarga(d.semanas.at(-1))}, con impuestos (Comisión Europea).`,
    ]
      .filter((x) => x != null)
      .join("\n"),
    botones: [[{ text: "🌍 Todos los países", url: `${PPN}/es/carburantes-europa/` }], [{ text: "🗺️ Mapa de gasolineras", url: `${PPN}/es/mapa-gasolineras/` }]],
  };
}

/** Miércoles: cuánto cambia llenar 50 litros según la provincia. Solo con precios de los dos últimos días. */
function cocheDeposito(hoy) {
  const r = resumenes(sumarDias(hoy, -1), hoy).at(-1);
  if (!r) return null;
  const nombres = JSON.parse(readFileSync(new URL("provincias.json", DATA), "utf8")).provincias;
  const bloque = (k, titulo) => {
    // Canarias, Ceuta y Melilla tienen otros impuestos: no se comparan.
    const l = Object.entries(r.provincias)
      .filter(([c, p]) => !["35", "38", "51", "52"].includes(c) && p[k]?.n >= 15 && nombres[c])
      .map(([c, p]) => ({ n: nombres[c].nombre, m: p[k].media }))
      .sort((a, b) => a.m - b.m);
    if (l.length < 10) return [];
    const [a, z] = [l[0], l.at(-1)];
    return [``, `<b>${titulo}</b>`, `🟢 ${esc(a.n)}: ${num(a.m * 50, 2)} €`, `🔴 ${esc(z.n)}: ${num(z.m * 50, 2)} € (${num((z.m - a.m) * 50, 2)} € más)`];
  };
  const filas = [...bloque("g95", "Gasolina 95"), ...bloque("diesel", "Diésel")];
  if (!filas.length) return null;
  return {
    texto: [`💶 <b>¿Cuánto cuesta llenar 50 litros?</b>`, `Precio medio por provincia, ${fechaLarga(r.fecha)}`, ...filas, ``, `Dentro de una misma ciudad también hay mucha diferencia: mira el mapa antes de repostar.`].join("\n"),
    botones: [[{ text: "🗺️ La más barata cerca de ti", url: `${PPN}/es/mapa-gasolineras/` }], [{ text: "📍 Por provincia", url: `${PPN}/es/gasolineras-baratas/` }]],
  };
}

/** Domingo: cómo ha cambiado el precio en la semana, si hay datos del principio y del final. */
function cocheSemana(hoy) {
  const s = resumenes(sumarDias(hoy, -7), hoy);
  if (s.length < 4 || s[0].fecha > sumarDias(hoy, -5) || s.at(-1).fecha < sumarDias(hoy, -1)) return null;
  const [a, z] = [s[0], s.at(-1)];
  const linea = (k, n) => {
    const x = a.nacional[k].media, y = z.nacional[k].media, c = (y - x) * 100;
    return `${c > 0.05 ? "🔴" : c < -0.05 ? "🟢" : "⚪"} ${n}: ${num(y)} €/l (${Math.abs(c) < 0.05 ? "igual" : `${num(Math.abs(c), 1)} céntimos ${c > 0 ? "más" : "menos"}`}; llenar 50 litros, ${num(y * 50, 2)} €)`;
  };
  return {
    texto: [`📅 <b>El precio de la gasolina esta semana</b>`, `Del ${fechaLarga(a.fecha)} al ${fechaLarga(z.fecha)}, media de España`, ``, linea("g95", "Gasolina 95"), linea("diesel", "Diésel")].join("\n"),
    botones: [[{ text: "⛽ Precio de la gasolina hoy", url: `${PPN}/es/precio-gasolina-hoy/` }], [{ text: "🚚 Precio del diésel hoy", url: `${PPN}/es/precio-gasoil-hoy/` }]],
  };
}

function cocheGuia(hoy) {
  const lista = guias(GUIAS_COCHE);
  if (!lista.length) return null;
  const g = lista[nDia(hoy) % lista.length];
  return {
    texto: [`🚗 <b>${esc(g.titulo)}</b>`, ``, esc(g.respuesta)].join("\n"),
    botones: [[{ text: "📖 Leer la guía completa", url: `${PPN}/es/guide/${g.slug}/` }], [{ text: "⛽ Gasolineras más baratas", url: `${PPN}/es/gasolineras-baratas/` }]],
  };
}

export function publicacionCoche(hoy) {
  const d = diaSemana(hoy);
  const c = (d === 1 ? cocheEuropa() : d === 3 ? cocheDeposito(hoy) : d === 0 ? cocheSemana(hoy) : null) ?? cocheGuia(hoy);
  return c && { clave: "coche", fecha: hoy, redes: ["telegram"], html: true, ...c };
}

// ---------------- Canal powerpricenow: provincia del día ----------------

export async function publicacionProvincia(hoy) {
  const ind = await json(`${PPN}/data/bot-es/indice.json`);
  if (!ind || ind.fecha !== hoy) return null;
  const lista = ind.provincias.filter((p) => p.top95.length && p.g95);
  const p = lista[(nDia(hoy) * 7) % lista.length];
  const u = (ruta) => `${PPN}${ruta}?utm_source=telegram&utm_medium=social&utm_campaign=provincia`;
  // Cada gasolinera: [nombre, municipio, dirección, lat, lon, gasolina 95, diésel, ruta] (apps/global/src/lib/bot-es.ts).
  const top = (lista, k) => lista.map((s, i) => `${["🥇", "🥈", "🥉"][i]} ${num(s[k])} €/l · <a href="${u(s[7])}">${esc(s[0])}</a>, ${esc(s[1])}`);
  const vs = (k) => (p[k].media < ind.nacional[k].media ? "por debajo" : "por encima");
  return {
    clave: "provincia",
    fecha: hoy,
    redes: ["telegram"],
    html: true,
    texto: [
      `📍 <b>Provincia del día: ${esc(p.n)}</b>`,
      ``,
      `Gasolina 95: ${num(p.g95.media)} €/l de media, ${vs("g95")} de la de España (${num(ind.nacional.g95.media)}).`,
      p.diesel ? `Diésel: ${num(p.diesel.media)} €/l, ${vs("diesel")} de la de España (${num(ind.nacional.diesel.media)}).` : ``,
      ``,
      `<b>Gasolina 95 más barata</b>`,
      ...top(p.top95, 5),
      p.topDiesel.length ? `\n<b>Diésel más barato</b>` : ``,
      ...top(p.topDiesel, 6),
      ``,
      `¿No es tu provincia? Mándale tu ubicación al bot y te dice las más baratas cerca de ti.`,
    ]
      .filter((x, i, a) => x !== `` || a[i - 1] !== ``)
      .join("\n"),
    botones: [[{ text: `⛽ Todas las gasolineras de ${p.n}`, url: `${PPN}${p.url}` }], [{ text: "🗺️ Mapa de gasolineras", url: `${PPN}/es/mapa-gasolineras/` }]],
  };
}

// ---------------- Promoción cruzada (una vez por semana) ----------------

/** Sábado: el canal de la luz. (El viernes, el de la luz invita a este: eso lo publica el repositorio de la luz.) */
export function publicacionPromo(hoy) {
  const d = diaSemana(hoy);
  if (d === 6)
    return {
      clave: "luz-promo",
      fecha: hoy,
      redes: ["telegram"],
      html: true,
      texto: [
        `💡 <b>¿Sabes a qué hora sale más barato poner la lavadora?</b>`,
        ``,
        `Con la tarifa regulada (PVPC), entre la hora más cara y la más barata del día la luz puede costar el doble. En nuestro canal hermano, <b>ComparadorTarifaLuz</b>, te lo decimos cada mañana, y cada tarde el precio de mañana.`,
        ``,
        `También publicamos las tarifas más baratas del momento y cuánto cuesta usar cada aparato.`,
      ].join("\n"),
      botones: [[{ text: "⚡ Unirme a ComparadorTarifaLuz", url: "https://t.me/comparadortarifaluz" }], [{ text: "💡 Precio de la luz hoy", url: `${LUZ}/precio-luz-hoy/` }]],
    };
  return null;
}
