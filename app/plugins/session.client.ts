/** Before the first page is shown, so that a reload does not flash the sign-in page. */
export default defineNuxtPlugin(async () => {
  await useSession().restore();
});
