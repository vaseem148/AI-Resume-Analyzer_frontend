import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSession } from "../app/stores/session";

const user = { id: "1", name: "Ana Testwell", role: "candidate", kind: "regular", expiresAt: null };
const answer = (status: number, body?: unknown) =>
  new Response(body ? JSON.stringify(body) : null, { status });
const signedIn = (token: string) => answer(200, { accessToken: token, expiresIn: 600, user });

describe("session", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
    vi.stubGlobal("navigateTo", vi.fn());
    vi.stubGlobal("useLocalePath", () => (path: string) => path);
  });

  it("asks once for a new token when many requests need one", async () => {
    const fetched = vi.fn(async () => signedIn("two"));
    vi.stubGlobal("fetch", fetched);
    const session = useSession();
    const all = await Promise.all([session.refresh(), session.refresh(), session.refresh()]);
    expect(all).toEqual([true, true, true]);
    expect(fetched).toHaveBeenCalledTimes(1);
    expect(session.token).toBe("two");
  });

  it("does not ask for somebody who never signed in", async () => {
    const fetched = vi.fn();
    vi.stubGlobal("fetch", fetched);
    await useSession().restore();
    expect(fetched).not.toHaveBeenCalled();
  });

  it("comes back after a reload", async () => {
    vi.stubGlobal("fetch", async () => signedIn("one"));
    await useSession().enter("login", { email: "ana@example.com", password: "a password" });
    setActivePinia(createPinia());
    const again = useSession();
    expect(again.user).toBeNull();
    await again.restore();
    expect(again.user?.name).toBe("Ana Testwell");
  });

  it("keeps the token out of the storage", async () => {
    vi.stubGlobal("fetch", async () => signedIn("secret-token"));
    await useSession().enter("guest");
    expect(JSON.stringify({ ...localStorage })).not.toContain("secret-token");
  });

  it("forgets everything when the server says that the session is over", async () => {
    vi.stubGlobal("fetch", async () => signedIn("one"));
    const session = useSession();
    await session.enter("guest");
    vi.stubGlobal("fetch", async () => answer(401));
    expect(await session.refresh()).toBe(false);
    expect(session.user).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  it("stays signed in when only the network is gone", async () => {
    vi.stubGlobal("fetch", async () => signedIn("one"));
    const session = useSession();
    await session.enter("guest");
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("offline")));
    expect(await session.refresh()).toBe(false);
    expect(session.user).not.toBeNull();
  });

  it("passes on what was wrong with the sign-in", async () => {
    vi.stubGlobal("fetch", async () => answer(401, { code: "auth.wrong" }));
    await expect(useSession().enter("login", {})).rejects.toMatchObject({ code: "auth.wrong" });
  });
});
