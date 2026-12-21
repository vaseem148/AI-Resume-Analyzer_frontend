<script setup lang="ts">
import type { CvListItem, CvSummary } from "~/api/types";

definePageMeta({ middleware: "person" });
const { t } = useI18n();
useHead({ title: () => t("cvs.title") });
const localePath = useLocalePath();
const session = useSession();
const { say, error } = useWords();
const { show } = useNotice();
const api = useApi();

const { data: list, trouble, load } = useLoad(() => need(api.GET("/api/cvs")));
const { data: samples } = useLoad(() => need(api.GET("/api/samples")));
useWhile(() => list.value?.some((c) => c.cv.status === "queued") ?? false, load);

const sending = ref(false);
async function send(files: File[]) {
  sending.value = true;
  try {
    for (const file of files) await sendFile("/api/cvs", file);
  } catch (problem) {
    show(error(problem), true);
  } finally {
    sending.value = false;
    await load();
  }
}
function changed(cv: CvSummary) {
  list.value = (list.value ?? []).map((item) => (item.cv.id === cv.id ? { ...item, cv } : item));
}
const title = (item: CvListItem) => item.name || item.cv.fileName || "";
</script>

<template>
  <div class="mx-auto w-full max-w-6xl px-5 pt-4 pb-20">
    <h1 class="text-4xl">{{ $t("cvs.title") }}</h1>
    <div class="mt-6 grid items-start gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section class="min-w-0" :aria-label="$t('cvs.title')">
        <PageTrouble v-if="!list" :trouble="trouble" @again="load" />
        <p v-else-if="list.length === 0" class="max-w-md text-lg">{{ $t("cvs.empty") }}</p>
        <ul v-else class="grid gap-5">
          <li v-for="item in list" :key="item.cv.id" class="sheet p-5 sm:p-6" data-cv>
            <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
              <div class="min-w-0">
                <h2 class="text-2xl">
                  <NuxtLink
                    v-if="item.cv.status === 'ready'"
                    :to="localePath(`/cvs/${item.cv.id}`)"
                    class="hover:text-pen"
                    ><bdi>{{ title(item) }}</bdi></NuxtLink
                  >
                  <bdi v-else>{{ title(item) }}</bdi>
                </h2>
                <p v-if="item.headline" class="mt-0.5 text-ink-soft">
                  <bdi>{{ item.headline }}</bdi>
                </p>
              </div>
              <span v-if="item.cv.sampleId" class="text-sm text-ink-soft">{{ $t("cvs.sample") }}</span>
            </div>
            <p v-if="item.cv.status === 'queued'" class="mt-3" role="status">
              <span class="marked mark-partly">{{ $t("cvs.reading") }}</span>
            </p>
            <p v-else-if="item.cv.status === 'failed'" class="mt-3 text-missing-ink" role="alert">
              {{ say(`errors.${item.cv.error}`, {}, $t("errors.file.damaged")) }}
            </p>
            <template v-else>
              <ul v-if="item.matches.length" class="mt-4 border-t border-rule">
                <li v-for="match in item.matches" :key="match.id" class="border-b border-rule">
                  <NuxtLink
                    :to="localePath(`/matches/${match.id}`)"
                    class="group flex min-h-12 items-baseline gap-2 py-2.5 hover:text-pen"
                    data-match
                  >
                    <bdi class="min-w-0">{{ match.title }}</bdi>
                    <span
                      class="mb-1 min-w-4 flex-1 self-end border-b border-dotted border-ink/35 group-hover:border-pen"
                    />
                    <span class="num text-lg font-semibold">{{ points(match.total) }}</span>
                  </NuxtLink>
                </li>
              </ul>
              <div class="mt-4 flex flex-wrap gap-2">
                <NuxtLink
                  :to="localePath({ path: '/compare', query: { cv: item.cv.id } })"
                  class="btn btn-pen"
                  >{{ $t("cvs.compare") }}</NuxtLink
                >
                <NuxtLink :to="localePath(`/cvs/${item.cv.id}`)" class="btn btn-line">
                  <AppIcon name="eye" />{{ $t("cvs.see") }}
                </NuxtLink>
              </div>
            </template>
            <DeleteDate :cv="item.cv" class="mt-4" @changed="changed" @deleted="load" />
          </li>
        </ul>
      </section>

      <aside class="grid gap-8">
        <UploadBox v-if="session.user?.kind !== 'guest'" :busy="sending" @files="send" />
        <p v-else class="sheet p-5">
          {{ $t("cvs.guest") }}
          <NuxtLink :to="localePath('/register')" class="link">{{ $t("signin.create") }}</NuxtLink>
        </p>
        <section v-if="samples">
          <h2 class="text-xl">{{ $t("cvs.samples") }}</h2>
          <SampleRow :samples="samples" small class="mt-4 lg:!grid-cols-2" />
        </section>
      </aside>
    </div>
  </div>
</template>
