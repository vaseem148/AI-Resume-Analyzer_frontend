<script setup lang="ts">
/** Covers what says who somebody is. The API then does not send it at all. */
const model = defineModel<boolean>({ required: true });
</script>

<template>
  <button
    class="inline-flex min-h-11 items-center gap-3 text-start"
    role="switch"
    :aria-checked="model"
    data-blind
    @click="model = !model"
  >
    <span class="relative h-7 w-14 shrink-0 bg-paper shadow-[inset_0_0_0_1.5px_var(--color-ink)]">
      <span
        class="absolute inset-y-1 w-6 bg-ink transition-[inset-inline-start] duration-200"
        :class="model ? 'start-7' : 'start-1 opacity-40'"
      />
    </span>
    <span class="leading-tight">
      <span class="block font-semibold">{{ $t(model ? "blind.on" : "blind.off") }}</span>
      <span class="block text-sm text-ink-soft">{{ $t(model ? "blind.onText" : "blind.offText") }}</span>
    </span>
  </button>
</template>
