// Configuración de la web global (powerpricenow.com, comprado en Cloudflare Registrar).
export const SITIO = {
  nombre: "PowerPriceNow",
  dominio: "powerpricenow.com",
  url: "https://powerpricenow.com",
  /** La web española, a la que se enlaza para España (hreflang es-ES). */
  espana: "https://comparadortarifaluz.es/precio-luz-hoy/",
  espanaManana: "https://comparadortarifaluz.es/precio-luz-manana/",
  titular: "Pedro López de la Reina García Cervigón",
  nif: "71359449V",
  domicilio: "C/ Cirugeda, 67, 13240 La Solana (Ciudad Real), Spain",
  correo: "pedro.delareina@gmail.com",
};

/** Canales de Telegram. Con null no se enlazan. TELEGRAM_URL: el de gasolina, que alimenta scripts/redes.mjs;
 *  TELEGRAM_LUZ_URL: el de la luz, de la web hermana comparadortarifaluz.es (otro repositorio). */
export const TELEGRAM_URL: string | null = "https://t.me/powerpricenow";
export const TELEGRAM_LUZ_URL: string | null = "https://t.me/comparadortarifaluz";
/** Bot de Telegram (apps/worker-global/src/bot.js). Con null, sin botón «Abrir el bot». */
export const BOT_GASOLINA_URL: string | null = null;
