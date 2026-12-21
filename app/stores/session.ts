import type { Person, SignedIn } from "~/api/types";

/** Says only that somebody was signed in here, so that new visitors do not cause a request that must fail. */
const HINT = "sira-was-here";

export const useSession = defineStore("session", () => {
  const user = ref<Person | null>(null);
  const token = ref<string | null>(null);
  const restored = ref(false);
  let running: Promise<boolean> | null = null;
  let tabs: BroadcastChannel | null = null;

  function set(answer: SignedIn) {
    user.value = answer.user;
    token.value = answer.accessToken;
    localStorage.setItem(HINT, "1");
  }

  function clear() {
    user.value = null;
    token.value = null;
    localStorage.removeItem(HINT);
  }

  async function post(path: string, body?: unknown): Promise<Response> {
    return fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token.value ? { Authorization: `Bearer ${token.value}` } : {}),
      },
      body: body === undefined ? null : JSON.stringify(body),
    });
  }

  async function enter(path: "login" | "register" | "guest", body?: unknown): Promise<void> {
    const answer = await post(path, body);
    if (!answer.ok) throw await problemOf(answer);
    set((await answer.json()) as SignedIn);
  }

  /** Several requests can find out at once that the token is old. They wait for the same new one. */
  function refresh(): Promise<boolean> {
    running ??= (async () => {
      try {
        const answer = await post("refresh");
        if (answer.ok) set((await answer.json()) as SignedIn);
        else if (answer.status === 401) clear();
        return answer.ok;
      } catch {
        return false;
      } finally {
        running = null;
      }
    })();
    return running;
  }

  /** After a reload the token is gone from memory, and the cookie brings a new one. */
  async function restore(): Promise<void> {
    if (restored.value) return;
    if (!user.value && localStorage.getItem(HINT)) await refresh();
    restored.value = true;
    if (!tabs && "BroadcastChannel" in window) {
      tabs = new BroadcastChannel("sira");
      tabs.onmessage = () => {
        clear();
        void navigateTo(useLocalePath()("/"));
      };
    }
  }

  async function leave(): Promise<void> {
    try {
      await post("logout");
    } finally {
      clear();
      tabs?.postMessage("left");
    }
  }

  return { user, token, restored, enter, refresh, restore, leave, clear };
});
