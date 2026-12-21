import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "../app/assets/css/main.css"), "utf8");
const colour = (name: string) => css.match(new RegExp(`--color-${name}: #([0-9a-f]{6})`))![1]!;
function light(name: string): number {
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(colour(name).slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const contrast = (a: string, b: string) => {
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
};

describe("colours", () => {
  it.each([
    ["ink", "paper"],
    ["ink", "proven"],
    ["ink", "partly"],
    ["ink", "missing"],
    ["ink", "desk"],
    ["ink-soft", "paper"],
    ["ink-soft", "desk"],
    ["ink-soft", "desk-deep"],
    ["pen", "paper"],
    ["pen", "desk"],
    ["missing-ink", "paper"],
    ["missing-ink", "desk"],
  ])("%s can be read on %s", (text, ground) => {
    expect(contrast(text, ground)).toBeGreaterThanOrEqual(4.5);
  });
});
