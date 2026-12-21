<script setup lang="ts">
import type { Strength } from "~/api/types";

/** The thread between a line of the bill and the words that prove it. Both can scroll, so it follows them. */
const {
  from,
  to,
  tone,
  turn,
  near = false,
} = defineProps<{
  from: string | null;
  to: string | null;
  tone: Strength;
  /** Changes when something else is connected; then the thread is drawn anew. */
  turn: string;
  /** Both lie on the same page and may overlap; the thread then takes the shorter way. */
  near?: boolean;
}>();

const path = ref("");
const end = ref({ x: 0, y: 0 });
const start = ref({ x: 0, y: 0 });
let frame = 0;
let until = 0;

/** The part of the page in which an element can be seen. */
function windowOf(element: Element): DOMRect {
  const box = element.closest("[data-window]")?.getBoundingClientRect();
  return box ?? new DOMRect(0, 0, innerWidth, innerHeight);
}

function measure() {
  const a = from ? window.document.getElementById(from) : null;
  const b = to ? window.document.getElementById(to) : null;
  path.value = "";
  if (!a || !b) return;
  const [ra, rb, wa, wb] = [a.getBoundingClientRect(), b.getBoundingClientRect(), windowOf(a), windowOf(b)];
  const beside = wb.right <= wa.left + 60 || wa.right <= wb.left + 60;
  let points: [number, number, number, number];
  if (near) {
    const rtl = window.document.dir === "rtl" || window.document.documentElement.dir === "rtl";
    points = [rtl ? ra.right + 5 : ra.left - 5, ra.top + ra.height / 2, rb.left + rb.width / 2, rb.bottom];
  } else if (beside) {
    const left = rb.left < ra.left;
    points = [
      left ? ra.left - 5 : ra.right + 5,
      ra.top + Math.min(26, ra.height / 2),
      left ? rb.right + 5 : rb.left - 5,
      rb.top + rb.height / 2,
    ];
  } else {
    points = [ra.left + ra.width / 2, ra.top + 4, rb.left + rb.width / 2, rb.bottom];
  }
  const [x1, y1, x2, y2] = points;
  // Out of sight on either side: no thread into nowhere.
  if (y1 < wa.top || y1 > wa.bottom || y2 < wb.top - 4 || y2 > wb.bottom + 4) return;
  if (x2 < wb.left - 9 || x2 > wb.right + 9) return;
  if (near) {
    const out = Math.max(40, Math.abs(y1 - y2) * 0.3) * (x2 < x1 ? -1 : 1);
    path.value = `M${x1} ${y1}C${x1 + out} ${y1} ${x2} ${y2 + (y1 - y2) * 0.4} ${x2} ${y2}`;
  } else if (beside) {
    const bend = (x2 - x1) * 0.45;
    path.value = `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`;
  } else {
    const bend = (y2 - y1) * 0.45;
    path.value = `M${x1} ${y1}C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}`;
  }
  start.value = { x: x1, y: y1 };
  end.value = { x: x2, y: y2 };
}

/** For a moment every frame, because the paper glides to its place after a choice. */
function follow() {
  measure();
  frame = performance.now() < until ? requestAnimationFrame(follow) : 0;
}
function wake(time = 900) {
  until = performance.now() + time;
  if (!frame) frame = requestAnimationFrame(follow);
}
const nudge = () => wake(80);

watch(
  () => [from, to, turn],
  () => nextTick(() => wake()),
);
onMounted(() => {
  window.addEventListener("scroll", nudge, { capture: true, passive: true });
  window.addEventListener("resize", nudge);
  wake(1500);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.removeEventListener("scroll", nudge, { capture: true });
  window.removeEventListener("resize", nudge);
});
</script>

<template>
  <svg class="pointer-events-none fixed inset-0 z-30 size-full print:hidden" aria-hidden="true" data-thread>
    <g v-if="path" :key="turn">
      <path
        :d="path"
        fill="none"
        stroke="white"
        stroke-opacity="0.75"
        stroke-width="4.500"
        stroke-linecap="round"
        pathLength="1"
        class="thread"
      />
      <path
        :d="path"
        fill="none"
        :stroke="tone === 'missing' ? 'var(--color-missing-ink)' : 'var(--color-ink)'"
        stroke-width="1.600"
        stroke-linecap="round"
        pathLength="1"
        class="thread"
      />
      <circle
        v-for="(dot, i) in [start, end]"
        :key="i"
        :cx="dot.x"
        :cy="dot.y"
        r="3.500"
        fill="var(--color-ink)"
        stroke="white"
        stroke-width="1.500"
      />
    </g>
  </svg>
</template>

<style scoped>
.thread {
  stroke-dasharray: 1;
  animation: thread 0.45s 0.15s ease-out backwards;
}
</style>
