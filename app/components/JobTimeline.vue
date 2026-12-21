<script setup lang="ts">
import type { Cv } from "~/api/types";

/** Jobs on one line of time. Where two lie above each other they overlap; a dashed place is a gap. */
const { cv } = defineProps<{ cv: Cv }>();
const emit = defineEmits<{ look: [line: number] }>();
const { locale } = useI18n();
const { span } = useWords();

const dated = computed(() => cv.jobs.filter((j) => j.period));
const from = computed(() => Math.min(...dated.value.map((j) => j.period!.start)));
const to = computed(() => Math.max(...dated.value.map((j) => j.period!.end)));
const place = (start: number, end: number) => {
  const all = to.value - from.value + 1;
  return {
    insetInlineStart: `${((start - from.value) / all) * 100}%`,
    width: `${((end - start + 1) / all) * 100}%`,
  };
};
const years = computed(() => {
  const [first, last] = [Math.ceil(from.value / 12), Math.floor(to.value / 12)];
  const step = Math.max(1, Math.ceil((last - first + 1) / 6));
  return Array.from({ length: Math.floor((last - first) / step) + 1 }, (_, i) => first + i * step);
});
</script>

<template>
  <div v-if="dated.length">
    <ul class="relative">
      <li
        v-for="year in years"
        :key="year"
        class="absolute inset-y-0 border-s border-rule"
        :style="{ insetInlineStart: place(year * 12, year * 12).insetInlineStart }"
        aria-hidden="true"
      />
      <li v-for="job in dated" :key="job.index" class="relative py-1.5">
        <button class="group w-full text-start" @click="emit('look', job.headLine)">
          <span class="relative block h-4">
            <span
              class="absolute inset-y-0 min-w-1.5 bg-ink group-hover:bg-pen"
              :style="place(job.period!.start, job.period!.end)"
            />
          </span>
          <span class="mt-1 block w-fit bg-paper pe-2 leading-snug">
            <bdi class="font-medium">{{ job.title }}</bdi><template v-if="job.employer"
              >, <bdi>{{ job.employer }}</bdi></template
            >
          </span>
          <span class="block w-fit bg-paper pe-2 text-sm text-ink-soft">
            {{ monthName(job.period!.start, locale) }} {{ $t("time.to") }}
            {{ job.period!.present ? $t("time.now") : monthName(job.period!.end, locale) }},
            {{ span(job.period!.months) }}
          </span>
        </button>
      </li>
      <li v-for="gap in cv.gaps" :key="`g${gap.start}`" class="relative py-1.5">
        <span class="relative block h-4">
          <span
            class="absolute inset-y-0 min-w-2 border-[1.5px] border-dashed border-missing-ink"
            :style="place(gap.start, gap.end)"
          />
        </span>
        <span class="mt-1 block w-fit bg-paper pe-2 text-sm">{{
          $t("time.gapOf", { time: span(gap.months) })
        }}</span>
      </li>
      <li v-for="over in cv.overlaps" :key="`o${over.start}`" class="relative py-1.5">
        <span class="relative block h-4">
          <span class="absolute inset-y-0 min-w-2 bg-partly" :style="place(over.start, over.end)" />
        </span>
        <span class="mt-1 block w-fit bg-paper pe-2 text-sm">{{
          $t("time.overlapOf", { time: span(over.months) })
        }}</span>
      </li>
    </ul>
    <div class="num relative mt-1 h-6 text-sm text-ink-soft" aria-hidden="true">
      <span
        v-for="year in years"
        :key="year"
        class="absolute ps-1"
        :style="{ insetInlineStart: place(year * 12, year * 12).insetInlineStart }"
        >{{ year }}</span
      >
    </div>
  </div>
</template>
