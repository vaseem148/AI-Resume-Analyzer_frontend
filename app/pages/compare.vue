<script setup lang="ts">
import type { AdView, Requirement } from "~/api/types";

definePageMeta({ middleware: "person" });
const { t } = useI18n();
useHead({ title: () => t("compare.title") });
const route = useRoute();
const localePath = useLocalePath();
const { error } = useWords();
const api = useApi();

const { data: cvs, trouble, load } = useLoad(() => need(api.GET("/api/cvs")));
const { data: samples } = useLoad(() => need(api.GET("/api/samples")));
const ready = computed(() => cvs.value?.filter((c) => c.cv.status === "ready") ?? []);
const cv = ref(String(route.query.cv ?? ""));
watch(ready, (list) => {
  if (!list.some((c) => c.cv.id === cv.value)) cv.value = list[0]?.cv.id ?? "";
});

const text = ref("");
const ad = shallowRef<AdView | null>(null);
const requirements = ref<Requirement[]>([]);
const problem = ref("");
const busy = ref(false);
const result = ref<HTMLElement>();

async function run(work: () => Promise<void>) {
  busy.value = true;
  problem.value = "";
  try {
    await work();
  } catch (caught) {
    problem.value = error(caught);
  } finally {
    busy.value = false;
  }
}
const read = () =>
  run(async () => {
    ad.value = await need(api.POST("/api/ads", { body: { text: text.value } }));
    requirements.value = ad.value.requirements;
    await nextTick();
    result.value?.focus({ preventScroll: true });
    if (window.innerWidth < 1024) result.value?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
const count = () =>
  run(async () => {
    if (!ad.value) return;
    if (requirements.value !== ad.value.requirements) {
      const path = { id: ad.value.id };
      ad.value = await need(
        api.PUT("/api/ads/{id}/requirements", {
          params: { path },
          body: { requirements: requirements.value },
        }),
      );
      requirements.value = ad.value.requirements;
    }
    const match = await need(api.POST("/api/matches", { body: { cvId: cv.value, adId: ad.value.id } }));
    await navigateTo(localePath(`/matches/${match.id}`));
  });
</script>

<template>
  <PageTrouble v-if="!cvs" :trouble="trouble" @again="load" />
  <div v-else class="mx-auto w-full max-w-6xl px-5 pt-4 pb-20">
    <h1 class="text-4xl">{{ $t("compare.title") }}</h1>
    <p v-if="ready.length === 0" class="mt-4 text-lg">
      {{ $t("compare.noCv") }}
      <NuxtLink :to="localePath('/cvs')" class="link">{{ $t("compare.toCvs") }}</NuxtLink>
    </p>
    <div v-else class="mt-6 grid items-start gap-8 lg:grid-cols-2">
      <form class="sheet p-5 sm:p-7" @submit.prevent="read">
        <label class="block">
          <span class="font-semibold">{{ $t("compare.cv") }}</span>
          <select v-model="cv" class="field mt-1.5">
            <option v-for="item in ready" :key="item.cv.id" :value="item.cv.id">
              {{ [item.name || item.cv.fileName, item.headline].filter(Boolean).join(", ") }}
            </option>
          </select>
        </label>
        <AdText v-model="text" :samples="samples ?? []" class="mt-6" tall />
        <button class="btn mt-4" :class="ad ? 'btn-line' : 'btn-pen'" :disabled="busy || !text.trim()">
          {{ $t("compare.read") }}
        </button>
        <p v-if="problem && !ad" class="mt-3 text-missing-ink" role="alert">{{ problem }}</p>
      </form>
      <section v-if="ad" ref="result" class="sheet p-5 outline-none sm:p-7" tabindex="-1" data-requirements>
        <h2 class="text-2xl">
          <bdi>{{ ad.title }}</bdi>
        </h2>
        <p class="mt-1 text-ink-soft">{{ $t("ad.check") }}</p>
        <RequirementEditor :key="ad.id" v-model="requirements" :ad="ad" class="mt-3" />
        <template v-if="ad.leftOut.length">
          <h3 class="mt-6 text-lg">{{ $t("left.title", { n: ad.leftOut.length }, ad.leftOut.length) }}</h3>
          <LeftOutList :items="ad.leftOut" class="mt-2" />
        </template>
        <p class="mt-4 text-sm text-ink-soft">
          {{ $t(ad.readBy === "claude" ? "ad.byClaude" : "ad.byRules") }}
        </p>
        <p v-if="problem" class="mt-3 text-missing-ink" role="alert">{{ problem }}</p>
        <button class="btn btn-pen mt-4" :disabled="busy || requirements.length === 0" @click="count">
          {{ $t("compare.count") }}
        </button>
      </section>
    </div>
  </div>
</template>
