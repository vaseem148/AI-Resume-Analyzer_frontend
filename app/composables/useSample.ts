import type { SampleView } from "~/api/types";

/** Puts a sample on the desk, compares it with its job and opens the result. Works without an account. */
export function useSample() {
  const opening = ref<string | null>(null);
  const session = useSession();
  const localePath = useLocalePath();
  const { show } = useNotice();
  const { error } = useWords();
  const api = useApi();

  async function open(sample: Pick<SampleView, "id" | "adText">) {
    if (opening.value) return;
    opening.value = sample.id;
    try {
      if (!session.user) await session.enter("guest");
      const cv = await need(api.POST("/api/cvs/sample", { body: { sample: sample.id } }));
      const known = await need(api.GET("/api/cvs/{id}", { params: { path: { id: cv.id } } }));
      let match = known.matches[0]?.id;
      if (!match) {
        const ad = await need(api.POST("/api/ads", { body: { text: sample.adText } }));
        match = (await need(api.POST("/api/matches", { body: { cvId: cv.id, adId: ad.id } }))).id;
      }
      await navigateTo(localePath(`/matches/${match}`));
    } catch (problem) {
      show(error(problem), true);
    } finally {
      opening.value = null;
    }
  }
  return { open, opening };
}
