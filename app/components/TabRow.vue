<script setup lang="ts" generic="T extends string">
/** Tabs like the ones on a card index: arrows move between them. */
const { tabs, name } = defineProps<{ tabs: readonly T[]; name: string }>();
const model = defineModel<T>({ required: true });
const row = ref<HTMLElement>();

function move(event: KeyboardEvent) {
  const forward = event.key === (document.dir === "rtl" ? "ArrowLeft" : "ArrowRight");
  const back = event.key === (document.dir === "rtl" ? "ArrowRight" : "ArrowLeft");
  if (!forward && !back) return;
  event.preventDefault();
  const next = (tabs.indexOf(model.value) + (forward ? 1 : tabs.length - 1)) % tabs.length;
  model.value = tabs[next]!;
  nextTick(() => row.value?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());
}
</script>

<template>
  <div ref="row" role="tablist" class="flex gap-1 border-b border-ink/70" @keydown="move">
    <button
      v-for="tab in tabs"
      :key="tab"
      role="tab"
      :aria-selected="model === tab"
      :aria-controls="`panel-${name}-${tab}`"
      :tabindex="model === tab ? 0 : -1"
      class="-mb-px min-h-11 border-b-[3px] px-3 font-medium first:-ms-3 sm:px-4 sm:first:-ms-4"
      :class="model === tab ? 'border-ink text-ink' : 'border-transparent text-ink-soft hover:text-ink'"
      @click="model = tab"
    >
      {{ $t(`tab.${name}.${tab}`) }}
    </button>
  </div>
</template>
