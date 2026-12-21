<script setup lang="ts">
import type { SampleView } from "~/api/types";

/** An advertisement as text, or one of the samples to start from. */
const { samples, tall = false } = defineProps<{ samples: SampleView[]; tall?: boolean }>();
const text = defineModel<string>({ required: true });
const id = useId();
function take(event: Event) {
  const chosen = (event.target as HTMLSelectElement).value;
  text.value = samples.find((s) => s.id === chosen)?.adText ?? text.value;
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-x-4">
      <label :for="id" class="font-semibold">{{ $t("compare.ad") }}</label>
      <select
        v-if="samples.length"
        class="link min-h-11 max-w-full bg-transparent"
        :aria-label="$t('compare.sampleAd')"
        data-sample-ad
        @change="take"
      >
        <option value="">{{ $t("compare.sampleAd") }}</option>
        <option v-for="s in samples" :key="s.id" :value="s.id">{{ s.adTitle }}</option>
      </select>
    </div>
    <textarea
      :id="id"
      v-model="text"
      class="field mt-1 resize-y leading-relaxed"
      :class="tall ? 'min-h-80' : 'min-h-56'"
      maxlength="20000"
      :dir="text ? 'auto' : undefined"
      required
      :placeholder="$t('compare.adHint')"
    />
  </div>
</template>
