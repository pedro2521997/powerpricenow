// HTML de un hueco de anuncio. Lo usan el componente Anuncio.astro y la página de cada guía, que
// los reparte entre sus apartados (conAnuncios en lib/guias.ts). En JavaScript plano, sin tipos de Astro.
//
// Reglas (políticas de AdSense y principios de la web):
//  - Siempre con la etiqueta «Publicidad».
//  - Nunca dentro del resultado de una calculadora ni pegado a sus botones.
//  - Espacio reservado para que la página no salte al cargar el anuncio; si Google no tiene anuncio, el hueco se quita.
//  - Primero el dato: nunca justo debajo de la cabecera, ni dos seguidos sin contenido en medio.

import config from "../anuncios.json" with { type: "json" };

/** @typedef {"horizontal" | "articulo" | "lateral" | "multiplex"} TipoAnuncio */

/** ¿Se muestran huecos de muestra, del tamaño real, en vez de anuncios? En desarrollo, o al construir con PREVIEW_ANUNCIOS=1.
 *  Así en local nunca se piden anuncios de verdad (Google podría contarlos como tráfico no válido). */
export const verHuecos = (dev = false) => dev || process.env.PREVIEW_ANUNCIOS === "1";

/** ¿Se carga el script de AdSense (y con él su gestor de consentimiento)? Siempre que haya bloques activos, o en revisión con «codigo». */
export const codigoAdsense = (dev = false) => !verHuecos(dev) && (config.activo || config.codigo === true);
export const clienteAdsense = () => config.cliente;
/** ID de editor real (no el de ejemplo): basta para la etiqueta meta y ads.txt, que no cargan nada de Google. */
export const cuentaAdsense = () => (/^ca-pub-(?!0+$)\d{10,}$/.test(config.cliente) ? config.cliente : null);

/** El tamaño de «horizontal» y «lateral» lo fija el CSS (.anuncio en componentes.css) según el ancho de la pantalla, sin
 *  data-ad-format: así Google no los estira y el hueco mide siempre lo mismo. El «multiplex» del final va en una sola
 *  fila de cuatro en el ordenador y en una lista de cuatro en el móvil.
 *  @type {Record<TipoAnuncio, string>} */
const FORMATO = {
  horizontal: "",
  lateral: "",
  articulo: ' data-ad-layout="in-article" data-ad-format="fluid"',
  multiplex: ' data-ad-format="autorelaxed" data-matched-content-ui-type="image_sidebyside,image_stacked" data-matched-content-rows-num="4,1" data-matched-content-columns-num="1,4"',
};

/**
 * @param {TipoAnuncio} tipo
 * @param {{ dev?: boolean }} [o]
 */
export function anuncioHtml(tipo, o = {}) {
  // La etiqueta se escribe por CSS en el idioma de la página (Base.astro: «Anzeige», «Publicité»…).
  const etiqueta = '<span class="anuncio__l anuncio__l--idioma"></span>';
  if (verHuecos(o.dev)) return `<div class="anuncio anuncio--${tipo}">${etiqueta}<div class="anuncio__m">AdSense · ${tipo}</div></div>`;
  if (!config.activo) return "";
  return `<div class="anuncio anuncio--${tipo}">${etiqueta}<ins class="adsbygoogle" data-ad-client="${config.cliente}" data-ad-slot="${config.bloques[tipo]}"${FORMATO[tipo]}></ins></div>`;
}
