import type { Box, Line, Mark, ReadDocument } from "~/api/types";

/** Words of a line as one box, in points from the top left corner of the page. */
export function boxOf(line: Line, mark: Mark): Box {
  const words = line.words.slice(mark.from, mark.to + 1);
  if (words.length === 0) return line.box;
  const x = Math.min(...words.map((w) => w.box.x));
  const y = Math.min(...words.map((w) => w.box.y));
  const right = Math.max(...words.map((w) => w.box.x + w.box.w));
  const bottom = Math.max(...words.map((w) => w.box.y + w.box.h));
  return { x, y, w: right - x, h: bottom - y };
}

/** Always the same number for the same place, so a stroke does not change its shape when the page is drawn again. */
function wobble(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

/** The outline of a marker stroke: a little longer than the words, slanted ends, edges that are not quite straight. */
export function strokePath(box: Box): string {
  const over = Math.min(3, box.h * 0.28);
  const [left, right] = [box.x - over, box.x + box.w + over];
  const [top, bottom] = [box.y + box.h * 0.04, box.y + box.h * 0.98];
  const seed = Math.round(box.x + box.y * 7);
  const slant = box.h * 0.16;
  const steps = Math.max(1, Math.round((right - left) / 45));
  const at = (i: number) => left + ((right - left) * i) / steps;
  const n = (value: number) => value.toFixed(2);
  const points = [`M${n(left + slant)} ${n(top + wobble(seed))}`];
  for (let i = 1; i <= steps; i++) points.push(`L${n(at(i))} ${n(top + wobble(seed + i) * box.h * 0.09)}`);
  points.push(`L${n(right - slant)} ${n(bottom + wobble(seed + 31))}`);
  for (let i = steps - 1; i >= 0; i--)
    points.push(`L${n(at(i))} ${n(bottom + wobble(seed + 60 + i) * box.h * 0.09)}`);
  return points.join("") + "Z";
}

export interface Stroke {
  page: number;
  box: Box;
  rtl: boolean;
}

export function strokesFor(document: ReadDocument, marks: Mark[]): Stroke[] {
  return marks.flatMap((mark) => {
    const line = document.lines[mark.line];
    return line ? [{ page: line.page, box: boxOf(line, mark), rtl: line.rtl }] : [];
  });
}

/**
 * Where something that is missing could stand: beside the line behind which it belongs, or below it. Where both places
 * are taken, a flat stroke between the lines shows where it would go in.
 */
export function emptyStroke(document: ReadDocument, behind: number): Stroke | null {
  const line = document.lines[behind];
  if (!line) return null;
  const { x, y, w, h } = line.box;
  const page = document.pages[line.page] ?? { width: 595, height: 842 };
  const others = document.lines
    .filter((l) => l.page === line.page && l.id !== line.id && !l.hidden)
    .map((l) => l.box);
  const free = (box: Box) =>
    box.x > 24 &&
    box.x + box.w < page.width - 24 &&
    box.y + box.h < page.height - 14 &&
    others.every(
      (o) => o.x >= box.x + box.w || o.x + o.w <= box.x || o.y + 1 >= box.y + box.h || o.y + o.h - 1 <= box.y,
    );
  const width = 110;
  const places: Box[] = [
    { x: line.rtl ? x - 8 - width : x + w + 8, y, w: width, h },
    { x: line.rtl ? x + w - width : x, y: y + h + 1.5, w: width, h },
  ];
  const flat: Box = { x: line.rtl ? x + w - width : x, y: y + h - 1, w: width, h: 3.5 };
  return { page: line.page, box: places.find(free) ?? flat, rtl: line.rtl };
}
