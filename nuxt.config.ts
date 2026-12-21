import tailwindcss from "@tailwindcss/vite";

const inBrowser = { ssr: false };

export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  modules: ["@pinia/nuxt", "@nuxtjs/i18n", "@nuxt/eslint"],
  devtools: { enabled: false },
  telemetry: false,
  css: ["~/assets/css/main.css"],
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: { include: ["openapi-fetch", "pdfjs-dist"] },
  },
  runtimeConfig: {
    // NUXT_API_URL
    apiUrl: "http://localhost:4014",
  },
  i18n: {
    strategy: "prefix_except_default",
    defaultLocale: "en",
    vueI18n: "i18n.config.ts",
    detectBrowserLanguage: false,
    locales: [
      { code: "en", language: "en", dir: "ltr", name: "English", file: "en.json" },
      { code: "ar", language: "ar", dir: "rtl", name: "العربية", file: "ar.json" },
    ],
  },
  // Everything behind the sign-in is private and depends on a token that only the browser has.
  routeRules: {
    "/cvs/**": inBrowser,
    "/compare/**": inBrowser,
    "/matches/**": inBrowser,
    "/hiring/**": inBrowser,
    "/ar/cvs/**": inBrowser,
    "/ar/compare/**": inBrowser,
    "/ar/matches/**": inBrowser,
    "/ar/hiring/**": inBrowser,
  },
  nitro: {
    // Letters and tables for files that do not bring their own.
    publicAssets: ["standard_fonts", "cmaps", "wasm"].map((name) => ({
      dir: `../node_modules/pdfjs-dist/${name}`,
      baseURL: `/pdf/${name}`,
      maxAge: 60 * 60 * 24 * 30,
    })),
  },
  app: {
    head: {
      meta: [
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "theme-color", content: "#dce4ed" },
      ],
      link: [{ rel: "icon", type: "image/svg+xml", href: "/icon.svg" }],
    },
  },
  typescript: { strict: true, typeCheck: false },
  eslint: { config: { stylistic: false } },
});
