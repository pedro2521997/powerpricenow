// Registra en Telegram el webhook, los comandos y la descripción del bot. Lo usa .github/workflows/bots.yml.
//   node scripts/bots-webhook.mjs <token>
import { createHash } from "node:crypto";

const [token] = process.argv.slice(2);
const b = {
  url: "https://powerpricenow.com/api/telegram/gasolineras",
  comandos: [
    ["start", "Gasolineras más baratas cerca de ti"],
    ["hoy", "Precio medio de la gasolina y el diésel hoy"],
    ["menu", "Menú"],
  ],
  corta: "Mándame tu ubicación y te digo las gasolineras más baratas a tu alrededor. Precios oficiales de hoy.",
  larga: "Gasolineras más baratas cerca de ti, en tu municipio, provincia o código postal, con el precio de hoy del Ministerio y cómo llegar. Cada día publico también los precios de los carburantes en el canal @powerpricenow.",
};
if (b.corta.length > 120 || b.larga.length > 512) throw new Error(`Descripción demasiado larga: ${b.corta}`);
if (!token) throw new Error("Uso: node scripts/bots-webhook.mjs <token>");

const secreto = createHash("sha256").update(`webhook:${token}`).digest("hex").slice(0, 48);
async function api(metodo, cuerpo) {
  const r = await fetch(`https://api.telegram.org/bot${token}/${metodo}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const j = await r.json();
  if (!j.ok) throw new Error(`${metodo}: ${j.description}`);
  console.log(`${metodo}: ok`);
}
await api("setWebhook", { url: b.url, secret_token: secreto, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
await api("setMyCommands", { commands: b.comandos.map(([command, description]) => ({ command, description })), language_code: "" });
// Las descripciones no son imprescindibles: si Telegram las rechaza, se avisa y el bot sigue funcionando.
for (const [metodo, cuerpo] of [["setMyShortDescription", { short_description: b.corta }], ["setMyDescription", { description: b.larga }]])
  await api(metodo, cuerpo).catch((e) => console.log(`::warning::${e.message}`));
