/** Runs what "pnpm build" has made, on port 3014 if nothing else is asked for. */
process.env.PORT ??= "3014";
await import("../.output/server/index.mjs");
