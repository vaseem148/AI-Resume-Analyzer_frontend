<script setup lang="ts">
import type { CvSummary } from "~/api/types";

/** When the file goes, and the choice of another day. */
const { cv } = defineProps<{ cv: CvSummary }>();
const emit = defineEmits<{ changed: [cv: CvSummary]; deleted: [] }>();
const session = useSession();
const { locale, t } = useI18n();
const { show } = useNotice();
const { error } = useWords();
const api = useApi();
const asking = ref(false);
const params = computed(() => ({ params: { path: { id: cv.id } } }));

async function keep(event: Event) {
  const days = Number((event.target as HTMLSelectElement).value);
  (event.target as HTMLSelectElement).value = "";
  if (!days) return;
  try {
    emit("changed", await need(api.PATCH("/api/cvs/{id}", { ...params.value, body: { days } })));
    show(t("privacy.changed"));
  } catch (problem) {
    show(error(problem), true);
  }
}
async function remove() {
  try {
    await need(api.DELETE("/api/cvs/{id}", params.value));
    emit("deleted");
    show(t("privacy.deleted"));
  } catch (problem) {
    show(error(problem), true);
  }
}
</script>

<template>
  <div v-if="cv.deleteAt" class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.925rem]">
    <span class="text-ink-soft">{{ $t("privacy.until", { date: dayAndTime(cv.deleteAt, locale) }) }}</span>
    <label v-if="!session.user?.expiresAt" class="relative">
      <span class="sr-only">{{ $t("privacy.change") }}</span>
      <select class="link min-h-11 bg-transparent pe-1" @change="keep">
        <option value="">{{ $t("privacy.change") }}</option>
        <option v-for="days in [1, 7, 30]" :key="days" :value="days">
          {{ $t("privacy.days", { n: days }, days) }}
        </option>
      </select>
    </label>
    <button v-if="!asking" class="link min-h-11 text-missing-ink" @click="asking = true">
      {{ $t("privacy.now") }}
    </button>
    <span v-else class="flex items-center gap-3" role="group" :aria-label="$t('privacy.sure')">
      <span>{{ $t("privacy.sure") }}</span>
      <button class="link min-h-11 font-semibold text-missing-ink" @click="remove">
        {{ $t("privacy.yes") }}
      </button>
      <button class="link min-h-11" @click="asking = false">{{ $t("common.keep") }}</button>
    </span>
  </div>
</template>
