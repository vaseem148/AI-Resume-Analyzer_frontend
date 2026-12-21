<script setup lang="ts">
definePageMeta({ middleware: "person" });
const { t, locale } = useI18n();
useHead({ title: () => t("hiring.title") });
const localePath = useLocalePath();
const { error } = useWords();
const api = useApi();
const { data: list, trouble, load } = useLoad(() => need(api.GET("/api/hirings")));
const { data: samples } = useLoad(() => need(api.GET("/api/samples")));
useWhile(() => list.value?.some((h) => h.waiting > 0) ?? false, load);

const text = ref("");
const problem = ref("");
const busy = ref(false);
async function create() {
  busy.value = true;
  problem.value = "";
  try {
    const made = await need(api.POST("/api/hirings", { body: { text: text.value } }));
    await navigateTo(localePath(`/hiring/${made.hiring.id}`));
  } catch (caught) {
    problem.value = error(caught);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <PageTrouble v-if="!list" :trouble="trouble" @again="load" />
  <div
    v-else
    class="mx-auto grid w-full max-w-6xl items-start gap-x-12 gap-y-12 px-5 pt-4 pb-20 lg:grid-cols-[minmax(0,1fr)_26rem]"
  >
    <section>
      <h1 class="text-4xl">{{ $t("hiring.title") }}</h1>
      <p v-if="list.length === 0" class="mt-5 max-w-md text-lg">{{ $t("hiring.empty") }}</p>
      <ul v-else class="mt-6 grid gap-4">
        <li v-for="job in list" :key="job.id">
          <NuxtLink :to="localePath(`/hiring/${job.id}`)" class="sheet group block p-5 sm:p-6" data-job>
            <span class="flex items-start justify-between gap-4">
              <span class="min-w-0">
                <span
                  class="block font-display text-2xl leading-tight font-bold tracking-tight group-hover:text-pen rtl:tracking-normal"
                  ><bdi>{{ job.title }}</bdi></span
                >
                <span class="mt-1 block text-ink-soft">
                  {{ $t("hiring.applicants", { n: job.cvs }, job.cvs)
                  }}<template v-if="job.waiting"
                    >{{ $t("common.comma") }}
                    {{ $t("hiring.waiting", { n: job.waiting }, job.waiting) }}</template
                  >
                </span>
              </span>
              <span v-if="job.cvs > 0" class="shrink-0 text-end">
                <span class="num block font-display text-3xl leading-none font-bold">{{
                  points(job.bestTotal)
                }}</span>
                <span class="text-sm text-ink-soft">{{ $t("hiring.best") }}</span>
              </span>
            </span>
            <span class="mt-3 block text-sm text-ink-soft">{{
              job.shared
                ? $t("hiring.shared")
                : job.deleteAt
                  ? $t("privacy.until", { date: dayAndTime(job.deleteAt, locale) })
                  : ""
            }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>
    <form class="sheet p-5 sm:p-6" @submit.prevent="create">
      <h2 class="text-xl">{{ $t("hiring.new") }}</h2>
      <AdText v-model="text" :samples="samples ?? []" class="mt-3" />
      <p v-if="problem" class="mt-3 text-missing-ink" role="alert">{{ problem }}</p>
      <button class="btn btn-pen mt-4" :disabled="busy || !text.trim()">{{ $t("hiring.create") }}</button>
    </form>
  </div>
</template>
