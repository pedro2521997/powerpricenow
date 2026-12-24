// Mapa de gasolineras en el navegador (MapLibre + teselas de OpenFreeMap, gratis y sin clave). Carga el JSON del
// país (y el de los vecinos cuando asoman o los cruza una ruta) y pinta cada gasolinera con la insignia de su marca
// dentro de un aro del color de su precio (ámbar barato, marrón oscuro caro). Tiene buscador de localidades y
// direcciones, filtros, ajustes propios (coche, descuentos, aspecto) y cuatro listas: las más baratas de lo que se ve,
// las más cercanas, las que pillan de camino en una ruta (OSRM sobre OpenStreetMap) y las favoritas. En el móvil se
// abre a pantalla completa, como una aplicación.

import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { insignia, marca, nombreMarca, type Marca } from "../lib/marcas";
import { conDescuento, costeReal } from "../lib/ahorro";
import { ahoraEn, estadoHorario } from "../lib/horarios.mjs";
import type { TextosOpciones } from "../lib/textos-mapa-opciones";
import { DE_SERIE, guardar, leer, normalizar, type Preferencias } from "./mapa/preferencias";
import { geocodificar, type Sitio } from "./mapa/geocodificar";
import { CENTRO, paisesEn, paisesRuta } from "./mapa/paises";

/** [lat, lon, nombre, dirección, municipio, cp, precios, fecha, autopista, ficha (solo España)] */
type Fila = [number, number, string, string, string, string, (number | null)[], string, 0 | 1, string?];
interface Datos { combustibles: string[]; e: Fila[]; h?: string[]; hi?: number[] }
interface PaisMapa {
  cc: string; nombre: string; datos: string; limites: [number, number, number, number]; tz: string; localidades: boolean; horarios: boolean;
  /** Su gasolina de referencia («g95» o, en Francia, «e10»): la que se enseña fuera de su mapa si no tiene la elegida */
  gasolina: string;
  medias: Record<string, number>;
}
interface Config {
  /** País del mapa, o null en el de Europa */
  cc: string | null;
  paises: PaisMapa[];
  locale: string;
  lang: string;
  limites: [number, number, number, number];
  inicial: string;
  combustibles: Record<string, string>;
  /** Todos los carburantes con su nombre (para las fichas de otros países) */
  nombres: Record<string, string>;
  /** «/es/gasolinera/» si las gasolineras tienen ficha propia en este idioma */
  fichas: string | null;
  t: {
    vacio: string; ruta: string; precioDel: string; autopista: string; sinDatos: string; sinUbicacion: string; baratasZona: string; cargando: string;
    estacion: string; lugares: string; estaciones: [string, string]; nada: string; gestos: [string, string, string];
    app: Record<string, string>;
  };
  o: TextosOpciones;
}

/** Servidor de rutas de OpenStreetMap (FOSSGIS): gratis, sin clave, para uso moderado. */
const OSRM = "https://routing.openstreetmap.de/routed-car/route/v1/driving/";
const ESTILO = (id: string) => `https://tiles.openfreemap.org/styles/${id}`;
/** Cuántas se enseñan de entrada en cada lista; «Ver más» añade otras tantas. */
const PASO_LISTA = { baratas: 10, cerca: 15, ruta: 25, favoritas: 50 };
/** «Más cercanas» por precio o por lo que compensa: se busca hasta esta distancia (km). */
const RADIO_CERCA = { precio: 10, compensa: 25 };

const raiz = document.querySelector<HTMLElement>("[data-mapa]");
const cfgEl = document.getElementById("mapa-config");
if (raiz && cfgEl) iniciar(raiz, JSON.parse(cfgEl.textContent ?? "{}") as Config);

