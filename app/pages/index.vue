<script setup lang="ts">
import type { SampleView } from "~/api/types";

const { t } = useI18n();
const localePath = useLocalePath();
const session = useSession();
useHead({ title: null, titleTemplate: () => t("home.head") });
useSeoMeta({ description: () => t("home.description") });
const { open, opening } = useSample();

/** Asked by the server that draws the page; without the API the page still stands. */
const { data: samples } = await useAsyncData("samples", () =>
  $fetch<SampleView[]>(
    import.meta.server ? `${useRuntimeConfig().apiUrl}/api/samples` : "/api/samples",
  ).catch(() => []),
);
const first = computed(() => samples.value?.find((s) => s.id === "backend"));
const home = computed(() => (session.user?.role === "recruiter" ? "/hiring" : "/cvs"));

/** Where the plain text mixes both columns: an odd line comes from the right one. */
const mixed = [1, 2, 3, 4] as const;
const numbers = ["skills", "dates", "asks", "pairs", "five"] as const;
const strip = [
  { n: 17, total: 902, parts: [3, 3, 3, 3, 2, 3, 1] },
  { n: 4, total: 882, parts: [3, 3, 2, 3, 3, 3, 0] },
  { n: 31, total: 726, parts: [3, 2, 3, 3, 0, 3, 1] },
  { n: 22, total: 647, parts: [2, 3, 0, 3, 2, 3, 0] },
];
const tones = ["missing", "partly", "partly", "proven"] as const;
</script>

