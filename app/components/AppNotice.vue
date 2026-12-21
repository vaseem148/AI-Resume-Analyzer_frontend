<script setup lang="ts">
const { notice, close } = useNotice();
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4" aria-live="polite">
    <div
      v-if="notice"
      :key="notice.id"
      class="pointer-events-auto flex max-w-lg animate-[settle_.25s_ease-out] items-start gap-3 rounded-md bg-ink py-3 ps-4 pe-2 text-white shadow-sheet"
      :role="notice.bad ? 'alert' : 'status'"
    >
      <span
        class="mt-1.5 h-3 w-5 shrink-0 -skew-x-12"
        :class="notice.bad ? 'bg-missing' : 'bg-proven'"
        aria-hidden="true"
      />
      <p class="py-0.5">{{ notice.text }}</p>
      <button
        class="-my-1 grid size-11 shrink-0 place-items-center"
        :aria-label="$t('common.close')"
        @click="close"
      >
        <AppIcon name="close" />
      </button>
    </div>
  </div>
</template>
