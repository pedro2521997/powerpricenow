// @ts-check
// powerpricenow.com: precio de la luz por países y gasolineras. La sirve el Worker de apps/worker-global.
// El dominio se cambia en src/config.ts.
import { defineConfig } from "astro/config";
import { SITIO } from "./src/config.ts";

export default defineConfig({
  site: SITIO.url,
  trailingSlash: "ignore",
  build: { format: "directory" },
  vite: { server: { fs: { allow: ["../.."] } } },
});
