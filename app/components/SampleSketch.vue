<script setup lang="ts">
/** A page in miniature. The marker shows the place that gives other readers trouble. */
const { trait, arabic = false } = defineProps<{ trait: string; arabic?: boolean }>();

const lines = (x: number, y: number, widths: number[], step = 6) =>
  widths.map((w, i) => ({ x: arabic ? 100 - x - w : x, y: y + i * step, w }));
const plan = computed(() => {
  switch (trait) {
    case "columns":
      return {
        text: [
          ...lines(8, 30, [38, 34, 40, 30, 37, 39, 28, 36, 40, 31]),
          ...lines(56, 30, [34, 28, 36, 30, 22, 35, 31, 26, 33, 20]),
        ],
        mark: { x: 6, y: 52, w: 87, h: 8 },
        side: null,
      };
    case "header":
      return {
        text: lines(8, 34, [80, 74, 60, 82, 78, 50, 76, 80, 44, 70]),
        mark: { x: 6, y: 4, w: 88, h: 10 },
        side: null,
      };
    case "arabic":
      return {
        text: lines(38, 26, [54, 50, 42, 56, 48, 30, 52, 55, 40, 50, 44]),
        mark: { x: 69, y: 47, w: 27, h: 14 },
        side: { x: 66, dark: false },
      };
    case "picture":
      return {
        text: lines(8, 34, [80, 74, 60, 82, 78, 50, 76, 80, 44, 70]),
        mark: { x: 34, y: 17, w: 32, h: 8 },
        side: null,
      };
    case "hidden":
      return {
        text: lines(38, 14, [54, 50, 42, 56, 48, 30, 52, 55, 40, 50]),
        mark: { x: 36, y: 122, w: 58, h: 9 },
        side: { x: 0, dark: true },
      };
    case "word":
      return { text: lines(8, 30, [80, 74, 60, 82, 78, 50, 76, 80, 44, 70, 66]), mark: null, side: null };
    case "dates":
      return {
        text: lines(30, 30, [62, 56, 48, 60, 58, 38, 60, 62, 44, 54]),
        mark: { x: 7, y: 58, w: 18, h: 9 },
        side: null,
      };
    default:
      return { text: lines(8, 30, [80, 74, 60, 82, 78, 50, 76, 80, 44, 70, 66, 72]), mark: null, side: null };
  }
});
</script>

<template>
  <svg viewBox="0 0 100 141" class="sheet h-auto w-full" aria-hidden="true">
    <rect
      v-if="plan.side"
      :x="plan.side.x"
      y="0"
      width="34"
      height="141"
      :fill="plan.side.dark ? 'var(--color-ink)' : 'var(--color-rule)'"
    />
    <template v-if="plan.side">
      <rect
        v-for="i in 7"
        :key="i"
        :x="plan.side.x + 6 + (arabic ? (i % 3) * 3 : 0)"
        :y="42 + i * 7"
        :width="22 - (i % 3) * 3"
        height="2.2"
        :fill="plan.side.dark ? 'var(--color-desk-edge)' : 'var(--color-ink-soft)'"
      />
    </template>
    <rect
      :x="arabic ? 48 : plan.side?.dark ? 38 : 8"
      y="8"
      :width="arabic ? 44 : 44"
      height="6"
      fill="var(--color-ink)"
    />
    <rect
      v-for="(line, i) in plan.text"
      :key="i"
      :x="line.x"
      :y="line.y + 6"
      :width="line.w"
      height="2.2"
      :fill="i % 5 === 0 ? 'var(--color-ink)' : 'var(--color-desk-edge)'"
    />
    <rect v-if="trait === 'picture'" x="36" y="19" width="28" height="4" fill="var(--color-ink-soft)" />
    <path
      v-if="plan.mark"
      :d="strokePath(plan.mark)"
      fill="var(--color-missing)"
      class="mix-blend-multiply"
    />
  </svg>
</template>
