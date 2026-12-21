/** Pages about CVs need somebody they belong to, and hiring needs an employer. */
export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server) return;
  const session = useSession();
  const localePath = useNuxtApp().$localePath;
  if (!session.user) return navigateTo({ path: localePath("/signin"), query: { next: to.fullPath } });
  const hiring = /^(\/ar)?\/hiring/.test(to.path);
  if (hiring && session.user.role !== "recruiter") return navigateTo(localePath("/cvs"));
});
