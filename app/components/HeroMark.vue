<script setup lang="ts">
import type { Strength } from "~/api/types";

/** Words that prove something. The stroke is drawn when the page opens and gets lighter while another one is chosen. */
const { id, chosen, tone } = defineProps<{ id: string; chosen: string | null; tone: Strength }>();
</script>

<template>
  <span
    :id="`hero-to-${id}`"
    class="marked stroke"
    :class="[`mark-${tone}`, { faint: chosen !== null && chosen !== id }]"
    ><slot
  /></span>
</template>

<style scoped>
.stroke {
  background-repeat: no-repeat;
  animation: go-over 0.7s 0.3s ease-out backwards;
  transition: background-color 0.3s;
}
.stroke.faint {
  --mark: color-mix(in srgb, var(--tone) 38%, white);
}
.mark-proven {
  --tone: var(--color-proven);
}
.mark-partly {
  --tone: var(--color-partly);
}
@keyframes go-over {
  from {
    background-size: 0% 74%;
  }
}
[dir="rtl"] .stroke {
  background-position: 100% 72%;
}
</style>
