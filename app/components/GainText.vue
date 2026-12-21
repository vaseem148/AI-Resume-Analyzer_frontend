<script setup lang="ts">
const { gain } = defineProps<{ gain: number }>();
</script>

<template>
  <span class="num font-semibold whitespace-nowrap" :class="gain > 0 ? '' : 'font-normal text-ink-soft'">
    <span :class="{ 'marked mark-proven': gain > 0 }" dir="ltr"
      >{{ gain > 0 ? "+" : "" }}{{ points(gain) }}</span
    >
    <span class="ms-1 font-normal">{{ $t("bill.unit") }}</span>
  </span>
</template>
