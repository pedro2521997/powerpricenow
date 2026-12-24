# PowerPriceNow.com

Precio de la luz hora a hora en Europa, y gasolineras y carburantes de España, Francia, Italia y Portugal. Sistema de diseño en [docs/DESIGN.md](docs/DESIGN.md).

Hasta diciembre de 2026 estaba en el mismo repositorio que [comparadortarifaluz.es](https://comparadortarifaluz.es), su web hermana: el historial anterior incluye las dos.

## Arrancar

```bash
npm install
npm run dev                  # http://localhost:4322
npm test
npm run build                # web estática en apps/global/dist (unos 2 minutos)
npm run seo                  # títulos, descripciones y enlaces rotos de lo construido
```

Para construirla hacen falta las gasolineras, que no van al repositorio: `npm run carburantes` y `npm run estaciones:global`.

## Estructura

```
apps/global             Astro: páginas, textos de los 11 idiomas, guías, mapas
apps/global/src/compartido  Estilos y piezas que venían de la web de la luz (copia propia: se cambian aquí)
apps/worker-global      Worker `lst-global`: sirve la web, el cambio de día a medianoche de cada país y el bot de Telegram
apps/worker-global-www  Worker `lst-global-www`: redirige www.powerpricenow.com
data/global             Precios por zona y día, y fx.json (cambios de moneda)
data/global-mix         De qué se genera la electricidad
data/global-prevision   Previsiones de consumo y renovables
data/carburantes        Medias diarias de España (las gasolineras una a una no van al repositorio)
scripts                 Descargas, redes, IndexNow, logotipos y localidades
```

## Automatismos (GitHub Actions)

| Workflow | Cuándo | Qué hace |
|---|---|---|
| `diario.yml` | 12:15 y 19:45 UTC, y con cada subida a `main` | Descarga precios, prueba, construye, despliega, avisa a los buscadores y publica en Telegram |
| `redes.yml` | 11:30, 14:00 y 16:30 UTC | Publica en el canal lo que toque |
| `bots.yml` | A mano | Pone el token del bot en el Worker y registra el webhook |
| `www-global.yml` | Si cambia su Worker | Despliega la redirección de www |

**Interruptor:** con la variable `GLOBAL_ACTIVO` distinta de `true` solo se construye y se prueba. No se despliega ni se publica nada.

**Minutos:** cada build tarda entre 10 y 20. Más de la mitad es esperar a ENTSO-E, que responde lento: unos 2 minutos los precios y casi 6 el mix y las previsiones. Dos al día son unos 750 minutos al mes. Con el repositorio público no cuestan; en uno privado salen de los 2.000 gratuitos de la cuenta, que se reparten entre todos los repositorios privados.

### Configuración en GitHub

*Settings → Secrets and variables → Actions*:

| Nombre | Tipo | Para qué |
|---|---|---|
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Secreto | Desplegar |
| `ENTSOE_TOKEN` | Secreto | Precios y mix europeos |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CANAL` | Secreto | Canal @powerpricenow y bot |
| `GLOBAL_ACTIVO` | Variable | `true` para desplegar y publicar |

Y en *Settings → Actions → General → Workflow permissions*: **Read and write permissions** (para guardar los precios).

X y Bluesky están preparados y sin configurar: secretos `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_SECRET`, `BLUESKY_USUARIO` y `BLUESKY_CLAVE`.

## Gasolineras de España: relevo desde casa

Desde diciembre de 2026 el Ministerio (`energia.serviciosmin.gob.es`) solo responde a conexiones desde España: ni GitHub Actions ni Cloudflare llegan. Una tarea programada de Windows en un ordenador en España ejecuta `node scripts/ministerio-casa.mjs` cada 3 horas, de 7 a 23 h. El script descarga la lista y la deja en la rama `ministerio` del repositorio: un único commit que se sustituye cada vez, sin tocar la carpeta de trabajo. `scripts/carburantes.mjs` intenta primero la descarga directa y, si falla, usa la de la rama si es más reciente que la que ya hay.

Si el ordenador está apagado, la web sigue con la última lista y se pone al día en cuanto se enciende: la tarea arranca en cuanto puede. La tarea usa la ruta de Node de `fnm`; si cambias de versión de Node, vuelve a crearla.

## Canal y bot de Telegram

`scripts/redes.mjs` publica en @powerpricenow con textos de plantilla y datos reales, sin IA. Lo publicado se apunta en `data/redes.json`: nada se repite y lo que falla se reintenta. Para ver qué saldría sin publicar: `node scripts/redes.mjs --simular`.

- **Contenido del día:** lunes Europa, miércoles lo que cuesta un depósito, domingo la semana, el resto una guía.
- **Gasolina y diésel de hoy:** medias de España y provincias más baratas y más caras (sin Canarias, Ceuta ni Melilla, que tienen otros impuestos).
- **Provincia del día** con sus gasolineras más baratas, y los sábados una invitación al canal de la luz.

El bot (`apps/worker-global/src/bot.js`) contesta por privado con las gasolineras más baratas cerca de una ubicación, municipio, provincia o código postal. Lee `/data/bot-es/`, que se genera en el build. Para ponerlo en marcha: secreto `TELEGRAM_BOT_TOKEN` y *Actions → Bot de Telegram → Run workflow*.

## Relación con comparadortarifaluz.es

- Las páginas de hoy y mañana de las dos webs se enlazan entre sí como versiones de cada país (`hreflang`). La lista acordada está en `scripts/test/hreflang-acordado.json`, repetida en los dos repositorios: si cambia una de esas direcciones, hay que cambiarla en los dos.
- El menú, los textos y Telegram enlazan de una web a la otra. No comparten datos ni código.
