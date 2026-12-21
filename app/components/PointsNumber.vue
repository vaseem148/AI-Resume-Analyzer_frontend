<script setup lang="ts">
/** Points that count up or down to their new value. */
const { value } = defineProps<{ value: number }>();
const shown = ref(value);
let frame = 0;
watch(
  () => value,
  (next) => {
    cancelAnimationFrame(frame);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.value = next;
      return;
    }
    const [from, begin] = [shown.value, performance.now()];
    const step = (now: number) => {
      const part = Math.min(1, (now - begin) / 600);
      shown.value = Math.round(from + (next - from) * (1 - (1 - part) ** 3));
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  },
);
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<template>
  <span class="num"
    ><span aria-hidden="true">{{ points(shown) }}</span
    ><span class="sr-only">{{ points(value) }}</span></span
  >
</template>
