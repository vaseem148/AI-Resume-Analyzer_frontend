/** Something that is fetched when the page opens, with the words to say when it cannot be. */
export function useLoad<T>(get: () => Promise<T>) {
  const data = shallowRef<T | null>(null);
  const trouble = ref("");
  const { error } = useWords();
  let turn = 0;

  async function load(): Promise<void> {
    const mine = ++turn;
    try {
      const answer = await get();
      if (mine !== turn) return;
      data.value = answer;
      trouble.value = "";
    } catch (problem) {
      if (mine === turn) trouble.value = error(problem);
    }
  }
  onMounted(load);
  return { data, trouble, load };
}

/** Asks again while something is still being read, and rests while the page is not looked at. */
export function useWhile(busy: () => boolean, load: () => Promise<void>, every = 1200) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const plan = () => {
    clearTimeout(timer);
    if (!busy()) return;
    timer = setTimeout(async () => {
      if (!document.hidden) await load();
      plan();
    }, every);
  };
  watch(busy, plan, { immediate: true });
  onBeforeUnmount(() => clearTimeout(timer));
}
