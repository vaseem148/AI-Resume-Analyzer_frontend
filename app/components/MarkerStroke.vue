<script setup lang="ts">
import type { Strength } from "~/api/types";

/** One stroke of a marker over words of a page. What is missing gets an empty one, where it could stand. */
const {
  stroke,
  tone,
  empty = false,
  faint = false,
  delay = 0,
} = defineProps<{ stroke: Stroke; tone: Strength; empty?: boolean; faint?: boolean; delay?: number }>();
</script>

<template>
  <path
    :d="strokePath(stroke.box)"
    :fill="empty ? 'none' : `var(--color-${tone})`"
    :stroke="empty ? 'var(--color-missing-ink)' : 'none'"
    :stroke-width="empty ? 1.2 : 0"
    :stroke-dasharray="empty ? '4 3' : undefined"
    class="transition-opacity duration-300"
    :class="[faint ? 'opacity-45' : 'opacity-100', stroke.rtl ? 'stroke-rtl' : 'stroke-ltr']"
    :style="{ animationDelay: `${delay}ms` }"
  />
</template>

<style scoped>
path {
  transform-box: fill-box;
}
.stroke-ltr {
  animation: draw 0.38s cubic-bezier(0.3, 0.1, 0.3, 1) backwards;
}
.stroke-rtl {
  animation: draw-rtl 0.38s cubic-bezier(0.3, 0.1, 0.3, 1) backwards;
}
</style>
