import createClient from "openapi-fetch";
import type { paths } from "~/api/schema";
import type { CvSummary } from "~/api/types";

let client: ReturnType<typeof createClient<paths>> | null = null;

/** The API with the types of its own description. Gets a new token once when the old one has run out. */
export function useApi() {
  const session = useSession();
  client ??= createClient<paths>({
    baseUrl: "",
    fetch: async (request) => {
      const send = (again: Request) => {
        if (session.token) again.headers.set("Authorization", `Bearer ${session.token}`);
        return fetch(again);
      };
      const copy = request.clone();
      const answer = await send(request);
      if (answer.status !== 401) return answer;
      if (await session.refresh()) return send(copy);
      if (!session.user) void navigateTo(useNuxtApp().$localePath("/signin"));
      return answer;
    },
  });
  return client;
}

interface Result<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** The data, or a Problem that is thrown. */
export async function need<T>(call: Promise<Result<T>>): Promise<T> {
  let result: Result<T>;
  try {
    result = await call;
  } catch {
    throw new Problem("offline", 0);
  }
  if (!result.response.ok) throw problemFrom(result.response.status, result.error as never);
  return result.data as T;
}

/** A file that needs the token, which an address in the page could not carry. */
export async function fetchFile(path: string): Promise<ArrayBuffer> {
  const session = useSession();
  const get = () => fetch(path, { headers: { Authorization: `Bearer ${session.token}` } });
  let answer = await get();
  if (answer.status === 401 && (await session.refresh())) answer = await get();
  if (!answer.ok) throw await problemOf(answer);
  return answer.arrayBuffer();
}

/** One file as a form, which the browser writes itself. */
export function sendFile(path: "/api/cvs" | `/api/hirings/${string}/cvs`, file: File): Promise<CvSummary> {
  const form = new FormData();
  form.append("file", file);
  return need(
    useApi().POST(path as "/api/cvs", { body: { file: "" }, bodySerializer: () => form }) as Promise<{
      data?: CvSummary;
      error?: unknown;
      response: Response;
    }>,
  );
}
