# Sistema de diseño de PowerPriceNow

> Un panel de precios de carretera: terracota clara sobre crema, tinta oscura y la cifra por delante.

Los valores están en [tokens.css](../apps/global/src/compartido/styles/tokens.css). `theme.css`, `tokens.json` y `variables.css`, en esta misma carpeta, son del sistema anterior (verde, compartido con ComparadorTarifaLuz) y ya no se usan.

## Color

| Token | Valor | Uso |
|---|---|---|
| `--color-naranja` | `#e69570` | Cabecera de cada página, pestaña activa, raya del pie. Encima, solo tinta: ni gris ni blanco |
| `--color-brasa` | `#a8452a` | Enlaces y botones sobre fondo claro |
| `--color-ambar` | `#f6cf8a` | Crema dorada: acción destacada y detalles sobre oscuro |
| `--color-tinta` | `#24160f` | Texto, pie y dorso de las tarjetas |
| `--color-fondo` / `--color-papel` | `#faf6ee` / `#ffffff` | Secciones alternas y tarjetas |

**Escala de precio** (gráficos, mapa, portada): barato `#e6ad5c` → normal `#cf6540` → caro `#6f2a1a`. Cuanto más caro, más oscuro. Es una sola gama con la claridad en orden, así que se distingue también con daltonismo. En `scripts/mapa.ts` está repetida en hexadecimal porque MapLibre no lee variables CSS.

El verde y el rojo quedan solo para diferencias de precio en texto (`--color-baja`, `--color-sube`). El símbolo verde de ComparadorTarifaLuz se mantiene en los enlaces que llevan a esa web.

## Letra

- **Archivo** (ancha, 700–760) para titulares y cifras.
- **DM Sans** para todo lo demás.
- Los tamaños van en el CSS (`h1`, `h2`, `.stat__value`), no en cada página. Título de bloque: `<h2 class="h-sec">`.

## Forma

Tarjetas con borde fino y sin sombra, radio 12 px; botones 8 px; etiquetas redondas. Las ilustraciones (`scripts/ilustraciones.py`) no tienen fondo: se dibujan sobre el naranja y solo salen en pantallas anchas.

## Anuncios

Todos salen de `lib/anuncios-html.mjs` y `components/Anuncio.astro`.

- **Primero el dato.** Nunca justo debajo de la cabecera, ni dos seguidos sin contenido en medio.
- Como mucho dos horizontales por página, más el bloque del final.
- Tamaño exacto y reservado: 336×280 en el móvil, 728×90 en tabletas, 970×90 en el ordenador. También el del final: el «multiplex» de Google no admite un alto fijo y movía el pie al cargar.
- Siempre en su panel gris cálido y con la etiqueta en el idioma de la página.
- Si Google no tiene anuncio o hay un bloqueador, el hueco desaparece.
- En local se ven huecos de muestra del mismo tamaño, nunca anuncios reales. `PREVIEW_ANUNCIOS=1 npm run build` hace lo mismo en la web construida.

## Mapa de gasolineras

- **El mapa manda.** Cabecera de dos líneas como mucho (título y hora de los datos); la explicación, las cifras y las preguntas van debajo.
- **Orden de los controles:** buscador, «Cerca de mí» (único botón lleno), Filtros y Personalizar; debajo, los carburantes (el gasóleo primero) y, tras una raya, los filtros rápidos.
- **Filtros y ajustes** se abren en un `<dialog>`: ventana centrada en el ordenador, hoja que sube desde abajo en el móvil. Lo elegido se aplica al momento; el botón de abajo solo cierra.
- **Cuatro listas** en pestañas: más baratas, más cercanas, en mi ruta y favoritas (★).
- **Colores:** cada gasolinera se compara con las de su país; con una ruta, con las de la ruta. Se puede cambiar a «lo que se ve».
- **Pantalla completa:** solo se entra con su botón y siempre hay uno visible para cerrarla. Escape cierra antes la ventana de filtros o ajustes.
- **Privacidad:** coche, descuentos, favoritas y última vista se guardan solo en el navegador (`scripts/mapa/preferencias.ts`).
- **Países:** `cc = "EU"` es el mapa con todos. Las gasolineras de cada país se descargan al acercarse, al cruzarlo una ruta o al tocar su etiqueta. Para añadir uno: sus datos en `scripts/estaciones-global.mjs`, `LIMITES`, `HUSO`, `GASOLINA` y `FUENTE_MAPA` en `lib/mapa.ts` y su contorno en `scripts/mapa/paises.ts`.
