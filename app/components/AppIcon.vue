<script setup lang="ts">
/** Few and plain, drawn with the same pen. Those that point somewhere turn around in Arabic. */
const { name, size = 18 } = defineProps<{ name: keyof typeof shapes; size?: number }>();

const turns = new Set(["next", "back", "leave"]);
</script>

<script lang="ts">
const shapes = {
  close: "M5 5l10 10M15 5L5 15",
  next: "M4 10h12M11 5l5 5-5 5",
  back: "M16 10H4M9 5l-5 5 5 5",
  down: "M5 8l5 5 5-5",
  upload: "M10 13V3M6 7l4-4 4 4M4 13v4h12v-4",
  download: "M10 3v10M6 9l4 4 4-4M4 13v4h12v-4",
  bin: "M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11",
  pen: "M4 16l1-4 8.500-8.500 3 3L8 15z",
  plus: "M10 4v12M4 10h12",
  minus: "M4 10h12",
  check: "M4 10.500l4 4L16 6",
  leave: "M8 4H4v12h4M8 10h9M13.500 6.500L17 10l-3.500 3.500",
  eye: "M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5zM10 7.700a2.300 2.300 0 100 4.600 2.300 2.300 0 000-4.600z",
  eyeOff:
    "M3 3l14 14M7.500 5.500A8 8 0 0110 5c5 0 8 5 8 5a14 14 0 01-2.600 3M5 6.700A14 14 0 002 10s3 5 8 5a8 8 0 003-.600",
} as const;
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    class="shrink-0"
    :class="{ 'rtl:-scale-x-100': turns.has(name) }"
  >
    <path :d="shapes[name]" />
  </svg>
</template>
