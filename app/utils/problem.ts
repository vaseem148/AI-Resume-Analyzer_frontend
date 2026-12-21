import type { NewFact } from "~/api/types";

/** An answer of the API that is not what was asked for. The code is translated on the page. */
export class Problem extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
    readonly facts: NewFact[] = [],
  ) {
    super(code);
  }
}

interface ProblemBody {
  code?: string;
  errors?: Record<string, string[]>;
  facts?: NewFact[];
}

export function problemFrom(status: number, body: ProblemBody | undefined): Problem {
  const fields = Object.fromEntries(
    Object.entries(body?.errors ?? {}).map(([name, codes]) => [
      name.charAt(0).toLowerCase() + name.slice(1),
      codes[0] ?? "required",
    ]),
  );
  // "file.type" says more than "request.invalid".
  const first = Object.values(fields)[0];
  const known = body?.code ?? (status >= 500 ? "server.error" : "request.invalid");
  return new Problem(first && first.includes(".") ? first : known, status, fields, body?.facts ?? []);
}

export async function problemOf(answer: Response): Promise<Problem> {
  const body = (await answer.json().catch(() => undefined)) as ProblemBody | undefined;
  return problemFrom(answer.status, body);
}
