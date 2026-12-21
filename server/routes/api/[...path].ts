/**
 * The browser only ever talks to this address. So the cookie with the refresh token belongs to the page itself, and no
 * other site can send it.
 */
export default defineEventHandler((event) => {
  const { apiUrl } = useRuntimeConfig(event);
  return proxyRequest(event, apiUrl.replace(/\/$/, "") + event.path);
});
