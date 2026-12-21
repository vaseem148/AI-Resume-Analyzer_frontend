import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import ar from "../i18n/locales/ar.json";
import en from "../i18n/locales/en.json";

type Tree = { [key: string]: string | Tree };
const flat = (tree: Tree, before = ""): Record<string, string> =>
  Object.fromEntries(
    Object.entries(tree).flatMap(([key, value]) =>
      typeof value === "string" ? [[before + key, value]] : Object.entries(flat(value, `${before}${key}.`)),
    ),
  );
const [english, arabic] = [flat(en), flat(ar)];
const files = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(join(folder, f.name)) : /\.(vue|ts)$/.test(f.name) ? [join(folder, f.name)] : [],
  );
const code = files(join(__dirname, "../app"))
  .filter((f) => !f.endsWith("schema.d.ts"))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
const names = (text: string) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

describe("messages", () => {
  it("has the same keys in both languages", () => {
    expect(Object.keys(arabic).sort()).toEqual(Object.keys(english).sort());
  });

  it("uses the same values in both languages", () => {
    for (const key of Object.keys(english)) {
      const allowed = names(english[key]!);
      expect(
        names(arabic[key]!).filter((n) => !allowed.includes(n)),
        key,
      ).toEqual([]);
    }
  });

  it("gives Arabic all five forms where a number decides", () => {
    for (const key of Object.keys(english)) {
      if (english[key]!.includes(" | ")) expect(arabic[key]!.split(" | "), key).toHaveLength(5);
    }
  });

  it("knows every key that the pages use", () => {
    const used = [...code.matchAll(/\bt\(\s*"([\w.]+)"/g), ...code.matchAll(/keypath="([\w.]+)"/g)].map(
      (m) => m[1]!,
    );
    expect(used.length).toBeGreaterThan(60);
    expect(used.filter((key) => !(key in english))).toEqual([]);
  });

  it("has no message that nothing uses", () => {
    const fixed = new Set([...code.matchAll(/["'`]([\w]+(?:\.\w+)+)["'`]/g)].map((m) => m[1]!));
    // "level.${x}" and the like: everything below that beginning is in use.
    const beginnings = [...code.matchAll(/`([\w.]*)\$\{/g)].map((m) => m[1]!).filter((b) => b.includes("."));
    const idle = Object.keys(english).filter(
      (key) => !fixed.has(key) && !beginnings.some((b) => key.startsWith(b)) && !["brand"].includes(key),
    );
    expect(idle).toEqual([]);
  });
});
