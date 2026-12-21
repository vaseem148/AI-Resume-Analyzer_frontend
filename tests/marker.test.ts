import { describe, expect, it } from "vitest";
import type { Line, ReadDocument } from "../app/api/types";
import { boxOf, emptyStroke, strokePath, strokesFor } from "../app/utils/marker";

function line(id: number, x: number, y: number, words: string[], rtl = false): Line {
  let at = x;
  const boxes = words.map((text) => {
    const box = { x: at, y, w: text.length * 5, h: 10 };
    at += box.w + 4;
    return { text, box, wide: false };
  });
  return {
    id,
    page: 0,
    block: 0,
    para: id,
    words: boxes,
    box: { x, y, w: at - 4 - x, h: 10 },
    size: 10,
    bold: false,
    rtl,
    bullet: false,
    source: "body",
    hidden: null,
  };
}
const page = (...lines: Line[]): ReadDocument => ({
  kind: "pdf",
  pages: [{ width: 595, height: 842 }],
  lines,
  plain: [],
  pictures: [],
  findings: [],
});

describe("marker", () => {
  it("covers exactly the words of a mark", () => {
    const l = line(0, 50, 100, ["Built", "Vue", "pages"]);
    expect(boxOf(l, { line: 0, from: 1, to: 1 })).toEqual({ x: 79, y: 100, w: 15, h: 10 });
    expect(boxOf(l, { line: 0, from: 0, to: 2 })).toEqual(l.box);
  });

  it("leaves out marks of lines that do not exist", () => {
    expect(strokesFor(page(line(0, 50, 100, ["Vue"])), [{ line: 4, from: 0, to: 0 }])).toEqual([]);
  });

  it("draws the same stroke each time and stays near the words", () => {
    const box = { x: 50, y: 100, w: 200, h: 10 };
    expect(strokePath(box)).toBe(strokePath(box));
    const numbers = [...strokePath(box).matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [
      Number(m[1]),
      Number(m[2]),
    ]);
    for (const [x, y] of numbers) {
      expect(x).toBeGreaterThanOrEqual(47);
      expect(x).toBeLessThanOrEqual(253);
      expect(y).toBeGreaterThan(98);
      expect(y).toBeLessThan(112);
    }
  });

  it("puts an empty stroke beside a line when there is room", () => {
    const place = emptyStroke(page(line(0, 50, 100, ["Docker"])), 0)!;
    expect(place.box.x).toBeGreaterThan(80);
    expect(place.box.y).toBe(100);
  });

  it("puts it on the left in Arabic", () => {
    const place = emptyStroke(page(line(0, 400, 100, ["دوكر"], true)), 0)!;
    expect(place.box.x + place.box.w).toBeLessThan(400);
  });

  it("never covers other text", () => {
    const long = "x".repeat(98);
    const flat = emptyStroke(page(line(0, 50, 100, [long]), line(1, 50, 112, [long])), 0)!;
    expect(flat.box.y + flat.box.h).toBeLessThanOrEqual(113);
    const below = emptyStroke(page(line(0, 50, 100, [long]), line(1, 50, 140, [long])), 0)!;
    expect(below.box.y).toBeGreaterThan(110);
    expect(below.box.y + below.box.h).toBeLessThan(140);
  });
});
