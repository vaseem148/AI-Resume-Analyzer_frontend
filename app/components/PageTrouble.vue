<script setup lang="ts">
/** In place of a page that could not be fetched, or while one waits for it. */
defineProps<{ trouble: string }>();
const emit = defineEmits<{ again: [] }>();
</script>

<template>
  <div class="grid flex-1 place-items-center p-6">
    <div v-if="trouble" class="sheet max-w-md p-6" role="alert">
      <p>{{ trouble }}</p>
      <button class="btn btn-line mt-4" @click="emit('again')">{{ $t("common.again") }}</button>
    </div>
    <p v-else class="text-ink-soft" role="status">{{ $t("common.wait") }}</p>
  </div>
</template>
