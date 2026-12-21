import { randomBytes } from "node:crypto";

/** Scripts run only with a number that is new for every page, so text from a CV can never become one. */
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook("render:html", (html, { event }) => {
    if (import.meta.dev) return;
    const nonce = randomBytes(16).toString("base64");
    const sign = (part: string) => part.replaceAll("<script", `<script nonce="${nonce}"`);
    html.head = html.head.map(sign);
    html.bodyPrepend = html.bodyPrepend.map(sign);
    html.bodyAppend = html.bodyAppend.map(sign);
    setResponseHeader(
      event,
      "Content-Security-Policy",
      [
        "default-src 'self'",
        `script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval'`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data: blob:",
        "worker-src 'self' blob:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join("; "),
    );
  });
  nitro.hooks.hook("request", (event) => {
    if (event.path.startsWith("/api/")) return;
    setResponseHeaders(event, {
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Cross-Origin-Opener-Policy": "same-origin",
    });
    if (process.env.NODE_ENV === "production" && getRequestProtocol(event) === "https") {
      setResponseHeader(event, "Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
  });
});
