// Direcciones y localidades de toda Europa con Photon (komoot, sobre OpenStreetMap): gratis y sin clave, para uso
// moderado. Completa al buscador propio: calles, sitios sin gasolinera y ciudades de países sin mapa (Múnich → Barcelona).

export interface Sitio {
  nombre: string;
  detalle: string;
  c: [number, number];
}

interface Rasgo {
  geometry: { coordinates: [number, number] };
  properties: { name?: string; street?: string; housenumber?: string; city?: string; postcode?: string; state?: string; country?: string; osm_key?: string };
}

/** De lo que devuelve Photon a lo que se enseña, sin repetidos. Con `portal` (se ha escrito un número), la calle y el
 *  número mandan sobre el nombre de lo que haya allí. */
export function aSitios(rasgos: Rasgo[], portal = false): Sitio[] {
  const vistos = new Set<string>();
  const r: Sitio[] = [];
  for (const { geometry, properties: p } of rasgos) {
    const calle = p.street && [p.street, p.housenumber].filter(Boolean).join(" ");
    const nombre = portal && p.housenumber ? calle : (p.name ?? calle);
    if (!nombre) continue;
    const detalle = [p.name && calle && calle !== nombre ? calle : "", p.city && p.city !== nombre ? p.city : p.osm_key === "place" && p.state !== nombre ? p.state : "", p.country].filter(Boolean).join(", ");
    const clave = `${nombre}|${detalle}`.toLowerCase();
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    r.push({ nombre, detalle, c: geometry.coordinates });
  }
  return r;
}

/** Hasta cinco sitios que encajan con el texto, mejor los cercanos a `cerca`. Si el servicio falla, ninguno. */
export async function geocodificar(q: string, lang: string, cerca?: [number, number], senal?: AbortSignal): Promise<Sitio[]> {
  const u = new URLSearchParams({ q, limit: "5", bbox: "-25,27,35,71.5" });
  if (["de", "en", "fr"].includes(lang)) u.set("lang", lang);
  if (cerca) {
    u.set("lon", cerca[0].toFixed(1));
    u.set("lat", cerca[1].toFixed(1));
  }
  try {
    const r = await fetch(`https://photon.komoot.io/api/?${u}`, { signal: senal ?? AbortSignal.timeout(8000) });
    return r.ok ? aSitios(((await r.json()) as { features: Rasgo[] }).features, /\d/.test(q)) : [];
  } catch {
    return [];
  }
}