<template>
  <div>
    <section
      class="mx-auto grid max-w-7xl items-center gap-x-16 gap-y-12 px-5 pt-6 pb-20 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:pt-10 lg:pb-28"
    >
      <div>
        <h1
          class="max-w-[13ch] text-[clamp(2.75rem,7.2vw,5.75rem)] leading-[0.98] rtl:max-w-[14ch] rtl:text-[clamp(2.25rem,5.6vw,4.5rem)]"
        >
          <i18n-t keypath="home.title" scope="global">
            <template #mark
              ><span class="marked mark-proven">{{ $t("home.titleMark") }}</span></template
            >
          </i18n-t>
        </h1>
        <p class="mt-7 max-w-[34rem] text-lg leading-relaxed text-ink-soft sm:text-xl">
          {{ $t("home.lead") }}
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <button
            v-if="first"
            class="btn btn-pen min-h-13 px-6 text-lg"
            :disabled="opening !== null"
            data-try
            @click="open(first)"
          >
            {{ opening ? $t("common.wait") : $t("home.try") }}
          </button>
          <ClientOnly>
            <NuxtLink
              :to="localePath(session.user ? home : '/signin')"
              class="btn btn-line min-h-13 px-6 text-lg"
              >{{
                $t(session.user ? (session.user.role === "recruiter" ? "nav.hiring" : "nav.cvs") : "home.own")
              }}</NuxtLink
            >
          </ClientOnly>
        </div>
        <p class="mt-3 text-[0.95rem] text-ink-soft">{{ $t("home.noAccount") }}</p>
      </div>
      <HeroPaper />
    </section>

    <section class="bg-desk-deep/60 py-16 sm:py-24">
      <div class="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 class="max-w-[22ch] text-3xl sm:text-5xl">{{ $t("home.samples.title") }}</h2>
        <p class="mt-4 max-w-2xl text-lg text-ink-soft">{{ $t("home.samples.text") }}</p>
        <SampleRow v-if="samples?.length" :samples="samples" class="mt-10" />
        <p v-else class="mt-8">{{ $t("home.samples.none") }}</p>
      </div>
    </section>

    <section
      class="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]"
    >
      <div>
        <h2 class="text-3xl sm:text-5xl">{{ $t("home.machine.title") }}</h2>
        <p class="mt-4 text-lg text-ink-soft">{{ $t("home.machine.text") }}</p>
      </div>
      <div class="grid gap-5 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <figure>
          <figcaption class="mb-2 font-medium">{{ $t("home.machine.page") }}</figcaption>
          <div class="sheet grid grid-cols-[auto_1fr] gap-x-4 p-5 text-[0.925rem] leading-7">
            <p v-for="n in mixed" :key="n" class="contents">
              <span>{{ $t(`home.machine.a${n}`) }}</span><span class="border-s border-rule ps-4">{{
                $t(`home.machine.b${n}`)
              }}</span>
            </p>
          </div>
        </figure>
        <figure>
          <figcaption class="mb-2 font-medium">{{ $t("home.machine.plain") }}</figcaption>
          <div class="sheet p-5 text-[0.925rem] leading-7">
            <p v-for="n in mixed" :key="n">
              <span class="marked mark-missing"
                >{{ $t(`home.machine.a${n}`) }} {{ $t(`home.machine.b${n}`) }}</span
              >
            </p>
          </div>
        </figure>
      </div>
    </section>

    <section
      class="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
    >
      <div class="sheet p-6 text-lg sm:p-9 max-lg:order-last">
        <p class="text-[0.95rem] text-ink-soft">{{ $t("home.rewrite.before") }}</p>
        <p class="mt-1">{{ $t("home.rewrite.line") }}</p>
        <p class="mt-6 text-[0.95rem] text-ink-soft">{{ $t("home.rewrite.asked") }}</p>
        <p class="mt-1">
          <i18n-t keypath="home.rewrite.invented" scope="global">
            <template #number
              ><s class="marked mark-missing decoration-missing-ink">{{
                $t("home.rewrite.number")
              }}</s></template
            >
            <template #skill><s class="marked mark-missing decoration-missing-ink">Kubernetes</s></template>
          </i18n-t>
        </p>
        <p class="mt-2 font-medium text-missing-ink">{{ $t("home.rewrite.why") }}</p>
        <p class="mt-6 text-[0.95rem] text-ink-soft">{{ $t("home.rewrite.offered") }}</p>
        <p class="mt-1">
          <span class="marked mark-proven">{{ $t("home.rewrite.good") }}</span>
        </p>
      </div>
      <div>
        <h2 class="text-3xl sm:text-5xl">{{ $t("home.rewrite.title") }}</h2>
        <p class="mt-4 text-lg text-ink-soft">{{ $t("home.rewrite.text") }}</p>
      </div>
    </section>

    <section class="bg-ink py-16 text-white sm:py-24">
      <div
        class="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"
      >
        <div>
          <h2 class="text-3xl sm:text-5xl">{{ $t("home.hiring.title") }}</h2>
          <p class="mt-4 text-lg text-white/80">{{ $t("home.hiring.text") }}</p>
          <NuxtLink :to="localePath('/signin')" class="btn mt-7 bg-white text-ink hover:bg-proven">{{
            $t("home.hiring.go")
          }}</NuxtLink>
        </div>
        <ol class="sheet p-4 text-ink sm:p-6" aria-hidden="true">
          <li
            v-for="(row, i) in strip"
            :key="row.n"
            class="grid grid-cols-[1.250rem_minmax(0,8.500rem)_minmax(0,1fr)_3rem] items-center gap-3 border-b border-rule py-3 last:border-0"
          >
            <span class="num font-semibold">{{ i + 1 }}</span>
            <span class="truncate">{{ $t("hiring.applicant", { n: row.n }) }}</span>
            <span class="flex h-6 gap-px">
              <span
                v-for="(part, k) in row.parts"
                :key="k"
                class="relative bg-desk"
                :class="k < 5 ? 'flex-[3]' : 'flex-1'"
              >
                <span
                  v-if="part"
                  class="absolute inset-y-0 start-0"
                  :style="{ width: `${(part / 3) * 100}%`, background: `var(--color-${tones[part]})` }"
                />
                <span
                  v-else
                  class="absolute inset-0 border border-dashed border-missing-ink/70 bg-missing/35"
                />
              </span>
            </span>
            <span class="num text-end font-semibold">{{ points(row.total) }}</span>
          </li>
        </ol>
      </div>
    </section>

    <section class="mx-auto grid max-w-6xl gap-x-16 gap-y-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2">
      <div>
        <h2 class="text-3xl sm:text-4xl">{{ $t("home.numbers.title") }}</h2>
        <p class="mt-4 text-ink-soft">{{ $t("home.numbers.text") }}</p>
        <dl class="mt-6">
          <div v-for="n in numbers" :key="n" class="flex items-baseline gap-4 border-b border-ink/25 py-2.5">
            <dt class="flex-1">{{ $t(`home.numbers.${n}`) }}</dt>
            <dd class="num font-display text-2xl font-bold" dir="ltr">{{ $t(`home.numbers.${n}Value`) }}</dd>
          </div>
        </dl>
      </div>
      <div>
        <h2 class="text-3xl sm:text-4xl">{{ $t("home.privacy.title") }}</h2>
        <p class="mt-4 text-ink-soft">{{ $t("home.privacy.text") }}</p>
        <ul class="mt-6 grid gap-3">
          <li v-for="n in [1, 2, 3, 4]" :key="n" class="flex gap-3">
            <AppIcon name="check" class="mt-1" />{{ $t(`home.privacy.p${n}`) }}
          </li>
        </ul>
      </div>
    </section>

    <footer class="border-t border-desk-edge">
      <div
        class="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-10 gap-y-3 px-5 py-8 text-[0.95rem] text-ink-soft sm:px-8"
      >
        <p class="max-w-xl">{{ $t("home.footer") }}</p>
        <p class="flex gap-5">
          <a href="https://github.com/vaseem148/AI-Resume-Analyzer_frontend" class="link">{{
            $t("home.web")
          }}</a>
          <a href="https://github.com/vaseem148/AI-Resume-Analyzer_backend" class="link">{{
            $t("home.api")
          }}</a>
        </p>
      </div>
    </footer>
  </div>
</template>