function iniciar(raiz: HTMLElement, cfg: Config) {
  const $ = <T extends HTMLElement>(sel: string) => raiz.querySelector<T>(sel)!;
  const $$ = <T extends HTMLElement>(sel: string) => [...raiz.querySelectorAll<T>(sel)];
  const lienzo = $<HTMLDivElement>("[data-lienzo]");
  const estado = $<HTMLParagraphElement>("[data-estado]");
  const lista = $<HTMLOListElement>("[data-lista]");
  const mas = $<HTMLButtonElement>("[data-mas]");
  const titulo = $<HTMLHeadingElement>("[data-titulo]");
  const resumen = $<HTMLParagraphElement>("[data-resumen]");
  const buscar = $<HTMLInputElement>("[data-buscar]");
  const leyenda = $<HTMLDivElement>("[data-leyenda]");
  const formRuta = $<HTMLFormElement>("[data-ruta]");
  const origen = $<HTMLInputElement>("[data-origen]");
  const destino = $<HTMLInputElement>("[data-destino]");
  const desvioEl = $<HTMLFieldSetElement>("[data-desvio]");
  const kmOtra = $<HTMLButtonElement>("[data-km-otra]");
  const kmCaja = $<HTMLLabelElement>("[data-km-caja]");
  const kmInput = $<HTMLInputElement>("[data-km-input]");
  const panel = $<HTMLElement>("[data-panel]");
  const asa = $<HTMLButtonElement>("[data-asa]");
  const quitar = $<HTMLButtonElement>("[data-quitar]");
  const trayecto = $<HTMLSpanElement>("[data-trayecto]");
  const alternativas = $<HTMLDivElement>("[data-alternativas]");
  const parada = $<HTMLInputElement>("[data-parada]");
  const campoParada = $<HTMLLabelElement>("[data-campo-parada]");
  const anadirParada = $<HTMLButtonElement>("[data-anadir-parada]");
  const dlgFiltros = $<HTMLDialogElement>("[data-filtros]");
  const dlgAjustes = $<HTMLDialogElement>("[data-ajustes]");
  const T = cfg.t;
  const A = T.app;
  const O = cfg.o;

  const nf = new Intl.NumberFormat(cfg.locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const nf0 = new Intl.NumberFormat(cfg.locale);
  const nf1 = new Intl.NumberFormat(cfg.locale, { maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat(cfg.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const euros = (x: number) => `${nf.format(x)} €`;
  const importe = (x: number) => `${nf2.format(x)} €`;
  const distancia = (km: number) => (km < 1 ? `${nf0.format(Math.round((km * 1000) / 50) * 50)} m` : `${km < 10 ? nf1.format(km) : nf0.format(Math.round(km))} km`);
  const fechaCorta = new Intl.DateTimeFormat(cfg.locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const horaCorta = new Intl.DateTimeFormat(cfg.locale, { hour: "numeric", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });
  const diaSemana = new Intl.DateTimeFormat(cfg.locale, { weekday: "long", timeZone: "UTC" });
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const nEst = (n: number) => (n === 1 ? T.estaciones[0] : T.estaciones[1].replace("{n}", nf0.format(n)));
  const rellenar = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
  const movil = () => matchMedia("(max-width: 860px)").matches;
  const enApp = () => raiz.classList.contains("mapa--app");

  // ---------------- Lo que guarda cada visitante ----------------

  const prefs: Preferencias = normalizar(leer<Partial<Preferencias>>("mapa-ajustes"));
  const guardarPrefs = () => guardar("mapa-ajustes", prefs);
  /** Precio máximo del filtro (€/l); no se guarda: mañana los precios serán otros. */
  let precioMax = Infinity;
  interface Favorita { k: string; cc: string }
  let favoritas: Favorita[] = (leer<Favorita[]>("mapa-favoritas") ?? []).filter((x) => x && typeof x.k === "string" && typeof x.cc === "string");

  /** Enlaces para ir a un punto con Google Maps, Apple Maps o Waze (en el móvil abren la aplicación si está instalada). En iPhone, iPad y Mac, Apple Maps primero. */
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  function navegar(lat: number, lon: number) {
    const apps = {
      google: ["Google Maps", `https://www.google.com/maps/dir/?api=1&amp;destination=${lat},${lon}&amp;travelmode=driving`],
      apple: ["Apple Maps", `https://maps.apple.com/?daddr=${lat},${lon}&amp;dirflg=d`],
      waze: ["Waze", `https://waze.com/ul?ll=${lat},${lon}&amp;navigate=yes`],
    };
    const enlace = ([n, u]: string[], texto = n) => `<a href="${u}" target="_blank" rel="noopener">${esc(texto)}</a>`;
    if (prefs.nav) return `<div class="popup__navegar popup__navegar--una">${enlace(apps[prefs.nav], `${T.ruta} (${apps[prefs.nav][0]})`)}</div>`;
    const orden = apple ? [apps.apple, apps.google, apps.waze] : [apps.google, apps.apple, apps.waze];
    return `<div class="popup__navegar"><span>${esc(T.ruta)}</span>${orden.map((x) => enlace(x)).join("")}</div>`;
  }

  /** Distancia máxima de la gasolinera a la carretera (km). Las gasolineras del corredor se calculan una vez con
   *  CORREDOR_MAX km y luego solo se filtran: cambiar de distancia es instantáneo y cada opción enseña cuántas hay. */
  const CORREDOR_MAX = 10;
  let kmDesvio = 2;
  const desvioGuardado = Number(leer("mapa-desvio"));
  if (desvioGuardado > 0 && desvioGuardado <= 30) kmDesvio = desvioGuardado;
  const kmTexto = (v: number) => `${nf1.format(v)} km`;

  const claveComb = `mapa-comb-${cfg.cc ?? "EU"}`;
  let comb = cfg.inicial;
  try {
    const guardado = localStorage.getItem(claveComb);
    if (guardado && cfg.combustibles[guardado]) comb = guardado;
  } catch {
    /* sin almacenamiento: se usa el carburante por defecto */
  }

  // ---------------- Dónde se abre ----------------

  const url = new URLSearchParams(location.search);
  /** #zoom/lat/lon/carburante[/g]: un enlace compartido; con «g», abre la gasolinera de ese punto. */
  const compartido = (() => {
    const [z, lat, lon, c, g] = location.hash.slice(1).split("/");
    const n = [z, lat, lon].map(Number);
    if (!lat || !n.every(Number.isFinite) || Math.abs(n[1]) > 85 || Math.abs(n[2]) > 180) return null;
    return { z: Math.min(18, Math.max(3, n[0])), c: [n[2], n[1]] as [number, number], comb: c, estacion: g === "g" };
  })();
  if (compartido?.comb && cfg.combustibles[compartido.comb]) comb = compartido.comb;
  const claveVista = `mapa-vista-${cfg.cc ?? "EU"}`;
  const vista = leer<{ c: [number, number]; z: number }>(claveVista);
  const conDestino = !!compartido || ["b", "q", "e"].some((k) => url.has(k));
  const recordada = !conDestino && prefs.recordar && Array.isArray(vista?.c) && vista.c.every(Number.isFinite) && Number.isFinite(vista.z) ? vista : null;

  const mapa = new maplibregl.Map({
    container: lienzo,
    style: ESTILO(prefs.estilo),
    ...(compartido ? { center: compartido.c, zoom: compartido.z } : recordada ? { center: recordada.c, zoom: recordada.z } : { bounds: cfg.limites, fitBoundsOptions: { padding: 10 } }),
    cooperativeGestures: true,
    attributionControl: { compact: true },
    locale: {
      "CooperativeGesturesHandler.WindowsHelpText": T.gestos[0],
      "CooperativeGesturesHandler.MacHelpText": T.gestos[1],
      "CooperativeGesturesHandler.MobileHelpText": T.gestos[2],
    },
  });
  // El hueco del mapa cambia de tamaño sin que cambie la ventana (pantalla completa, hoja de la lista que sube o baja).
  // Solo si cambia de verdad y una vez por fotograma: en iPhone la barra de Safari cambia el alto al arrastrar,
  // y redimensionar en cada aviso cortaba el gesto y dejaba el mapa sin responder.
  let tam = "";
  let pendiente = 0;
  new ResizeObserver(() => {
    if (pendiente) return;
    pendiente = requestAnimationFrame(() => {
      pendiente = 0;
      const t = `${lienzo.clientWidth}x${lienzo.clientHeight}`;
      if (t !== tam) {
        tam = t;
        mapa.resize();
      }
    });
  }).observe(lienzo);
  mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  const boton = (clase: string, texto: string, dibujo: string, alPulsar: () => void): maplibregl.IControl => ({
    onAdd() {
      const div = document.createElement("div");
      div.className = "maplibregl-ctrl maplibregl-ctrl-group";
      div.innerHTML = `<button type="button" class="${clase}" title="${esc(texto)}" aria-label="${esc(texto)}">${dibujo}</button>`;
      div.querySelector("button")!.addEventListener("click", alPulsar);
      return div;
    },
    onRemove() {},
  });
  mapa.addControl(boton("mapa__ctrl-app", A.pantalla, `<span aria-hidden="true">⤢</span>`, () => (enApp() ? salirApp() : entrarApp())), "top-right");
  mapa.addControl(
    boton(
      "mapa__ctrl-todo",
      O.verPais,
      `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m2.5 4.5 4-1.8 5 2 4-1.8v10.6l-4 1.8-5-2-4 1.8zM6.5 2.7v10.6M11.5 4.7v10.6" /></svg>`,
      () => {
        popup?.remove();
        mapa.fitBounds(cfg.limites, { padding: 10 });
      },
    ),
    "top-right",
  );

  // ---------------- Datos ----------------
  // Las gasolineras de todos los países cargados van seguidas en `E`: solo se añaden, así que el índice de cada una
  // no cambia nunca.

  const E: Fila[] = [];
  /** Insignia, país y horario de cada gasolinera (mismo orden que E). */
  const marcas: Marca[] = [];
  const paisDeE: string[] = [];
  const horario: (string | null)[] = [];
  const pais = new Map(cfg.paises.map((p) => [p.cc, p]));
  const combsDe = new Map<string, string[]>();
  const cargas = new Map<string, Promise<void>>();

  /** Gasolineras que venden el carburante elegido y pasan los filtros, con su precio (descuento incluido). */
  let visibles: { i: number; p: number }[] = [];
  const precioDe = new Map<number, number>();
  interface Escala { q10: number; q50: number; q90: number }
  /** Escalas de color: una por país («Todo el país») o una sola para todas («Lo que se ve», o la ruta). */
  let escalas = new Map<string, Escala>();
  let escalaUnica: Escala | null = null;
  let popup: maplibregl.Popup | null = null;
  let elegida = -1;
  let yo: maplibregl.Marker | null = null;
  /** Pueblo o dirección buscada (se marca en el mapa). */
  let sitio: maplibregl.Marker | null = null;

  type Modo = "baratas" | "cerca" | "ruta" | "favoritas";
  let modo: Modo = "baratas";
  let limite = PASO_LISTA.baratas;
  /** Punto de referencia de «más cercanas»: tu ubicación, el sitio buscado o el centro del mapa. */
  let ref: { c: [number, number]; tipo: "yo" | "lugar" | "centro"; nombre?: string } | null = null;
  /** Ruta elegida: kilómetros, gasolineras cerca (distancia y punto kilométrico), salida y destino [lon, lat]. */
  let ruta: { km: number; en: Map<number, { d: number; km: number }>; a: [number, number]; b: [number, number]; v?: { c: [number, number]; km: number } } | null = null;
  /** Gasolineras a menos de `radio` km de una ruta (con su distancia y punto kilométrico). */
  type Corredor = Map<number, { d: number; km: number }>;
  /** Las rutas posibles: las de OSRM (la primera, la más rápida) y las que pasan por otra localidad (`via`). `hasta`: cuántas gasolineras había cargadas al calcular el corredor. */
  interface Ruta { coords: [number, number][]; km: number; min: number; via?: string; todas?: Corredor; radio?: number; hasta?: number }
  let rutas: Ruta[] = [];
  /** Cada cálculo de ruta tiene su número: las alternativas que lleguen tarde de un cálculo anterior se descartan. */
  let generacion = 0;
  let rutaElegida = 0;
  /** Parada intermedia de la ruta, si se ha puesto. */
  let paradaRuta: [number, number] | null = null;

  const cargado = (cc: string) => combsDe.has(cc);

  /** Descarga las gasolineras de un país (una sola vez) y las añade al mapa. */
  function cargarPais(cc: string): Promise<void> {
    let c = cargas.get(cc);
    if (!c) {
      const p = pais.get(cc)!;
      c = Promise.all([
        fetch(p.datos).then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json() as Promise<Datos>;
        }),
        cargaMapa,
      ]).then(([d]) => {
        d.e.forEach((f, i) => {
          E.push(f);
          marcas.push(insignia(f[2]));
          paisDeE.push(cc);
          horario.push(d.h?.[d.hi?.[i] ?? -1] ?? null);
        });
        combsDe.set(cc, d.combustibles);
        indexar(cc, d.e);
        pintar(true);
        if (dlgFiltros.open) prepararFiltros();
        if (dlgAjustes.open) pintarAjustes();
      });
      cargas.set(cc, c);
      c.catch(() => cargas.delete(cc)); // la próxima vez se vuelve a intentar
    }
    return c;
  }

  /** Carga varios países a la vez, con el aviso «Cargando…» mientras tanto. */
  async function cargarPaises(ccs: string[]) {
    const faltan = ccs.filter((cc) => pais.has(cc) && !cargado(cc));
    if (!faltan.length) return;
    clearTimeout(avisoT);
    estado.textContent = T.cargando;
    estado.hidden = false;
    const r = await Promise.allSettled(faltan.map(cargarPais));
    estado.hidden = true;
    if (r.some((x) => x.status === "rejected")) aviso(T.sinDatos);
  }

  const cajaVisible = (): [number, number, number, number] => {
    const b = mapa.getBounds();
    return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
  };
  /** Los países que asoman con el mapa ya cerca: en el de Europa, todos; en el de un país, los vecinos si se quieren. */
  function cargarLoQueSeVe() {
    if (mapa.getZoom() < (cfg.cc ? 7 : 5.6) || (cfg.cc && !prefs.vecinos)) return;
    void cargarPaises(paisesEn(cajaVisible()));
  }

  // Con el estilo basta para pintar las gasolineras: «load» espera además a todas las teselas del fondo.
  const cargaMapa = new Promise<void>((ok) => mapa.once("style.load", () => ok()));

  cargaMapa
    .then(async () => {
      // La atribución empieza plegada (en el móvil tapaba media parte de abajo del mapa); MapLibre la vuelve a
      // desplegar cuando llegan los créditos de las teselas.
      const plegar = () => raiz.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
      plegar();
      mapa.once("load", plegar);
      prepararCapas();
      etiquetasPaises();
      if (cfg.cc) await cargarPais(cfg.cc);
      estado.hidden = true;
      pintar();
      await desdeUrl();
      cargarLoQueSeVe();
    })
    .catch(() => {
      estado.textContent = T.sinDatos;
      estado.hidden = false;
    });

  /** Posición de un carburante en los precios de una gasolinera, o -1. Fuera de su mapa, la gasolina 95 y la E10 valen
   *  una por otra: en Francia casi todo es E10 y en España, Italia y Portugal, 95. */
  function indiceComb(i: number): number {
    const cc = paisDeE[i];
    const cs = combsDe.get(cc)!;
    const k = cs.indexOf(comb);
    if (k >= 0 && E[i][6][k] != null) return k;
    if (cc === cfg.cc || (comb !== "g95" && comb !== "e10")) return -1;
    const otra = cs.indexOf(comb === "g95" ? "e10" : "g95");
    return otra >= 0 && E[i][6][otra] != null ? otra : -1;
  }
  const descuentoDe = (i: number) => prefs.descuentos[marcas[i].id] ?? 0;
  const claveFav = (i: number) => `${E[i][0].toFixed(4)},${E[i][1].toFixed(4)}`;

  // ---------------- Horarios ----------------

  const PRUEBA = Date.UTC(2024, 0, 1); // un lunes
  const hhmm = (min: number) => horaCorta.format(new Date(PRUEBA + min * 60000));
  /** Las islas llevan una hora menos: Canarias por su código postal; Azores y Madeira, igual (Madeira va con Lisboa). */
  function husoDe(i: number): string {
    const cp = E[i][5];
    if (paisDeE[i] === "ES" && /^(35|38)/.test(cp)) return "Atlantic/Canary";
    if (paisDeE[i] === "PT" && /^9[5-9]/.test(cp)) return "Atlantic/Azores";
    return pais.get(paisDeE[i])!.tz;
  }
  let ahoras = new Map<string, { dia: number; min: number }>();
  function estadoDe(i: number) {
    const h = horario[i];
    if (!h) return null;
    const tz = husoDe(i);
    let a = ahoras.get(tz);
    if (!a) ahoras.set(tz, (a = ahoraEn(tz)));
    return estadoHorario(h, a!.dia, a!.min);
  }
  /** «Abierta · cierra a las 22:00», «Cerrada · abre el lunes a las 6:00» */
  function textoHorario(i: number): string {
    const s = estadoDe(i);
    if (!s) return "";
    if (s.siempre) return `<strong>${esc(O.siempreAbierta)}</strong>`;
    if (s.abierta) return `<strong>${esc(O.abierta)}</strong>${s.hasta != null ? ` · ${esc(rellenar(O.cierra, { h: hhmm(s.hasta) }))}` : ""}`;
    const dia = ahoras.get(husoDe(i))!.dia;
    const abre = s.desde == null ? "" : !s.dias ? rellenar(O.abre, { h: hhmm(s.desde) }) : rellenar(O.abreDia, { d: diaSemana.format(new Date(PRUEBA + ((dia + s.dias) % 7) * 86400000)), h: hhmm(s.desde) });
    return `<strong class="cerrada">${esc(O.cerrada)}</strong>${abre ? ` · ${esc(abre)}` : ""}`;
  }
  // Las que abren o cierran mientras se mira el mapa.
  setInterval(() => {
    ahoras = new Map();
    if (prefs.abiertas && !popup) pintar();
  }, 300000);

  // ---------------- Capas ----------------

  /**
   * Dibuja la insignia de una marca (la pide MapLibre la primera vez que la necesita). Si la marca tiene logotipo,
   * primero sale la insignia de colores y, en cuanto llega la imagen, se cambia por el logotipo en un círculo blanco.
   */
  function dibujarInsignia(id: string) {
    const m = marcas.find((x) => `m-${x.id}` === id) ?? insignia("");
    const px = 48;
    const c = document.createElement("canvas");
    c.width = c.height = px;
    const g = c.getContext("2d")!;
    if (m.logo) {
      const img = new Image();
      img.onload = () => {
        const l = document.createElement("canvas");
        l.width = l.height = px;
        const h = l.getContext("2d")!;
        h.beginPath();
        h.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2);
        h.fillStyle = "#ffffff";
        h.fill();
        h.save();
        h.beginPath();
        h.arc(px / 2, px / 2, px / 2 - 3, 0, Math.PI * 2);
        h.clip();
        h.drawImage(img, 3, 3, px - 6, px - 6);
        h.restore();
        if (mapa.hasImage(id)) mapa.updateImage(id, h.getImageData(0, 0, px, px));
      };
      img.src = m.logo;
    }
    // Borde blanco fino que separa la insignia del aro de color.
    g.beginPath();
    g.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2);
    g.fillStyle = "#ffffff";
    g.fill();
    g.beginPath();
    g.arc(px / 2, px / 2, px / 2 - 3, 0, Math.PI * 2);
    g.fillStyle = m.bg;
    g.fill();
    g.fillStyle = m.fg;
    if (m.t) {
      g.font = `700 ${m.t.length === 1 ? 26 : m.t.length === 2 ? 20 : 15}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(m.t, px / 2, px / 2 + 1);
    } else {
      // Surtidor: cuerpo, ventanita y manguera.
      g.fillRect(15, 13, 13, 22);
      g.fillStyle = m.bg;
      g.fillRect(17.5, 16, 8, 6);
      g.strokeStyle = m.fg;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(28, 17);
      g.lineTo(33, 21);
      g.lineTo(33, 31);
      g.stroke();
    }
    mapa.addImage(id, g.getImageData(0, 0, px, px), { pixelRatio: 2 });
  }

  const PROPIAS = ["ruta-alt", "ruta-borde", "ruta", "gasolineras", "marcas", "precios", "elegida"];

  /** Nombres de países y ciudades en el idioma de la página («Spanien», «Espagne»…), si el mapa los tiene. */
  function enIdioma(capas: maplibregl.LayerSpecification[]) {
    const lang = cfg.locale.slice(0, 2);
    return capas.map((capa) => {
      if (capa.type !== "symbol") return capa;
      const campo = JSON.stringify(capa.layout?.["text-field"] ?? "");
      if (!campo.includes("name") || /ref|housenumber/.test(campo)) return capa;
      return { ...capa, layout: { ...capa.layout, "text-field": ["coalesce", ["get", `name:${lang}`], ["get", "name"]] } } as maplibregl.LayerSpecification;
    });
  }

  /** Cambia el aspecto del mapa sin perder las gasolineras ni la ruta. */
  function cambiarEstilo() {
    mapa.setStyle(ESTILO(prefs.estilo), {
      transformStyle: (antes, nuevo) => ({
        ...nuevo,
        sources: { ...nuevo.sources, ruta: antes!.sources.ruta, gasolineras: antes!.sources.gasolineras },
        layers: [...enIdioma(nuevo.layers), ...antes!.layers.filter((l) => PROPIAS.includes(l.id))],
      }),
    });
    mapa.once("idle", () => {
      if (rutas.length) pintarRutas();
      actualizarFuente();
    });
  }

  function prepararCapas() {
    for (const capa of enIdioma(mapa.getStyle().layers)) if (capa.type === "symbol") mapa.setLayoutProperty(capa.id, "text-field", capa.layout?.["text-field"]);
    mapa.on("styleimagemissing", (ev) => {
      if (ev.id.startsWith("m-") && !mapa.hasImage(ev.id)) dibujarInsignia(ev.id);
    });
    mapa.addSource("ruta", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    // Las rutas alternativas, en gris por debajo; se eligen tocándolas.
    const linea = { "line-join": "round", "line-cap": "round" } as const;
    mapa.addLayer({ id: "ruta-alt", type: "line", source: "ruta", filter: ["==", ["get", "sel"], 0], layout: linea, paint: { "line-color": "#8a94a6", "line-width": 6, "line-opacity": 0.75 } });
    mapa.addLayer({ id: "ruta-borde", type: "line", source: "ruta", filter: ["==", ["get", "sel"], 1], layout: linea, paint: { "line-color": "#ffffff", "line-width": 9 } });
    mapa.addLayer({ id: "ruta", type: "line", source: "ruta", filter: ["==", ["get", "sel"], 1], layout: linea, paint: { "line-color": "#2f6fde", "line-width": 5, "line-opacity": 0.85 } });
    mapa.on("click", "ruta-alt", (ev) => {
      const k = ev.features?.[0]?.properties?.k;
      if (typeof k === "number") usarRuta(k);
    });
    mapa.on("mouseenter", "ruta-alt", () => (mapa.getCanvas().style.cursor = "pointer"));
    mapa.on("mouseleave", "ruta-alt", () => (mapa.getCanvas().style.cursor = ""));
    mapa.addSource("gasolineras", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    const opacidad = ["case", ["==", ["get", "r"], 1], 1, 0.14];
    // Aro de color (y, de lejos, el punto entero). `c` va de 0 (barata) a 1 (cara).
    mapa.addLayer({
      id: "gasolineras",
      type: "circle",
      source: "gasolineras",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 2.5, 8, 4, 11.2, 6, 11.5, 15, 15, 18],
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 4, 0.3, 10, 1, 11.5, 1.5],
        "circle-color": ["interpolate", ["linear"], ["get", "c"], 0, "#e6ad5c", 0.5, "#cf6540", 1, "#6f2a1a"],
        "circle-opacity": opacidad as never,
        "circle-stroke-opacity": opacidad as never,
      },
      layout: { "circle-sort-key": ["-", 0, ["get", "p"]] },
    });
    // Insignia de la marca dentro del aro.
    mapa.addLayer({
      id: "marcas",
      type: "symbol",
      source: "gasolineras",
      minzoom: 11.5,
      layout: {
        "icon-image": ["get", "m"],
        "icon-size": ["interpolate", ["linear"], ["zoom"], 11.5, 0.9, 15, 1.08],
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "symbol-sort-key": ["-", 0, ["get", "p"]],
      },
      paint: { "icon-opacity": opacidad as never },
    });
    // El precio, desde bastante lejos: donde no caben todos, salen los más baratos.
    mapa.addLayer({
      id: "precios",
      type: "symbol",
      source: "gasolineras",
      minzoom: 8.5,
      filter: ["==", ["get", "r"], 1],
      layout: {
        "text-field": ["get", "t"],
        "text-font": ["Noto Sans Bold"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 8.5, 11, 12, 12.5],
        "text-offset": ["step", ["zoom"], ["literal", [0, -1.05]], 11.35, ["literal", [0, -2.3]]],
        "text-padding": 3,
        "symbol-sort-key": ["get", "p"],
      },
      paint: { "text-color": "#24160f", "text-halo-color": "#ffffff", "text-halo-width": 1.8 },
    });
    mapa.addLayer({
      id: "elegida",
      type: "circle",
      source: "gasolineras",
      filter: ["==", ["get", "i"], -1],
      paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 10, 11.5, 19, 15, 22], "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#a8452a", "circle-stroke-width": 3 },
    });
    // Con el dedo no se acierta al píxel: se busca la gasolinera más cercana en un margen alrededor del toque.
    mapa.on("click", (ev) => {
      const r = matchMedia("(pointer: coarse)").matches ? 16 : 4;
      const { x, y } = ev.point;
      const cerca = mapa.queryRenderedFeatures([[x - r, y - r], [x + r, y + r]], { layers: ["marcas", "gasolineras", "precios"] });
      let mejor: { i: number; d: number } | null = null;
      for (const f of cerca) {
        const i = Number(f.properties.i);
        const p = mapa.project([E[i][1], E[i][0]]);
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (!mejor || d < mejor.d) mejor = { i, d };
      }
      if (mejor) abrir(mejor.i);
    });
    for (const capa of ["gasolineras", "marcas", "precios"]) {
      mapa.on("mouseenter", capa, () => (mapa.getCanvas().style.cursor = "pointer"));
      mapa.on("mouseleave", capa, () => (mapa.getCanvas().style.cursor = ""));
    }
    mapa.on("moveend", (ev) => {
      etiquetasPaises();
      cargarLoQueSeVe();
      if (prefs.colores === "zona" && !ruta) recolorear();
      else pintarLeyenda();
      if (modo === "baratas") {
        limite = PASO_LISTA.baratas;
        listar();
      }
      if ((ev as { originalEvent?: Event }).originalEvent) movidoPorUsuario = true;
      if (prefs.recordar && movidoPorUsuario) {
        const c = mapa.getCenter();
        guardar(claveVista, { c: [Number(c.lng.toFixed(4)), Number(c.lat.toFixed(4))], z: Number(mapa.getZoom().toFixed(2)) });
      }
    });
  }
  /** Solo se recuerda la vista si el visitante ha movido el mapa (o ha buscado algo). */
  let movidoPorUsuario = false;

  /** Los países sin cargar llevan una etiqueta con su precio medio; al tocarla se abren. */
  const etiquetas = new Map<string, maplibregl.Marker>();
  const mediaPais = (p: PaisMapa): number | undefined => p.medias[comb] ?? (comb === "g95" || comb === "e10" ? p.medias[p.gasolina] : undefined);
  function etiquetasPaises() {
    for (const p of cfg.paises) {
      const media = mediaPais(p);
      const toca = !cargado(p.cc) && media != null && (!cfg.cc || (prefs.vecinos && p.cc !== cfg.cc));
      let m = etiquetas.get(p.cc);
      if (!toca) {
        m?.remove();
        etiquetas.delete(p.cc);
        continue;
      }
      if (!m) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pais-precio";
        b.addEventListener("click", (ev) => {
          ev.stopPropagation();
          irAPais(p.cc);
        });
        m = new maplibregl.Marker({ element: b }).setLngLat(CENTRO[p.cc]).addTo(mapa);
        etiquetas.set(p.cc, m);
      }
      m.getElement().innerHTML = `<span>${esc(p.nombre)}</span><strong>${esc(euros(media!))}</strong>`;
    }
  }
  function irAPais(cc: string) {
    movidoPorUsuario = true;
    void cargarPaises([cc]);
    mapa.fitBounds(pais.get(cc)!.limites, { padding: 10 });
    verMapa();
  }

  // ---------------- Colores ----------------

  const COLORES: [number, number, number][] = [
    [0xe6, 0xad, 0x5c],
    [0xcf, 0x65, 0x40],
    [0x6f, 0x2a, 0x1a],
  ];
  function escalaDe(precios: number[]): Escala | null {
    if (!precios.length) return null;
    const orden = precios.sort((a, b) => a - b);
    const q = (x: number) => orden[Math.min(orden.length - 1, Math.floor(x * orden.length))];
    const q10 = q(0.1);
    const q50 = Math.max(q(0.5), q10 + 0.001);
    return { q10, q50, q90: Math.max(q(0.9), q50 + 0.001) };
  }
  /** Con una ruta se comparan entre sí las de la ruta; si no, las de su país o las que se ven, según los ajustes. */
  function calcularEscalas() {
    escalaUnica = null;
    if (ruta) escalaUnica = escalaDe(visibles.filter(({ i }) => ruta!.en.has(i)).map((v) => v.p));
    else if (prefs.colores === "zona") escalaUnica = escalaDe(enPantalla().map((v) => v.p));
    escalas = new Map();
    for (const cc of combsDe.keys()) {
      const e = escalaDe(visibles.filter(({ i }) => paisDeE[i] === cc).map((v) => v.p));
      if (e) escalas.set(cc, e);
    }
  }
  /** De 0 (barata) a 1 (cara). */
  function caro(i: number, p: number): number {
    const s = escalaUnica ?? escalas.get(paisDeE[i]);
    if (!s) return 0.5;
    const t = p <= s.q50 ? (0.5 * (p - s.q10)) / (s.q50 - s.q10) : 0.5 + (0.5 * (p - s.q50)) / (s.q90 - s.q50);
    return Math.min(1, Math.max(0, t));
  }
  /** Mismo degradado que el mapa, para las listas y la ventanita. */
  function colorPrecio(i: number, p: number): string {
    const t = caro(i, p) * 2;
    const a = t < 1 ? 0 : 1;
    const c = COLORES[a].map((x, j) => Math.round(x + (COLORES[a + 1][j] - x) * (t - a)));
    return `rgb(${c.join(",")})`;
  }
  function pintarLeyenda() {
    let s = escalaUnica;
    if (!s && escalas.size) {
      const c = mapa.getCenter();
      const cc = paisesEn([c.lng, c.lat, c.lng, c.lat])[0];
      s = escalas.get(cc ?? "") ?? escalas.get(cfg.cc ?? "") ?? [...escalas.values()][0];
    }
    leyenda.hidden = !s;
    if (!s) return;
    leyenda.querySelector("[data-min]")!.textContent = euros(s.q10);
    leyenda.querySelector("[data-max]")!.textContent = euros(s.q90);
  }
  function recolorear() {
    calcularEscalas();
    actualizarFuente();
    pintarLeyenda();
  }

  // ---------------- Filtros ----------------

  type Rapido = "abiertas" | "siempre" | "sinAutopista";
  const hayFiltros = () => prefs.abiertas || prefs.siempre || prefs.sinAutopista || prefs.marcas.length > 0 || precioMax < Infinity;
  function pasa(i: number, p: number): boolean {
    if (p > precioMax) return false;
    if (prefs.sinAutopista && E[i][8]) return false;
    if (prefs.marcas.length && !prefs.marcas.includes(marcas[i].id)) return false;
    if (prefs.siempre && horario[i] !== "24") return false;
    if (prefs.abiertas && !estadoDe(i)?.abierta) return false;
    return true;
  }
  const enPantalla = () => {
    const b = mapa.getBounds();
    return visibles.filter(({ i }) => b.contains([E[i][1], E[i][0]]));
  };

  /** Vuelve a pintar las gasolineras con el carburante, los filtros y los descuentos elegidos. `conFicha`: sin cerrar la
   *  que esté abierta (al llegar los datos de un país vecino). */
  function pintar(conFicha = false) {
    // Un botón pulsado antes de que cargue el mapa: queda marcado y se aplica al llegar los datos.
    if (!mapa.getSource("gasolineras")) return pintarFiltros();
    visibles = [];
    precioDe.clear();
    ahoras = new Map();
    for (let i = 0; i < E.length; i++) {
      // Sin «países vecinos», los de fuera solo salen en una ruta que los cruce.
      if (cfg.cc && !prefs.vecinos && !ruta && paisDeE[i] !== cfg.cc) continue;
      const k = indiceComb(i);
      if (k < 0) continue;
      const p = conDescuento(E[i][6][k]!, descuentoDe(i));
      precioDe.set(i, p);
      if (pasa(i, p)) visibles.push({ i, p });
    }
    recolorear();
    etiquetasPaises();
    $$<HTMLButtonElement>("[data-comb]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.comb === comb)));
    if (!conFicha) popup?.remove();
    if (ruta) pintarAlternativas();
    pintarFiltros();
    listar();
  }

  function actualizarFuente() {
    (mapa.getSource("gasolineras") as maplibregl.GeoJSONSource).setData({
      type: "FeatureCollection",
      features: visibles.map(({ i, p }) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [E[i][1], E[i][0]] },
        properties: { i, p, c: Math.round(caro(i, p) * 100) / 100, t: nf.format(p), m: `m-${marcas[i].id}`, r: !ruta || ruta.en.has(i) ? 1 : 0 },
      })),
    });
  }

  const cuenta = $<HTMLSpanElement>("[data-cuenta]");
  const rango = $<HTMLInputElement>("[data-max-precio]");
  const rangoTexto = $<HTMLOutputElement>("[data-max-texto]");
  const verN = $<HTMLButtonElement>("[data-ver-n]");
  const cajaMarcas = $<HTMLFieldSetElement>("[data-caja-marcas]");
  const buscarMarca = $<HTMLInputElement>("[data-buscar-marca]");
  /** Precios entre los que se mueve el deslizador (del 1 % más barato al 1 % más caro). */
  let topes: [number, number] = [0, 0];

  function pintarFiltros() {
    const n = [prefs.abiertas, prefs.siempre, prefs.sinAutopista, prefs.marcas.length > 0, precioMax < Infinity].filter(Boolean).length;
    cuenta.textContent = String(n);
    cuenta.hidden = !n;
    $$<HTMLButtonElement>("[data-rapido]").forEach((b) => b.setAttribute("aria-pressed", String(prefs[b.dataset.rapido as Rapido])));
    $$<HTMLInputElement>("[data-filtro]").forEach((c) => (c.checked = prefs[c.dataset.filtro as Rapido]));
    verN.textContent = E.length ? rellenar(O.ver, { n: nEst(enPantalla().length) }) : O.listo;
  }
  function cambiarFiltro(k: Rapido, v: boolean) {
    prefs[k] = v;
    guardarPrefs();
    pintar();
  }
  function quitarFiltros() {
    Object.assign(prefs, { abiertas: false, siempre: false, sinAutopista: false, marcas: [] });
    precioMax = Infinity;
    guardarPrefs();
    pintar();
    if (dlgFiltros.open) prepararFiltros();
  }
  /** Marcas conocidas de los países cargados con el carburante elegido, de más a menos gasolineras. */
  function contarMarcas() {
    const m = new Map<string, { nombre: string; n: number }>();
    for (const i of precioDe.keys()) {
      if (marcas[i].id.startsWith("x")) continue;
      const x = m.get(marcas[i].id) ?? { nombre: marcas[i].nombre, n: 0 };
      x.n++;
      m.set(marcas[i].id, x);
    }
    return [...m].map(([id, x]) => ({ id, ...x })).sort((a, b) => b.n - a.n);
  }
  function pintarMarcas() {
    const todas = contarMarcas();
    cajaMarcas.hidden = todas.length < 3;
    const q = norm(buscarMarca.value);
    // Sin buscar, las diez mayores y las que ya estén elegidas.
    const ver = q ? todas.filter((x) => norm(x.nombre).includes(q)) : todas.filter((x, k) => k < 10 || prefs.marcas.includes(x.id));
    $("[data-marcas]").innerHTML = ver.length
      ? ver.map((x) => `<label><input type="checkbox" value="${esc(x.id)}"${prefs.marcas.includes(x.id) ? " checked" : ""}><span>${esc(x.nombre)}</span><span class="n">${nf0.format(x.n)}</span></label>`).join("")
      : `<p>${esc(T.nada)}</p>`;
  }
  function prepararFiltros() {
    const orden = [...precioDe.values()].sort((a, b) => a - b);
    const q = (x: number) => orden[Math.floor(x * (orden.length - 1))] ?? 0;
    topes = [q(0.01), q(0.99)];
    rango.disabled = !orden.length;
    rango.value = precioMax === Infinity ? "100" : String(Math.round((100 * (precioMax - topes[0])) / (topes[1] - topes[0] || 1)));
    textoRango();
    buscarMarca.value = "";
    pintarMarcas();
    pintarFiltros();
  }
  function textoRango() {
    const texto = precioMax === Infinity ? O.sinLimite : euros(precioMax);
    rangoTexto.textContent = texto;
    rango.setAttribute("aria-valuetext", texto);
  }

  $$<HTMLButtonElement>("[data-rapido]").forEach((b) => b.addEventListener("click", () => cambiarFiltro(b.dataset.rapido as Rapido, !prefs[b.dataset.rapido as Rapido])));
  $$<HTMLInputElement>("[data-filtro]").forEach((c) => c.addEventListener("change", () => cambiarFiltro(c.dataset.filtro as Rapido, c.checked)));
  $("[data-marcas]").addEventListener("change", (ev) => {
    const c = ev.target as HTMLInputElement;
    prefs.marcas = c.checked ? [...prefs.marcas, c.value] : prefs.marcas.filter((x) => x !== c.value);
    guardarPrefs();
    pintar();
  });
  buscarMarca.addEventListener("input", pintarMarcas);
  let rangoT: number | undefined;
  rango.addEventListener("input", () => {
    const v = Number(rango.value);
    precioMax = v >= 100 ? Infinity : Math.round((topes[0] + ((topes[1] - topes[0]) * v) / 100) * 1000) / 1000;
    textoRango();
    clearTimeout(rangoT);
    rangoT = window.setTimeout(() => pintar(), 120);
  });
  $("[data-quitar-filtros]").addEventListener("click", quitarFiltros);
  $("[data-abrir-filtros]").addEventListener("click", () => {
    prepararFiltros();
    dlgFiltros.showModal();
  });
  // Intro en un campo no cierra la ventana, y tocar fuera sí.
  for (const d of [dlgFiltros, dlgAjustes]) {
    d.addEventListener("click", (ev) => ev.target === d && d.close());
    d.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target instanceof HTMLInputElement) ev.preventDefault();
    });
  }

  // ---------------- Ajustes ----------------

  const descMarca = $<HTMLSelectElement>("[data-desc-marca]");
  const descCts = $<HTMLInputElement>("[data-desc-cts]");
  /** Nombre de cada marca con descuento, aunque su país no esté cargado. */
  const nombresMarca = new Map<string, string>();

  function pintarAjustes() {
    $$<HTMLInputElement | HTMLSelectElement>("[data-ajuste]").forEach((c) => {
      const v = prefs[c.dataset.ajuste as keyof Preferencias];
      if (c instanceof HTMLInputElement && c.type === "checkbox") c.checked = v as boolean;
      else if (c instanceof HTMLInputElement && c.type === "radio") c.checked = c.value === v;
      else c.value = String(v);
    });
    const todas = contarMarcas();
    todas.forEach((x) => nombresMarca.set(x.id, x.nombre));
    const puestos = Object.entries(prefs.descuentos);
    $("[data-caja-descuentos]").hidden = todas.length < 3 && !puestos.length;
    $("[data-descuentos]").innerHTML = puestos
      .map(([id, c]) => `<li><span>${esc(nombresMarca.get(id) ?? id)}</span><strong>−${esc(nf1.format(c))} ${esc(O.descCts)}</strong><button type="button" data-quitar-desc="${esc(id)}" aria-label="${esc(O.quitarDesc)}: ${esc(nombresMarca.get(id) ?? id)}">✕</button></li>`)
      .join("");
    descMarca.innerHTML = todas.map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join("");
  }
  $$<HTMLInputElement | HTMLSelectElement>("[data-ajuste]").forEach((c) =>
    c.addEventListener("change", () => {
      const k = c.dataset.ajuste as keyof Preferencias;
      const v = c instanceof HTMLInputElement && c.type === "checkbox" ? c.checked : k === "litros" || k === "consumo" ? parseFloat(c.value.replace(",", ".")) : c.value;
      Object.assign(prefs, normalizar({ ...prefs, [k]: v }));
      guardarPrefs();
      // Un número imposible vuelve al de serie, y se ve.
      if (k === "litros" || k === "consumo") c.value = String(prefs[k]);
      if (k === "estilo") cambiarEstilo();
      else if (k === "colores") recolorear();
      else if (k === "vecinos") {
        pintar();
        cargarLoQueSeVe();
      } else if (k === "recordar") {
        if (!prefs.recordar) guardar(claveVista, null);
      } else popup?.remove();
      listar();
    }),
  );
  $("[data-desc-anadir]").addEventListener("click", () => {
    const c = parseFloat(descCts.value.replace(",", "."));
    if (!descMarca.value || !(c > 0 && c <= 100)) return descCts.focus();
    prefs.descuentos = { ...prefs.descuentos, [descMarca.value]: c };
    guardarPrefs();
    descCts.value = "";
    pintar();
    pintarAjustes();
  });
  $("[data-descuentos]").addEventListener("click", (ev) => {
    const id = (ev.target as HTMLElement).closest<HTMLElement>("[data-quitar-desc]")?.dataset.quitarDesc;
    if (!id) return;
    const { [id]: _, ...resto } = prefs.descuentos;
    prefs.descuentos = resto;
    guardarPrefs();
    pintar();
    pintarAjustes();
  });
  $("[data-restablecer]").addEventListener("click", () => {
    const estilo = prefs.estilo;
    Object.assign(prefs, DE_SERIE, { descuentos: {}, marcas: prefs.marcas, abiertas: prefs.abiertas, siempre: prefs.siempre, sinAutopista: prefs.sinAutopista });
    guardarPrefs();
    if (estilo !== prefs.estilo) cambiarEstilo();
    pintar();
    pintarAjustes();
  });
  $("[data-abrir-ajustes]").addEventListener("click", () => {
    pintarAjustes();
    dlgAjustes.showModal();
  });

  // ---------------- Listas ----------------

  const nombre = (f: Fila) => (f[2] ? nombreMarca(f[2]) : f[3] || T.estacion);
  const htmlInsignia = (i: number, p: number | undefined) => {
    const m = marcas[i];
    const aro = `--aro:${p != null ? colorPrecio(i, p) : "#888"}`;
    if (m.logo) return `<span class="ins ins--logo" style="${aro}" aria-hidden="true"><img src="${m.logo}" alt="" width="30" height="30" loading="lazy" decoding="async"></span>`;
    return `<span class="ins" style="--bg:${m.bg};--fg:${m.fg};${aro}" aria-hidden="true">${esc(m.t || "⛽")}</span>`;
  };

  interface Item { i: number; extra?: string; tag?: string }

  function resaltar(i: number) {
    if (mapa.getLayer("elegida")) mapa.setFilter("elegida", ["==", ["get", "i"], i]);
  }

  /** `n`: cuántas hay en total, para saber si quedan más por enseñar. */
  function pintarLista(items: Item[], n = items.length, vacio = T.vacio) {
    const arriba = lista.scrollTop;
    mas.hidden = n <= items.length;
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "vacio";
      const conFiltros = hayFiltros() && modo !== "favoritas";
      li.textContent = conFiltros ? O.sinFiltro : vacio;
      if (conFiltros) {
        const b = Object.assign(document.createElement("button"), { type: "button", textContent: O.quitarFiltros });
        b.addEventListener("click", quitarFiltros);
        li.append(b);
      }
      lista.replaceChildren(li);
      return;
    }
    lista.replaceChildren(
      ...items.map(({ i, extra, tag }) => {
        const f = E[i];
        const p = precioDe.get(i);
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        const donde = [extra, [f[2] ? f[3] : "", f[4]].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
        const s = estadoDe(i);
        btn.innerHTML = `${htmlInsignia(i, p)}<span class="txt"><span class="nom">${esc(nombre(f))}${tag ? ` <em class="tag">${esc(tag)}</em>` : ""}</span><span class="donde">${s && !s.abierta ? `<span class="cerrada">${esc(O.cerrada)}</span> · ` : ""}${esc(donde)}</span></span><span class="precio">${p != null ? esc(euros(p)) : "–"}</span>`;
        btn.addEventListener("click", () => {
          movidoPorUsuario = true;
          mapa.flyTo({ center: [f[1], f[0]], zoom: Math.max(mapa.getZoom(), 14.5), maxDuration: 1800 });
          abrir(i);
          if (enApp() && movil()) hoja("min");
          else verMapa();
        });
        // Al pasar el ratón (o el foco) por la lista se ve cuál es en el mapa.
        btn.addEventListener("pointerenter", (ev) => ev.pointerType === "mouse" && resaltar(i));
        btn.addEventListener("pointerleave", () => resaltar(elegida));
        li.append(btn);
        return li;
      }),
    );
    lista.scrollTop = ampliando ? arriba : 0;
  }
  let ampliando = false;
  mas.addEventListener("click", () => {
    const antes = lista.children.length;
    limite += PASO_LISTA[modo];
    ampliando = true;
    listar();
    ampliando = false;
    lista.children[antes]?.querySelector("button")?.focus({ preventScroll: true });
  });

  /** En el mapa de Europa, antes de acercarse: los países con su precio medio, del más barato al más caro. */
  function listarPaises() {
    titulo.textContent = O.tablaT;
    mas.hidden = true;
    const orden = cfg.paises.map((p) => ({ p, media: mediaPais(p) })).filter((x) => x.media != null).sort((a, b) => a.media! - b.media!);
    lista.replaceChildren(
      ...orden.map(({ p, media }) => {
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pais";
        b.innerHTML = `<span class="txt"><span class="nom">${esc(p.nombre)}</span></span><span class="precio">${esc(euros(media!))}</span>`;
        b.addEventListener("click", () => irAPais(p.cc));
        li.append(b);
        return li;
      }),
    );
  }

  const coche = () => ({ litros: prefs.litros, consumo: prefs.consumo });

  function listar() {
    $$<HTMLButtonElement>("[data-modo]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.modo === modo)));
    formRuta.hidden = modo !== "ruta";
    desvioEl.hidden = modo !== "ruta";
    alternativas.classList.toggle("fuera", modo !== "ruta");
    for (const el of $$<HTMLDivElement>("[data-orden]")) {
      const cual = el.dataset.orden as "cerca" | "ruta";
      el.hidden = cual !== modo || (cual === "ruta" ? !ruta : !ref);
      const v = cual === "ruta" ? prefs.ordenRuta : prefs.ordenCerca;
      el.querySelectorAll<HTMLButtonElement>("[data-valor]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.valor === v)));
    }
    resumen.textContent = "";
    if (modo === "baratas") {
      if (!cfg.cc && !E.length) return listarPaises();
      titulo.textContent = T.baratasZona;
      const dentro = enPantalla();
      if (dentro.length) resumen.textContent = rellenar(O.mediaZona, { n: nEst(dentro.length), p: euros(dentro.reduce((s, v) => s + v.p, 0) / dentro.length) });
      dentro.sort((a, c) => a.p - c.p);
      if (!dentro.length && !paisesEn(cajaVisible()).length) return pintarSinPais(sinPais());
      pintarLista(dentro.slice(0, limite).map(({ i }) => ({ i })), dentro.length);
    } else if (modo === "cerca") listarCerca();
    else if (modo === "ruta") listarRuta();
    else listarFavoritas();
  }
  const sinPais = () => rellenar(O.sinPais, { paises: new Intl.ListFormat(cfg.locale).format(cfg.paises.map((p) => p.nombre)) });
  function pintarSinPais(texto: string) {
    mas.hidden = true;
    lista.replaceChildren(Object.assign(document.createElement("li"), { className: "vacio", textContent: texto }));
  }

  function listarCerca() {
    if (!ref) return;
    titulo.textContent = ref.tipo === "yo" ? A.cercaTi : ref.tipo === "lugar" ? rellenar(A.cercaDe, { l: ref.nombre ?? "" }) : A.cercaCentro;
    const todas = visibles.map(({ i, p }) => ({ i, p, d: km(ref!.c, [E[i][1], E[i][0]]) })).sort((a, c) => a.d - c.d);
    // Un sitio de un país sin mapa (y lejos de la frontera): se dice claramente, en vez de enseñar gasolineras a 300 km.
    if ((!todas.length && !hayFiltros()) || todas[0]?.d > 150) return pintarSinPais(sinPais());
    const cabecera = todas.slice(0, 15);
    const orden = prefs.ordenCerca;
    const coste = (x: { p: number; d: number }) => costeReal(x.p, x.d, coche());
    const extra = (d: number) => rellenar(A.a, { d: distancia(d) });
    if (orden === "distancia") {
      const barata = [...cabecera].sort((a, c) => a.p - c.p || a.d - c.d)[0];
      if (barata) resumen.textContent = rellenar(A.laMasBarata, { n: nombre(E[barata.i]), p: euros(barata.p), d: extra(barata.d) });
      return pintarLista(todas.slice(0, limite).map(({ i, d }) => ({ i, extra: extra(d), tag: i === barata?.i ? A.masBarata : undefined })), todas.length);
    }
    const cerca = todas.filter((x) => x.d <= RADIO_CERCA[orden]);
    const cands = cerca.length >= 5 ? cerca : cabecera;
    const orden2 = [...cands].sort(orden === "precio" ? (a, c) => a.p - c.p || a.d - c.d : (a, c) => coste(a) - coste(c));
    if (orden === "compensa" && orden2.length) {
      const ahorro = coste(todas[0]) - coste(orden2[0]);
      resumen.textContent = orden2[0].i === todas[0].i || ahorro < 0.2 ? O.sinAhorro : rellenar(O.compensaRes, { n: nombre(E[orden2[0].i]), e: importe(ahorro) });
    }
    pintarLista(orden2.slice(0, limite).map(({ i, d }, k) => ({ i, extra: extra(d), tag: k ? undefined : orden === "precio" ? A.masBarata : O.compensa })), orden2.length);
  }

  function listarRuta() {
    titulo.textContent = A.pestRuta;
    mas.hidden = true;
    if (!ruta) return lista.replaceChildren();
    const en = visibles.filter(({ i }) => ruta!.en.has(i)).map(({ i, p }) => ({ i, p, ...ruta!.en.get(i)! }));
    const coste = (x: { p: number; d: number }) => costeReal(x.p, x.d, coche());
    const porPrecio = (a: (typeof en)[0], c: (typeof en)[0]) => a.p - c.p || a.km - c.km;
    const compensa = prefs.ordenRuta === "compensa";
    const mejor = [...en].sort(compensa ? (a, c) => coste(a) - coste(c) : porPrecio)[0];
    resumen.textContent = rellenar(A.rutaResumen, { km: `${nf0.format(Math.round(ruta.km))} km`, n: nEst(en.length), d: kmTexto(kmDesvio) });
    contarDesvios();
    en.sort(prefs.ordenRuta === "paso" ? (a, c) => a.km - c.km : compensa ? (a, c) => coste(a) - coste(c) : porPrecio);
    pintarLista(
      en.slice(0, limite).map(({ i, km: k, d }) => ({
        i,
        extra: [rellenar(A.km, { k: nf0.format(Math.round(k)) }), rellenar(A.a, { d: distancia(d) }), ...(paisDeE[i] !== cfg.cc && combsDe.size > 1 ? [pais.get(paisDeE[i])!.nombre] : [])].join(" · "),
        tag: i === mejor?.i ? (compensa ? O.compensa : A.masBarata) : undefined,
      })),
      en.length,
      A.rutaNada,
    );
  }

  /** Las favoritas de los países cargados, con su índice. */
  function indicesFavoritas(): number[] {
    const claves = new Set(favoritas.map((x) => `${x.cc} ${x.k}`));
    const r: number[] = [];
    for (let i = 0; i < E.length; i++) if (claves.has(`${paisDeE[i]} ${claveFav(i)}`)) r.push(i);
    return r;
  }
  function listarFavoritas() {
    titulo.textContent = O.favoritas;
    const en = indicesFavoritas().sort((a, c) => (precioDe.get(a) ?? 99) - (precioDe.get(c) ?? 99));
    pintarLista(en.map((i, k) => ({ i, extra: ref?.tipo === "yo" ? rellenar(A.a, { d: distancia(km(ref.c, [E[i][1], E[i][0]])) }) : undefined, tag: !k && en.length > 1 && precioDe.has(i) ? A.masBarata : undefined })), en.length, O.favVacio);
  }
  async function verFavoritas() {
    modo = "favoritas";
    limite = PASO_LISTA.favoritas;
    listar();
    await cargarPaises([...new Set(favoritas.map((x) => x.cc))]);
    if (modo === "favoritas") listar();
  }

  // ---------------- Ventanita de una gasolinera ----------------

  /** Diferencia con la media de alrededor (10 km), para saber de un vistazo si es buen precio. */
  function comparar(i: number): string {
    const p = precioDe.get(i);
    if (p == null) return "";
    const c: [number, number] = [E[i][1], E[i][0]];
    const cerca: number[] = [];
    for (const [j, q] of precioDe) if (Math.abs(E[j][0] - c[1]) < 0.1 && km(c, [E[j][1], E[j][0]]) <= 10) cerca.push(q);
    if (cerca.length < 4) return "";
    // En céntimos enteros, para que lo que se ahorra cuadre con la diferencia que se enseña.
    const dif = Math.round((p - cerca.reduce((a, b) => a + b, 0) / cerca.length) * 100) / 100;
    const v = { c: importe(Math.abs(dif)), l: nf0.format(prefs.litros), e: importe(Math.abs(dif) * prefs.litros) };
    return !dif ? O.igualMedia : rellenar(dif < 0 ? O.menosMedia : O.masMedia, v);
  }

  function abrir(i: number) {
    const f = E[i];
    const cs = combsDe.get(paisDeE[i])!;
    const actual = indiceComb(i);
    const desc = descuentoDe(i);
    const precios = cs
      .map((k, j) => [k, f[6][j], j] as const)
      .filter(([, p]) => p != null)
      .map(([k, p, j]) => `<li class="${j === actual ? "actual" : ""}"><span>${esc(cfg.nombres[k] ?? k)}</span><span>${desc ? `<s>${esc(nf.format(p!))}</s>` : ""}${esc(euros(conDescuento(p!, desc)))}</span></li>`)
      .join("");
    const fecha = f[7] ? T.precioDel.replace("{f}", fechaCorta.format(new Date(`${f[7]}T12:00:00Z`))) : "";
    const pie = [desc ? O.conDescuento : "", fecha, f[8] ? T.autopista : "", ref?.tipo === "yo" ? rellenar(A.a, { d: distancia(km(ref.c, [f[1], f[0]])) }) : ""].filter(Boolean).join(" · ");
    const ficha = cfg.fichas && f[9] ? `<a href="${cfg.fichas}${encodeURIComponent(f[9])}/">${esc(A.ficha)}</a>` : "";
    // Con una ruta calculada y la gasolinera en ella: abrir el viaje entero en Google Maps con la parada aquí.
    const enlaceParada =
      ruta && ruta.en.has(i)
        ? `<a class="popup__parada" href="https://www.google.com/maps/dir/?api=1&amp;origin=${ruta.a[1]},${ruta.a[0]}&amp;destination=${ruta.b[1]},${ruta.b[0]}&amp;waypoints=${paradas(i)}&amp;travelmode=driving" target="_blank" rel="noopener">${esc(A.conParada)} →</a>`
        : "";
    const hora = textoHorario(i);
    const ahorro = comparar(i);
    const html = `<div class="popup__cab">${htmlInsignia(i, precioDe.get(i))}<strong>${esc(f[2] ? nombreMarca(f[2]) : T.estacion)}</strong>
        <button type="button" class="popup__icono" data-fav aria-pressed="false"><svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4-5.7-3.2-5.7 3.2 1.2-6.4L2.8 9.5l6.4-.8z" /></svg></button>
        <button type="button" class="popup__icono" data-compartir title="${esc(O.compartir)}" aria-label="${esc(O.compartir)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 7.5 12 3l4.5 4.5M5 12v7.5h14V12" /></svg></button>
      </div>${esc(f[3])}<br>${esc([f[5], f[4]].filter(Boolean).join(" "))}
      ${hora ? `<div class="popup__hora" title="${esc(O.festivo)}">${hora}</div>` : ""}
      <ul class="popup__precios">${precios}</ul>
      ${ahorro ? `<p class="popup__ahorro">${esc(ahorro)}</p>` : ""}
      <div class="popup__pie">${esc(pie)}</div>
      ${navegar(f[0], f[1])}${enlaceParada}
      ${ficha ? `<div class="popup__acciones">${ficha}</div>` : ""}`;
    if (popup) popup.remove();
    const p = new maplibregl.Popup({ offset: 14, maxWidth: "300px", focusAfterOpen: false, ...(movil() ? { anchor: "bottom" as const } : {}) }).setLngLat([f[1], f[0]]).setHTML(html).addTo(mapa);
    popup = p;
    elegida = i;
    resaltar(i);
    p.on("close", () => {
      if (popup !== p) return;
      popup = null;
      elegida = -1;
      resaltar(-1);
    });
    const el = p.getElement();
    const fav = el.querySelector<HTMLButtonElement>("[data-fav]")!;
    const clave = claveFav(i);
    const es = () => favoritas.some((x) => x.k === clave && x.cc === paisDeE[i]);
    const pintarFav = () => {
      fav.setAttribute("aria-pressed", String(es()));
      fav.title = es() ? O.guardada : O.guardar;
      fav.setAttribute("aria-label", O.guardar);
    };
    pintarFav();
    fav.addEventListener("click", () => {
      favoritas = es() ? favoritas.filter((x) => !(x.k === clave && x.cc === paisDeE[i])) : [...favoritas, { k: clave, cc: paisDeE[i] }];
      guardar("mapa-favoritas", favoritas);
      pintarFav();
      if (modo === "favoritas") listar();
    });
    el.querySelector("[data-compartir]")!.addEventListener("click", () => compartir(i));
    // A pantalla completa en el móvil, la hoja de la lista se pliega para que quepa la ficha entera.
    if (enApp() && movil()) hoja("min");
    encajar(p);
  }

  /** Enlace a una gasolinera: el menú de compartir del móvil o, si no hay, se copia. */
  async function compartir(i: number) {
    const f = E[i];
    const p = precioDe.get(i);
    const enlace = `${location.origin}${location.pathname}#15/${f[0].toFixed(5)}/${f[1].toFixed(5)}/${comb}/g`;
    const texto = [nombre(f), f[4], p != null ? `${cfg.combustibles[comb]} ${euros(p)}` : ""].filter(Boolean).join(" · ");
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return navigator.share({ title: texto, text: texto, url: enlace }).catch(() => {});
    try {
      await navigator.clipboard.writeText(enlace);
      aviso(O.copiado);
    } catch {
      prompt(O.compartir, enlace);
    }
  }

  /** Mueve el mapa lo justo para que la ficha se vea entera: se cortaba por el borde y no se llegaba a «Cómo llegar». */
  function encajar(p: maplibregl.Popup) {
    const ajustar = () => {
      if (popup !== p || !p.isOpen()) return;
      const f = p.getElement().getBoundingClientRect();
      const m = lienzo.getBoundingClientRect();
      const M = 8;
      // En la página, arriba está el botón «Pantalla completa»: la ficha queda por debajo.
      const arriba = movil() && !raiz.classList.contains("mapa--app") ? 60 : M;
      const dx = f.left < m.left + M ? f.left - m.left - M : f.right > m.right - M ? f.right - m.right + M : 0;
      // Si no cabe entera, manda la parte de arriba (nombre y precios).
      const dy = f.top < m.top + arriba || f.height > m.height - arriba - M ? f.top - m.top - arriba : f.bottom > m.bottom - M ? f.bottom - m.bottom + M : 0;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) mapa.panBy([dx, dy], { duration: 250 });
    };
    // Tras el vuelo hasta la gasolinera y la transición de la hoja (0,32 s).
    setTimeout(() => (mapa.isMoving() ? mapa.once("moveend", ajustar) : ajustar()), 380);
  }

  /** Un enlace compartido (#…); ?b=oeste,sur,este,norte encuadra una zona; ?q= busca un sitio; ?e= abre una gasolinera (por su ficha). */
  async function desdeUrl() {
    if (compartido) {
      if (!compartido.estacion) return;
      await cargarPaises(paisesEn([compartido.c[0], compartido.c[1], compartido.c[0], compartido.c[1]]));
      let mejor = { i: -1, d: 0.3 };
      E.forEach((f, i) => {
        const d = km(compartido.c, [f[1], f[0]]);
        if (d < mejor.d) mejor = { i, d };
      });
      if (mejor.i >= 0) {
        if (!precioDe.has(mejor.i)) cambiarA(mejor.i);
        abrir(mejor.i);
      }
      return;
    }
    const e = url.get("e");
    const i = e ? E.findIndex((f) => f[9] === e) : -1;
    if (i >= 0) {
      const f = E[i];
      if (!precioDe.has(i)) cambiarA(i);
      mapa.jumpTo({ center: [f[1], f[0]], zoom: 15 });
      abrir(i);
      return;
    }
    const b = (url.get("b") ?? "").split(",").map(Number);
    if (b.length === 4 && b.every(Number.isFinite)) {
      mapa.fitBounds([b[0], b[1], b[2], b[3]], { padding: 40, maxZoom: 14, duration: 0 });
      return;
    }
    const q = url.get("q");
    if (q) {
      let o = buscador.proponer(q)[0];
      if (!o) {
        await cargarLocalidades();
        o = buscador.proponer(q)[0];
      }
      const s = o ? null : (await geocodificar(q, cfg.lang))[0];
      if (o ?? s) buscador.elegir(o ?? { tipo: "sitio", s: s! }, false);
    }
  }

  /** Si una gasolinera no vende el carburante elegido, se cambia a uno que sí venda para poder enseñarla. */
  function cambiarA(i: number) {
    const cs = combsDe.get(paisDeE[i])!;
    const otro = cs.find((c, j) => E[i][6][j] != null && cfg.combustibles[c]);
    if (otro) {
      comb = otro;
      pintar();
    }
  }

  // ---------------- Carburante y pestañas ----------------

  $$<HTMLButtonElement>("[data-comb]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.comb === comb));
    b.addEventListener("click", () => {
      comb = b.dataset.comb!;
      $$<HTMLButtonElement>("[data-comb]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      precioMax = Infinity;
      try {
        localStorage.setItem(claveComb, comb);
      } catch {
        /* nada */
      }
      pintar();
    });
  });

  $$<HTMLButtonElement>("[data-modo]").forEach((b) =>
    b.addEventListener("click", () => {
      if (hojaActual() === "min") hoja("media");
      const m = b.dataset.modo as Modo;
      if (m === "cerca") return cerca(false);
      if (m === "favoritas") return verFavoritas();
      modo = m;
      limite = PASO_LISTA[m];
      listar();
      if (m === "ruta" && !ruta) {
        // En la página, en el móvil, no se abre el teclado solo: taparía el formulario que se acaba de abrir.
        if (movil() && !enApp()) return formRuta.scrollIntoView({ behavior: suave(), block: "center" });
        if (movil()) hoja("max");
        destino.focus({ preventScroll: true });
      }
    }),
  );
  for (const el of $$<HTMLDivElement>("[data-orden]"))
    el.querySelectorAll<HTMLButtonElement>("[data-valor]").forEach((b) =>
      b.addEventListener("click", () => {
        if (el.dataset.orden === "ruta") prefs.ordenRuta = b.dataset.valor as Preferencias["ordenRuta"];
        else prefs.ordenCerca = b.dataset.valor as Preferencias["ordenCerca"];
        guardarPrefs();
        limite = PASO_LISTA[modo];
        listar();
      }),
    );
  $<HTMLButtonElement>("[data-plegar]").addEventListener("click", () => hoja(hojaActual() === "min" ? "media" : "min"));

  // ---------------- Más cercanas ----------------

  /** Distancia en km entre dos puntos [lon, lat]. */
  function km(a: [number, number], b: [number, number]) {
    const r = Math.PI / 180;
    const dLat = (b[1] - a[1]) * r;
    const dLon = (b[0] - a[0]) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }

  function ubicar(): Promise<[number, number]> {
    return new Promise((ok, mal) => {
      if (!navigator.geolocation) return mal(new Error("sin geolocalización"));
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const c: [number, number] = [pos.coords.longitude, pos.coords.latitude];
          yo?.remove();
          yo = new maplibregl.Marker({ color: "#2f6fde", scale: 0.8 }).setLngLat(c).addTo(mapa);
          ok(c);
        },
        mal,
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
      );
    });
  }

  /** Pestaña «más cercanas». Con `pedir`, o si no hay otro punto de referencia, pregunta dónde estás. */
  async function cerca(pedir: boolean) {
    modo = "cerca";
    limite = PASO_LISTA.cerca;
    if (pedir || !ref) {
      try {
        ref = { c: await ubicar(), tipo: "yo" };
      } catch {
        aviso(T.sinUbicacion);
        if (!ref) {
          const c = mapa.getCenter();
          ref = { c: [c.lng, c.lat], tipo: "centro" };
        }
      }
    }
    movidoPorUsuario = true;
    const [x, y] = ref.c;
    // Los países de alrededor (unos 40 km): cerca de una frontera puede salir a cuenta cruzarla.
    if (!cfg.cc || prefs.vecinos) await cargarPaises(paisesEn([x - 0.5, y - 0.35, x + 0.5, y + 0.35]));
    listar();
    encuadrarCercanas();
  }

  function encuadrarCercanas() {
    if (!ref) return;
    const b = new maplibregl.LngLatBounds(ref.c, ref.c);
    visibles
      .map(({ i }) => ({ i, d: km(ref!.c, [E[i][1], E[i][0]]) }))
      .filter((x) => x.d <= 150)
      .sort((a, c) => a.d - c.d)
      .slice(0, 6)
      .forEach(({ i }) => b.extend([E[i][1], E[i][0]]));
    encuadrar(b, { padding: 60, maxZoom: 14.5 });
  }

  /** Encuadra cuando la lista ya ha cambiado de alto (en el móvil, la hoja de abajo encoge el mapa). */
  function encuadrar(b: maplibregl.LngLatBoundsLike, o: maplibregl.FitBoundsOptions) {
    // En el móvil a pantalla completa la hoja de abajo cambia de alto con una transición: se espera a que acabe.
    const espera = raiz.classList.contains("mapa--app") && movil() && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 360 : 0;
    requestAnimationFrame(() =>
      setTimeout(() => {
        mapa.resize();
        mapa.fitBounds(b, o);
      }, espera),
    );
  }

  $<HTMLButtonElement>("[data-cerca]").addEventListener("click", () => {
    if (hojaActual() === "min") hoja("media");
    verMapa();
    cerca(true);
  });

  let avisoT: number | undefined;
  function aviso(texto: string) {
    estado.textContent = texto;
    estado.hidden = false;
    clearTimeout(avisoT);
    avisoT = window.setTimeout(() => (estado.hidden = true), 4500);
  }

  // ---------------- Buscador ----------------

  /** Localidad del buscador: las que tienen gasolineras (n > 0) y las del nomenclátor (n = 0, con su provincia). */
  interface Lugar { nombre: string; clave: string; cp: Set<string>; n: number; b: [number, number, number, number]; cc: string; region?: string }
  let lugares: Lugar[] = [];
  const claves: string[] = [];
  let nomenclator: Promise<void> | null = null;

  /**
   * Todos los pueblos del país (public/localidades/<cc>.json, de GeoNames), también los que no tienen gasolinera, para
   * poder buscarlos y ver las más cercanas. Se descarga la primera vez que se escribe en un buscador.
   */
  function cargarLocalidades(): Promise<void> {
    const cc = cfg.cc;
    if (!cc || !pais.get(cc)!.localidades) return Promise.resolve();
    nomenclator ??= fetch(`/localidades/${cc.toLowerCase()}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<{ r: string[]; l: [string, number, number, number][] }>) : null))
      .then((j) => {
        if (!j) return;
        const conGasolineras = new Map(lugares.filter((l) => l.cc === cc).map((l) => [l.clave, l]));
        const nuevos: Lugar[] = [];
        for (const [nombre, lat, lon, ri] of j.l) {
          const clave = norm(nombre);
          // Si ya está porque tiene gasolineras (mismo nombre y cerca), se queda esa, que sabe cuántas hay.
          const g = conGasolineras.get(clave);
          if (g && Math.abs(centro(g)[1] - lat) < 0.2 && Math.abs(centro(g)[0] - lon) < 0.25) continue;
          nuevos.push({ nombre, clave, cp: new Set(), n: 0, b: [lon, lat, lon, lat], cc, region: j.r[ri] });
        }
        lugares = [...lugares, ...nuevos];
      })
      .catch(() => {
        nomenclator = null;
      });
    return nomenclator;
  }

  /** Añade al buscador las localidades y las gasolineras de un país recién cargado. */
  function indexar(cc: string, filas: Fila[]) {
    const m = new Map<string, Lugar>();
    for (const f of filas) {
      claves.push(norm(`${f[2]} ${f[3]} ${f[4]} ${f[5]}`));
      const clave = norm(f[4]);
      if (!clave) continue;
      const l = m.get(clave) ?? { nombre: f[4], clave, cp: new Set<string>(), n: 0, b: [f[1], f[0], f[1], f[0]], cc };
      l.n++;
      if (f[5]) l.cp.add(f[5]);
      l.b = [Math.min(l.b[0], f[1]), Math.min(l.b[1], f[0]), Math.max(l.b[2], f[1]), Math.max(l.b[3], f[0])];
      m.set(clave, l);
    }
    lugares = [...lugares, ...m.values()].sort((a, b) => b.n - a.n);
  }
  const centro = (l: Lugar): [number, number] => [(l.b[0] + l.b[2]) / 2, (l.b[1] + l.b[3]) / 2];

  /** `sitio`: dirección o ciudad encontrada en OpenStreetMap (cualquier lugar de Europa). */
  type Opcion = { tipo: "lugar"; l: Lugar } | { tipo: "estacion"; i: number } | { tipo: "sitio"; s: Sitio } | { tipo: "yo" };
  const CABECERAS: Record<string, string> = { lugar: T.lugares, estacion: T.estacion, sitio: O.direcciones };

  /** Desplegable de sugerencias para un campo de texto (buscador principal y salida/destino de la ruta). */
  function autocompletar(input: HTMLInputElement, o: { estaciones: boolean; yo: boolean; alElegir: (op: Opcion, desplazar: boolean) => void }) {
    const ul = document.getElementById(input.getAttribute("aria-controls")!) as HTMLUListElement;
    let opciones: Opcion[] = [];
    let activa = -1;

    function proponer(texto: string): Opcion[] {
      const q = norm(texto);
      const r: Opcion[] = [];
      if (o.yo && (!q || norm(A.miUbicacion).startsWith(q))) r.push({ tipo: "yo" });
      if (q.length < 2) return r;
      const porLugar = lugares
        .map((l) => ({ l, r: l.clave === q ? 0 : l.clave.startsWith(q) ? 1 : [...l.cp].some((c) => norm(c).startsWith(q)) ? 1 : ` ${l.clave}`.includes(` ${q}`) ? 2 : 9 }))
        .filter((x) => x.r < 9)
        .sort((a, b) => a.r - b.r || b.l.n - a.l.n)
        .slice(0, 6);
      r.push(...porLugar.map((x) => ({ tipo: "lugar" as const, l: x.l })));
      if (o.estaciones) {
        const palabras = q.split(" ");
        for (let i = 0, n = 0; i < claves.length && n < 5; i++)
          if (palabras.every((w) => claves[i].includes(w))) {
            r.push({ tipo: "estacion", i });
            n++;
          }
      }
      return r;
    }

    function pintarOpciones() {
      const items: HTMLLIElement[] = [];
      let ultimoTipo = "";
      opciones.forEach((op, k) => {
        if (op.tipo !== ultimoTipo && op.tipo !== "yo") {
          ultimoTipo = op.tipo;
          const cab = document.createElement("li");
          cab.className = "cab";
          cab.setAttribute("role", "presentation");
          cab.textContent = CABECERAS[op.tipo];
          items.push(cab);
        }
        const li = document.createElement("li");
        li.id = `${ul.id}-${k}`;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", String(k === activa));
        if (op.tipo === "yo") li.innerHTML = `<span>⌖ ${esc(A.miUbicacion)}</span>`;
        else if (op.tipo === "lugar") li.innerHTML = `<span>${esc(op.l.nombre)}</span><small>${esc([op.l.n ? nEst(op.l.n) : op.l.region ?? "", combsDe.size > 1 || !cfg.cc ? pais.get(op.l.cc)!.nombre : ""].filter(Boolean).join(" · "))}</small>`;
        else if (op.tipo === "sitio") li.innerHTML = `<span>${esc(op.s.nombre)}</span><small>${esc(op.s.detalle)}</small>`;
        else {
          const f = E[op.i];
          li.innerHTML = `<span>${esc([f[2] ? nombreMarca(f[2]) : "", f[3]].filter(Boolean).join(", "))}</span><small>${esc(f[4])}</small>`;
        }
        li.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
          elegir(op);
        });
        items.push(li);
      });
      if (!opciones.length) items.push(Object.assign(document.createElement("li"), { className: "cab", textContent: buscandoFuera ? "…" : T.nada }));
      ul.replaceChildren(...items);
      ul.hidden = false;
      input.setAttribute("aria-expanded", "true");
      input.setAttribute("aria-activedescendant", activa >= 0 ? `${ul.id}-${activa}` : "");
    }

    function cerrar() {
      ul.hidden = true;
      input.setAttribute("aria-expanded", "false");
    }

    function elegir(op: Opcion, desplazar = true) {
      cerrar();
      input.value = op.tipo === "yo" ? A.miUbicacion : op.tipo === "lugar" ? op.l.nombre : op.tipo === "sitio" ? op.s.nombre : [E[op.i][3], E[op.i][4]].filter(Boolean).join(", ");
      o.alElegir(op, desplazar);
    }

    let espera: number | undefined;
    let esperaFuera: number | undefined;
    let buscandoFuera = false;
    let peticion: AbortController | null = null;
    /** Lo encontrado en OpenStreetMap y para qué texto (se añade a lo propio mientras el texto sea ese). */
    let fuera: { q: string; op: Opcion[] } = { q: "", op: [] };

    const sugerir = () => {
      const q = input.value.trim();
      const propias = proponer(q);
      const nombres = new Set(propias.flatMap((x) => (x.tipo === "lugar" ? [x.l.clave] : [])));
      opciones = [...propias, ...(fuera.q === q ? fuera.op.filter((x) => x.tipo !== "sitio" || !nombres.has(norm(x.s.nombre))) : [])];
      activa = -1;
      if (norm(q).length < 2 && !opciones.length) return cerrar();
      pintarOpciones();
    };
    /** Direcciones y ciudades sin gasolineras propias: solo se pregunta fuera si lo de aquí no basta y al dejar de escribir. */
    const buscarFuera = () => {
      clearTimeout(esperaFuera);
      peticion?.abort();
      buscandoFuera = false;
      const q = input.value.trim();
      const exacta = proponer(q).some((x) => x.tipo === "lugar" && x.l.clave === norm(q));
      if (q.length < 3 || /^\d+$/.test(q) || (exacta && cfg.cc)) return;
      buscandoFuera = true;
      esperaFuera = window.setTimeout(async () => {
        const p = (peticion = new AbortController());
        const c = mapa.getCenter();
        const r = await geocodificar(q, cfg.lang, [c.lng, c.lat], p.signal);
        if (p.signal.aborted) return;
        buscandoFuera = false;
        fuera = { q, op: r.map((s) => ({ tipo: "sitio", s })) };
        if (document.activeElement === input && input.value.trim() === q) sugerir();
      }, 450);
    };
    input.addEventListener("input", () => {
      clearTimeout(espera);
      espera = window.setTimeout(sugerir, 120);
      buscarFuera();
      // La primera vez llegan después los pueblos sin gasolinera: se vuelve a sugerir con ellos.
      if (!nomenclator) cargarLocalidades().then(() => document.activeElement === input && input.value && sugerir());
    });
    input.addEventListener("focus", () => {
      if (o.yo && !input.value) {
        opciones = proponer("");
        pintarOpciones();
      }
    });
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        if (!opciones.length) return;
        ev.preventDefault();
        activa = (activa + (ev.key === "ArrowDown" ? 1 : -1) + opciones.length) % opciones.length;
        pintarOpciones();
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        clearTimeout(espera);
        if (activa < 0) sugerir();
        const op = opciones[Math.max(0, activa)];
        if (op) return elegir(op);
        // Intro antes de que lleguen las direcciones: se buscan y se va a la primera.
        const q = input.value.trim();
        if (q.length < 3) return;
        geocodificar(q, cfg.lang).then(([s]) => {
          if (input.value.trim() !== q) return;
          if (s) elegir({ tipo: "sitio", s });
          else aviso(T.nada);
        });
      } else if (ev.key === "Escape") cerrar();
    });
    input.addEventListener("blur", () => setTimeout(cerrar, 150));
    return { proponer, elegir };
  }

  const buscador = autocompletar(buscar, {
    estaciones: true,
    yo: false,
    alElegir(op, desplazar) {
      sitio?.remove();
      movidoPorUsuario = true;
      if (op.tipo === "lugar" || op.tipo === "sitio") {
        ref = { c: op.tipo === "lugar" ? centro(op.l) : op.s.c, tipo: "lugar", nombre: op.tipo === "lugar" ? op.l.nombre : op.s.nombre };
        if (op.tipo === "lugar" && op.l.n) {
          mapa.fitBounds(op.l.b, { padding: 40, maxZoom: 13.5, ...(desplazar ? {} : { duration: 0 }) });
          if (modo !== "cerca") modo = "baratas";
          listar();
        } else {
          // Dirección o pueblo sin gasolineras: se marca en el mapa y se enseñan las más cercanas, con su distancia.
          sitio = new maplibregl.Marker({ color: "#a8452a", scale: 0.8 }).setLngLat(ref.c).addTo(mapa);
          raiz.classList.remove("mapa--plegado");
          void cerca(false);
        }
      } else if (op.tipo === "estacion") {
        const f = E[op.i];
        mapa.flyTo({ center: [f[1], f[0]], zoom: 15 });
        if (!precioDe.has(op.i)) cambiarA(op.i);
        abrir(op.i);
      }
      if (!desplazar) return;
      if (movil()) buscar.blur(); // cierra el teclado, que tapaba el mapa
      if (!raiz.classList.contains("mapa--app")) raiz.scrollIntoView({ behavior: suave(), block: "start" });
    },
  });

  // ---------------- Ruta ----------------

  let selOrigen: Opcion | null = null;
  let selDestino: Opcion | null = null;
  let selParada: Opcion | null = null;
  autocompletar(origen, { estaciones: false, yo: true, alElegir: (op) => (selOrigen = op) });
  autocompletar(destino, { estaciones: false, yo: false, alElegir: (op) => (selDestino = op) });
  autocompletar(parada, { estaciones: false, yo: false, alElegir: (op) => (selParada = op) });
  parada.addEventListener("input", () => (selParada = null));
  anadirParada.addEventListener("click", () => {
    campoParada.hidden = false;
    anadirParada.hidden = true;
    parada.focus();
  });
  origen.addEventListener("input", () => (selOrigen = null));
  destino.addEventListener("input", () => (selDestino = null));

  /** Lo elegido en la lista o, si solo se ha escrito, la primera localidad que encaje. La salida en blanco es «mi ubicación». */
  async function resolver(input: HTMLInputElement, sel: Opcion | null, vacio: Opcion | null = null): Promise<Opcion | null> {
    if (sel) return sel;
    const q = norm(input.value);
    if (!q) return vacio;
    const l = lugares.find((x) => x.clave === q);
    if (l) return { tipo: "lugar", l };
    const [s] = await geocodificar(input.value.trim(), cfg.lang);
    if (s) return { tipo: "sitio", s };
    const parecido = lugares.find((x) => x.clave.startsWith(q));
    return parecido ? { tipo: "lugar", l: parecido } : null;
  }

  async function punto(op: Opcion): Promise<[number, number]> {
    if (op.tipo === "lugar") return centro(op.l);
    if (op.tipo === "sitio") return op.s.c;
    if (op.tipo === "estacion") return [E[op.i][1], E[op.i][0]];
    const c = await ubicar();
    ref = { c, tipo: "yo" };
    return c;
  }

  formRuta.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const boton = formRuta.querySelector<HTMLButtonElement>("button[type=submit]")!;
    boton.disabled = true;
    resumen.textContent = A.calculando;
    try {
      await cargarLocalidades();
      const o = await resolver(origen, selOrigen, { tipo: "yo" });
      const d = await resolver(destino, selDestino);
      const v = parada.value.trim() ? await resolver(parada, selParada) : null;
      if (!o || !d || (parada.value.trim() && !v)) {
        resumen.textContent = "";
        return aviso(A.rutaFalta);
      }
      let a: [number, number];
      try {
        a = await punto(o);
      } catch {
        aviso(T.sinUbicacion);
        resumen.textContent = "";
        return;
      }
      const b = await punto(d);
      paradaRuta = v ? await punto(v) : null;
      const gen = ++generacion;
      // La más rápida y las alternativas que encuentre OSRM (con parada solo hay una); después, en segundo plano,
      // las que pasan por localidades a un lado y otro del trayecto.
      rutas = (await pedirRuta([a, ...(paradaRuta ? [paradaRuta] : []), b], !paradaRuta)).slice(0, 3);
      // Las gasolineras de los países que cruza (también los que aún no se habían visto).
      await cargarPaises([...new Set(rutas.flatMap((x) => paisesRuta(x.coords)))]);
      if (gen !== generacion) return;
      resumen.textContent = "";
      movidoPorUsuario = true;
      if (movil()) hoja("media");
      const todas = rutas.flatMap((x) => x.coords);
      const caja = todas.reduce((bb, c) => bb.extend(c), new maplibregl.LngLatBounds(todas[0], todas[0]));
      encuadrar(caja, { padding: movil() ? 30 : 50 });
      trayecto.textContent = [origen.value || A.miUbicacion, ...(paradaRuta ? [parada.value] : []), destino.value].join(" → ");
      formRuta.classList.add("mapa__ruta--hecha");
      // La hoja de abajo se queda a media altura: se ven la ruta en el mapa, las alternativas y la lista.
      modo = "ruta";
      limite = PASO_LISTA.ruta;
      usarRuta(0, a, b);
      if (movil()) {
        (document.activeElement as HTMLElement | null)?.blur();
        hoja("media");
        verMapa();
      }
      if (!paradaRuta) buscarAlternativas(a, b, gen);
    } catch {
      resumen.textContent = "";
      aviso(A.rutaError);
    } finally {
      boton.disabled = false;
    }
  });

  /** Elige una de las rutas: la pinta en azul (las otras en gris) y busca las gasolineras que quedan en ella. */
  function usarRuta(k: number, a = ruta?.a, b = ruta?.b) {
    const rt = rutas[k];
    if (!rt || !a || !b) return;
    rutaElegida = k;
    ruta = { km: rt.km, en: filtrar(corredorDe(rt), kmDesvio), a, b, ...(paradaRuta ? { v: { c: paradaRuta, km: kmEnRuta(rt, paradaRuta) } } : {}) };
    pintarRutas();
    popup?.remove();
    // Con los países vecinos apagados, los de la ruta aparecen ahora; y los colores pasan a comparar las de la ruta.
    pintar();
  }

  /** Punto kilométrico de la ruta más cercano a un sitio (para ordenar las paradas en Google Maps). */
  function kmEnRuta(rt: { coords: [number, number][]; km: number }, c: [number, number]) {
    let acum = 0;
    let mejor = { d: Infinity, km: 0 };
    rt.coords.forEach((p, n) => {
      if (n) acum += km(rt.coords[n - 1], p);
      const d = km(p, c);
      if (d < mejor.d) mejor = { d, km: acum };
    });
    return mejor.km;
  }

  /** Paradas para Google Maps en el orden en que se pasa por ellas: la de la ruta (si hay) y la gasolinera. */
  function paradas(i: number) {
    const f = E[i];
    const g = { t: `${f[0]},${f[1]}`, km: ruta!.en.get(i)!.km };
    const lista = ruta!.v ? [g, { t: `${ruta!.v.c[1]},${ruta!.v.c[0]}`, km: ruta!.v.km }] : [g];
    return lista
      .sort((x, y) => x.km - y.km)
      .map((x) => x.t)
      .join("%7C");
  }

  /** «3 h 20 min», «45 min» */
  const duracion = (min: number) => {
    const m = Math.round(min);
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
  };

  /** Corredor de una ruta, calculado una vez (con el radio mayor que haga falta) y guardado. */
  function corredorDe(rt: Ruta): Corredor {
    const radio = Math.max(CORREDOR_MAX, kmDesvio);
    if (!rt.todas || (rt.radio ?? 0) < radio || rt.hasta !== E.length) {
      rt.todas = corredor(rt.coords, radio, rt.km);
      rt.radio = radio;
      rt.hasta = E.length;
    }
    return rt.todas;
  }
  const filtrar = (todas: Corredor, max: number): Corredor => new Map([...todas].filter(([, x]) => x.d <= max));

  /** Gasolineras con el carburante y los filtros elegidos a menos de `max` km de una ruta, y la más barata. */
  function enRuta(rt: Ruta, max: number) {
    let n = 0;
    let min = Infinity;
    for (const [i, x] of corredorDe(rt)) {
      const p = precioDe.get(i);
      if (p == null || x.d > max || !pasa(i, p)) continue;
      n++;
      if (p < min) min = p;
    }
    return { n, min };
  }

  function pintarRutas() {
    (mapa.getSource("ruta") as maplibregl.GeoJSONSource).setData({
      type: "FeatureCollection",
      features: rutas.map((x, n) => ({ type: "Feature", properties: { k: n, sel: n === rutaElegida ? 1 : 0 }, geometry: { type: "LineString", coordinates: x.coords } })),
    });
  }

  /** Tarjetas para cambiar de ruta (solo si hay más de una), de la más rápida a la más lenta. */
  function pintarAlternativas(buscando = false) {
    alternativas.hidden = rutas.length < 2 && !buscando;
    const rapida = Math.min(...rutas.map((x) => x.min));
    const orden = rutas.map((x, n) => ({ x, n })).sort((a, b) => a.x.min - b.x.min);
    const tarjetas: HTMLElement[] = orden.map(({ x, n }) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-pressed", String(n === rutaElegida));
      const mas = Math.round(x.min - rapida);
      const { n: cuantas, min } = enRuta(x, kmDesvio);
      const km = `${nf0.format(Math.round(x.km))} km`;
      const nombre = x.min === rapida ? `${A.rapida} · ${km}` : x.via ? `${rellenar(A.via, { l: x.via })} · ${km}` : km;
      b.innerHTML =
        `<span class="alt__linea" aria-hidden="true"></span>` +
        `<span class="alt__tiempo"><strong>${esc(duracion(x.min))}</strong>${mas > 0 ? ` <em>+${esc(duracion(mas))}</em>` : ""}</span>` +
        `<span class="alt__nombre">${esc(nombre)}</span>` +
        `<span class="alt__datos">${esc(nEst(cuantas))}${cuantas ? ` · ${esc(rellenar(A.desdePrecio, { p: euros(min) }))}` : ""}</span>`;
      b.addEventListener("click", () => usarRuta(n));
      return b;
    });
    if (buscando) tarjetas.push(Object.assign(document.createElement("p"), { className: "alt__buscando", textContent: A.buscandoAlt }));
    alternativas.replaceChildren(...tarjetas);
  }

  /** Pide a OSRM una ruta por esos puntos (y sus alternativas, si `alternativas`). */
  async function pedirRuta(puntos: [number, number][], alternativas = false): Promise<Ruta[]> {
    const q = puntos.map((p) => p.map((x) => x.toFixed(5)).join(",")).join(";");
    const r = await fetch(`${OSRM}${q}?overview=full&geometries=geojson&alternatives=${alternativas ? "3" : "false"}`, { signal: AbortSignal.timeout(20000) });
    const j = (await r.json()) as { code: string; routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] };
    if (!r.ok || j.code !== "Ok" || !j.routes?.length) throw new Error(j.code);
    return j.routes.map((x) => ({ coords: x.geometry.coordinates, km: x.distance / 1000, min: x.duration / 60 }));
  }

  /**
   * Localidades con gasolineras a un lado y otro del trayecto, por las que puede tener sentido pasar: en el tramo
   * central (20–80 %) y separadas de la línea recta entre el 8 y el 30 % de su longitud. Se prefieren las más
   * grandes y cercanas, que suelen estar en carreteras principales (Madrid → Sevilla por Mérida o por Córdoba).
   */
  function candidatosVia(a: [number, number], b: [number, number]) {
    const kx = 111.32 * Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
    const ky = 110.574;
    const dx = (b[0] - a[0]) * kx;
    const dy = (b[1] - a[1]) * ky;
    const L = Math.hypot(dx, dy);
    if (L < 40) return [];
    const lados: Record<string, { s: number; l: Lugar }[]> = { izq: [], der: [] };
    for (const l of lugares) {
      if (l.n < 4) continue;
      const c = centro(l);
      const x = (c[0] - a[0]) * kx;
      const y = (c[1] - a[1]) * ky;
      const t = (x * dx + y * dy) / (L * L);
      const perp = (x * -dy + y * dx) / L;
      if (t < 0.2 || t > 0.8 || Math.abs(perp) < 0.08 * L || Math.abs(perp) > 0.3 * L) continue;
      lados[perp > 0 ? "izq" : "der"].push({ s: l.n / (1 + Math.abs(perp) / (0.1 * L)), l });
    }
    return Object.values(lados).flatMap((c) => c.sort((x, y) => y.s - x.s).slice(0, 2).map((x) => x.l));
  }

  async function buscarAlternativas(a: [number, number], b: [number, number], gen: number) {
    const cands = candidatosVia(a, b);
    if (!cands.length || rutas.length >= 4) return;
    pintarAlternativas(true);
    const hechas = await Promise.allSettled(cands.map((l) => pedirRuta([a, centro(l), b]).then((r) => ({ ...r[0], via: l.nombre }))));
    if (gen !== generacion || !ruta) return;
    const rapida = Math.min(...rutas.map((x) => x.min));
    const nuevas = hechas
      .flatMap((h) => (h.status === "fulfilled" ? [h.value] : []))
      // Solo las que no alargan demasiado el viaje y no son casi la misma que otra.
      .filter((x) => x.min <= rapida * 1.35)
      .sort((x, y) => x.min - y.min);
    for (const x of nuevas) {
      if (rutas.length >= 4) break;
      if (rutas.some((o) => Math.abs(o.km - x.km) / o.km < 0.02 && Math.abs(o.min - x.min) / o.min < 0.03)) continue;
      rutas.push(x);
    }
    pintarRutas();
    // Una alternativa puede pasar por otro país (por Italia en vez de por Suiza): se cuentan también sus gasolineras.
    await cargarPaises([...new Set(rutas.flatMap((x) => paisesRuta(x.coords)))]);
    if (gen !== generacion) return;
    pintarAlternativas();
  }

  quitar.addEventListener("click", () => {
    generacion++;
    ruta = null;
    rutas = [];
    paradaRuta = null;
    parada.value = "";
    selParada = null;
    campoParada.hidden = true;
    anadirParada.hidden = false;
    pintarAlternativas();
    formRuta.classList.remove("mapa__ruta--hecha");
    (mapa.getSource("ruta") as maplibregl.GeoJSONSource).setData({ type: "FeatureCollection", features: [] });
    pintar();
  });
  $<HTMLButtonElement>("[data-editar]").addEventListener("click", () => {
    formRuta.classList.remove("mapa__ruta--hecha");
    destino.focus({ preventScroll: true });
  });
  // ---------------- Distancia máxima a la carretera ----------------
  // Cambiarla no cambia la ruta: solo qué gasolineras quedan en ella (sin volver a calcular nada).

  const botonesKm = [...desvioEl.querySelectorAll<HTMLButtonElement>("[data-km]")];
  const fijos = botonesKm.map((b) => Number(b.dataset.km));

  function marcarDesvio() {
    const propio = !fijos.includes(kmDesvio);
    botonesKm.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.km) === kmDesvio)));
    kmOtra.setAttribute("aria-pressed", String(propio));
    kmOtra.textContent = propio ? kmTexto(kmDesvio) : A.otra;
  }

  function ponerDesvio(v: number) {
    kmDesvio = Math.round(v * 10) / 10;
    guardar("mapa-desvio", kmDesvio);
    marcarDesvio();
    if (ruta) usarRuta(rutaElegida);
  }

  /** Cuántas gasolineras hay en la ruta elegida con cada distancia (en los botones). */
  function contarDesvios() {
    const rt = rutas[rutaElegida];
    if (!rt) return;
    botonesKm.forEach((b) => {
      const n = enRuta(rt, Number(b.dataset.km)).n;
      b.querySelector("[data-n]")!.textContent = nf0.format(n);
    });
  }

  botonesKm.forEach((b) =>
    b.addEventListener("click", () => {
      kmCaja.hidden = true;
      kmOtra.setAttribute("aria-expanded", "false");
      ponerDesvio(Number(b.dataset.km));
    }),
  );
  kmOtra.addEventListener("click", () => {
    const abrir = kmCaja.hidden;
    kmCaja.hidden = !abrir;
    kmOtra.setAttribute("aria-expanded", String(abrir));
    if (abrir) {
      kmInput.value = fijos.includes(kmDesvio) ? "" : String(kmDesvio);
      kmInput.focus();
    }
  });
  let kmEspera: number | undefined;
  kmInput.addEventListener("input", () => {
    clearTimeout(kmEspera);
    kmEspera = window.setTimeout(() => {
      const v = parseFloat(kmInput.value.replace(",", "."));
      if (v >= 0.1 && v <= 30) ponerDesvio(v);
    }, 350);
  });
  kmInput.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      kmInput.blur();
    }
  });
  marcarDesvio();

  /**
   * Gasolineras a menos de `maxKm` (en línea recta) de la ruta, con su distancia a la carretera y el punto
   * kilométrico donde quedan. Proyección plana alrededor de la latitud media (sobra para unos pocos km) y una
   * rejilla de tramos para no comparar cada gasolinera con todos los puntos de la ruta.
   */
  function corredor(coords: [number, number][], maxKm: number, totalKm: number) {
    const lat0 = ((coords.reduce((s, c) => s + c[1], 0) / coords.length) * Math.PI) / 180;
    const kx = 111.32 * Math.cos(lat0);
    const ky = 110.574;
    const P = coords.map(([lo, la]) => [lo * kx, la * ky]);
    const acum = [0];
    for (let s = 1; s < P.length; s++) acum.push(acum[s - 1] + Math.hypot(P[s][0] - P[s - 1][0], P[s][1] - P[s - 1][1]));
    const escalaKm = acum[acum.length - 1] ? totalKm / acum[acum.length - 1] : 1;
    const celda = Math.max(5, maxKm * 2);
    const rejilla = new Map<string, number[]>();
    for (let s = 0; s < P.length - 1; s++) {
      const [x1, y1] = P[s];
      const [x2, y2] = P[s + 1];
      for (let cx = Math.floor((Math.min(x1, x2) - maxKm) / celda); cx <= Math.floor((Math.max(x1, x2) + maxKm) / celda); cx++)
        for (let cy = Math.floor((Math.min(y1, y2) - maxKm) / celda); cy <= Math.floor((Math.max(y1, y2) + maxKm) / celda); cy++) {
          const k = `${cx},${cy}`;
          const l = rejilla.get(k);
          if (l) l.push(s);
          else rejilla.set(k, [s]);
        }
    }
    const en = new Map<number, { d: number; km: number }>();
    E.forEach((f, i) => {
      const x = f[1] * kx;
      const y = f[0] * ky;
      const tramos = rejilla.get(`${Math.floor(x / celda)},${Math.floor(y / celda)}`);
      if (!tramos) return;
      let mejor = Infinity;
      let pk = 0;
      for (const s of tramos) {
        const [x1, y1] = P[s];
        const dx = P[s + 1][0] - x1;
        const dy = P[s + 1][1] - y1;
        const l2 = dx * dx + dy * dy;
        const t = l2 ? Math.min(1, Math.max(0, ((x - x1) * dx + (y - y1) * dy) / l2)) : 0;
        const dist = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
        if (dist < mejor) {
          mejor = dist;
          pk = acum[s] + t * Math.sqrt(l2);
        }
      }
      if (mejor <= maxKm) en.set(i, { d: mejor, km: pk * escalaKm });
    });
    return en;
  }

  // ---------------- Hoja de la lista (móvil a pantalla completa) ----------------
  // Tres alturas: plegada (solo las pestañas), a media pantalla y casi entera (para escribir la ruta con el
  // teclado abierto). Se cambia arrastrando el asa o tocándola.

  type Hoja = "min" | "media" | "max";
  function hojaActual(): Hoja {
    return raiz.classList.contains("mapa--plegado") ? "min" : raiz.classList.contains("mapa--hoja-max") ? "max" : "media";
  }
  function hoja(h: Hoja) {
    raiz.classList.toggle("mapa--plegado", h === "min");
    raiz.classList.toggle("mapa--hoja-max", h === "max");
    asa.setAttribute("aria-expanded", String(h !== "min"));
  }
  // Al escribir la salida o el destino en el móvil, la hoja sube: los campos quedan arriba y el teclado no los tapa.
  for (const input of [origen, destino, parada]) {
    input.addEventListener("focus", () => {
      if (raiz.classList.contains("mapa--app") && movil()) hoja("max");
    });
  }
  asa.addEventListener("pointerdown", (ev) => {
    if (!(raiz.classList.contains("mapa--app") && movil())) return;
    const y0 = ev.clientY;
    const h0 = panel.getBoundingClientRect().height;
    let movido = false;
    try {
      asa.setPointerCapture(ev.pointerId);
    } catch {
      /* sin captura: el arrastre sigue funcionando mientras el dedo esté sobre el asa */
    }
    const mover = (e: PointerEvent) => {
      const dy = e.clientY - y0;
      if (!movido && Math.abs(dy) < 6) return;
      movido = true;
      raiz.classList.add("mapa--arrastrando");
      panel.style.height = `${Math.min(Math.max(h0 - dy, 96), innerHeight - 168)}px`;
    };
    const soltar = () => {
      asa.removeEventListener("pointermove", mover);
      asa.removeEventListener("pointerup", soltar);
      asa.removeEventListener("pointercancel", soltar);
      const h = panel.getBoundingClientRect().height;
      raiz.classList.remove("mapa--arrastrando");
      panel.style.height = "";
      if (!movido) return hoja(hojaActual() === "min" ? "media" : hojaActual() === "media" ? "max" : "media");
      hoja(h < innerHeight * 0.26 ? "min" : h > innerHeight * 0.6 ? "max" : "media");
    };
    asa.addEventListener("pointermove", mover);
    asa.addEventListener("pointerup", soltar);
    asa.addEventListener("pointercancel", soltar);
  });
  asa.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowUp") hoja(hojaActual() === "min" ? "media" : "max");
    else if (ev.key === "ArrowDown") hoja(hojaActual() === "max" ? "media" : "min");
    else return;
    ev.preventDefault();
  });
  // ---------------- Anuncio anclado de AdSense ----------------
  // Si AdSense pone un anuncio anclado abajo (formato de los anuncios automáticos), el mapa a pantalla completa
  // se acorta lo que mida para que no tape la lista. No se toca el anuncio: solo se le deja su hueco.
  function huecoAnuncio() {
    let h = 0;
    for (const ins of document.querySelectorAll<HTMLElement>("ins.adsbygoogle[data-anchor-status]")) {
      if (ins.dataset.anchorStatus !== "displayed") continue;
      const r = ins.getBoundingClientRect();
      if (r.height > 0 && r.top > innerHeight / 2 && r.bottom >= innerHeight - 4) h = Math.max(h, Math.round(innerHeight - r.top));
    }
    document.documentElement.style.setProperty("--anuncio-abajo", `${h}px`);
  }
  const vigilados = new WeakSet<Element>();
  const vigiaAnuncio = new MutationObserver(huecoAnuncio);
  // El anuncio anclado lo añade AdSense directamente en <body>; luego cambia de estado y de tamaño al plegarlo.
  new MutationObserver(() => {
    for (const ins of document.querySelectorAll<HTMLElement>("body > ins.adsbygoogle")) {
      if (vigilados.has(ins)) continue;
      vigilados.add(ins);
      vigiaAnuncio.observe(ins, { attributes: true, attributeFilter: ["data-anchor-status", "style"] });
    }
    huecoAnuncio();
  }).observe(document.body, { childList: true });
  addEventListener("resize", huecoAnuncio);

  // ---------------- Pantalla completa (modo aplicación) ----------------
  // Solo se entra con el botón «Pantalla completa»: antes se abría sola al buscar o al tocar una pestaña, y quien
  // no veía la ✕ se quedaba atrapado en ella.

  const suave = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  /** En la página, en el móvil, la lista queda debajo del mapa: se sube hasta él para ver lo que se ha elegido. */
  function verMapa() {
    if (movil() && !raiz.classList.contains("mapa--app")) raiz.scrollIntoView({ behavior: suave(), block: "start" });
  }

  // En iPhone, «overflow: hidden» no impide que la página de detrás se desplace: el dedo movía la página
  // (y la barra de Safari) en vez del mapa. Se fija el body en su sitio y al salir se vuelve a donde estaba.
  let scrollAntes = 0;
  function bloquearPagina(si: boolean) {
    const b = document.body.style;
    if (si) {
      scrollAntes = scrollY;
      Object.assign(b, { position: "fixed", top: `-${scrollAntes}px`, left: "0", right: "0", width: "100%" });
    } else {
      Object.assign(b, { position: "", top: "", left: "", right: "", width: "" });
      scrollTo({ top: scrollAntes, behavior: "instant" });
    }
  }

  function entrarApp() {
    if (raiz.classList.contains("mapa--app")) return;
    raiz.classList.add("mapa--app");
    document.documentElement.classList.add("mapa-abierto");
    bloquearPagina(true);
    mapa.cooperativeGestures.disable();
    history.pushState({ mapaApp: true }, "");
    requestAnimationFrame(() => mapa.resize());
  }

  function salirApp(desdeHistorial = false) {
    if (!raiz.classList.contains("mapa--app")) return;
    raiz.classList.remove("mapa--app", "mapa--plegado", "mapa--hoja-max");
    document.documentElement.classList.remove("mapa-abierto");
    bloquearPagina(false);
    mapa.cooperativeGestures.enable();
    if (!desdeHistorial && history.state?.mapaApp) history.back();
    requestAnimationFrame(() => mapa.resize());
  }

  window.addEventListener("popstate", () => salirApp(true));
  $<HTMLButtonElement>("[data-salir]").addEventListener("click", () => salirApp());
  $<HTMLButtonElement>("[data-abrir-app]").addEventListener("click", () => entrarApp());
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !document.querySelector("dialog[open]") && raiz.classList.contains("mapa--app") && !(ev.target instanceof HTMLInputElement)) salirApp();
  });
}
