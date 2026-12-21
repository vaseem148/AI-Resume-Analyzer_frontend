<script setup lang="ts">
import type { BillLine } from "~/api/types";

/** A bill lying down: every requirement as wide as its points, coloured as far as the CV proves it. */
const {
  bill,
  names,
  strong = null,
} = defineProps<{ bill: BillLine[]; names: Record<string, string>; strong?: string | null }>();
const text = (part: BillLine) =>
  `${names[part.id] ?? ""}: ${points(part.earned)} / ${points(part.available)}`;
</script>

<template>
  <span class="flex h-6 w-full gap-px" role="img" :aria-label="bill.map(text).join(', ')">
    <span
      v-for="part in bill"
      :key="part.id"
      class="relative h-full min-w-0 bg-desk transition-opacity"
      :class="{ 'opacity-30': strong && strong !== part.id }"
      :style="{ flex: `${part.available} 0 0` }"
      :title="text(part)"
    >
      <span
        v-if="part.earned > 0"
        class="absolute inset-y-0 start-0"
        :style="{
          width: `${(part.earned / part.available) * 100}%`,
          background: `var(--color-${part.strength})`,
        }"
      />
      <span v-else class="absolute inset-0 border border-dashed border-missing-ink/70 bg-missing/35" />
    </span>
  </span>
</template>
