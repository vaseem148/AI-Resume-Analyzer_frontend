<script setup lang="ts">
import type { SampleView } from "~/api/types";

/** The sample CVs as small sketches. The marker shows what is special about each. */
const { samples, small = false } = defineProps<{ samples: SampleView[]; small?: boolean }>();
const { open, opening } = useSample();
</script>

<template>
  <ul
    class="grid grid-cols-2 gap-x-4 gap-y-6"
    :class="small ? 'sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4' : 'gap-x-6 gap-y-9 sm:grid-cols-4'"
  >
    <li v-for="sample in samples" :key="sample.id">
      <button
        class="group flex h-full w-full flex-col text-start"
        :disabled="opening !== null"
        :data-sample="sample.id"
        @click="open(sample)"
      >
        <SampleSketch
          :trait="sample.trait"
          :arabic="sample.arabic"
          class="transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:-rotate-1 rtl:group-hover:rotate-1"
          :class="{ 'animate-pulse': opening === sample.id }"
        />
        <span class="mt-3 leading-snug font-semibold group-hover:text-pen"
          ><bdi>{{ sample.arabic ? $t(`sample.${sample.id}`) : sample.headline }}</bdi></span
        >
        <span class="mt-0.5 text-[0.925rem] leading-snug text-ink-soft">{{
          $t(`trait.${sample.trait}`)
        }}</span>
      </button>
    </li>
  </ul>
</template>
