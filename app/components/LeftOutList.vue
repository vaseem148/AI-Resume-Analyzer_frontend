<script setup lang="ts">
import type { AdView } from "~/api/types";

/** What an advertisement asks for and Sira does not count. */
defineProps<{ items: AdView["leftOut"] }>();
</script>

<template>
  <ul class="grid gap-2 text-[0.95rem]">
    <li v-for="(item, i) in items" :key="i">
      <span dir="auto" class="text-ink-soft line-through decoration-ink-soft/50">{{ item.quote }}</span>
      <span class="block">{{ $t(`left.${item.kind}`) }}</span>
    </li>
  </ul>
</template>
