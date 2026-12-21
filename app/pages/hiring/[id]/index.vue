<script setup lang="ts">
import type { Requirement } from "~/api/types";

definePageMeta({ middleware: "person" });
const route = useRoute("hiring-id");
const id = String(route.params.id);
const { t, locale } = useI18n();
const { requirement, detail, span, say, error } = useWords();
const { show } = useNotice();
const localePath = useLocalePath();
const api = useApi();
const path = { path: { id } };
const blind = useBlind();

const {
  data: job,
  trouble,
  load: loadJob,
} = useLoad(() => need(api.GET("/api/hirings/{id}", { params: path })));
const {
  data: ranking,
  trouble: listTrouble,
  load: loadRanking,
} = useLoad(() =>
  need(api.GET("/api/hirings/{id}/ranking", { params: { ...path, query: { blind: blind.value } } })),
);
const loadBoth = async () => void (await Promise.all([loadJob(), loadRanking()]));
useHead({ title: () => job.value?.ad.title ?? t("hiring.title") });
watch(blind, loadRanking);
const waiting = computed(() => ranking.value?.others.filter((c) => c.status === "queued").length ?? 0);
const failed = computed(() => ranking.value?.others.filter((c) => c.status === "failed") ?? []);
useWhile(() => waiting.value > 0 || (job.value?.hiring.waiting ?? 0) > 0, loadBoth);

const names = computed(() =>
  Object.fromEntries(
    (job.value?.ad.requirements ?? []).map((r) => [
      r.id,
      [requirement(r, job.value!.ad.skills), detail(r)].filter(Boolean).join(t("common.comma") + " "),
    ]),
  ),
);
/** In the order of the bills, which is the order of the strips. */
const order = computed(() => ranking.value?.rows[0]?.bill.map((b) => b.id) ?? []);
const strong = ref<string | null>(null);
const picked = ref<string[]>([]);
const shown = ref(20);
const who = (label: string | null, number: number) => label || t("hiring.applicant", { n: number });

const sending = ref(0);
async function send(files: File[]) {
  sending.value = files.length;
  let bad = 0;
  let last: unknown;
  // Three at a time, so that the server is not flooded and one large file does not hold up the others.
  const rest = [...files];
  await Promise.all(
    [1, 2, 3].map(async () => {
      for (let file = rest.shift(); file; file = rest.shift()) {
        try {
          await sendFile(`/api/hirings/${id}/cvs`, file);
        } catch (problem) {
          bad++;
          last = problem;
        }
        sending.value--;
      }
    }),
  );
  if (bad)
    show(files.length === 1 ? error(last) : t("hiring.someFailed", { n: bad, why: error(last) }, bad), true);
  await loadBoth();
}

const busy = ref(false);
async function act(work: () => Promise<unknown>) {
  busy.value = true;
  try {
    await work();
  } catch (problem) {
    show(error(problem), true);
  } finally {
    busy.value = false;
  }
}
const addSamples = () =>
  act(async () => {
    await need(api.POST("/api/hirings/{id}/samples", { params: path }));
    await loadBoth();
  });
const removeCv = (cv: string) =>
  act(async () => {
    await need(api.DELETE("/api/hirings/{id}/cvs/{cv}", { params: { path: { id, cv } } }));
    await loadBoth();
  });
const asking = ref(false);
const removeJob = () =>
  act(async () => {
    await need(api.DELETE("/api/hirings/{id}", { params: path }));
    await navigateTo(localePath("/hiring"));
    show(t("hiring.deleted"));
  });

const editing = ref<Requirement[] | null>(null);
const saveRequirements = () =>
  act(async () => {
    await need(
      api.PUT("/api/ads/{id}/requirements", { params: path, body: { requirements: editing.value! } }),
    );
    editing.value = null;
    await loadBoth();
  });
function pick(match: string) {
  const old = picked.value;
  picked.value = old.includes(match) ? old.filter((m) => m !== match) : [...old, match].slice(-2);
}
</script>

<template>
  <PageTrouble v-if="!job" :trouble="trouble" @again="loadJob" />
  <div v-else class="mx-auto w-full max-w-6xl px-5 pt-3 pb-28">
    <NuxtLink :to="localePath('/hiring')" class="link inline-flex min-h-11 items-center gap-1.5"
      ><AppIcon name="back" :size="16" />{{ $t("hiring.title") }}</NuxtLink
    >
    <div class="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
      <div class="min-w-0">
        <h1 class="text-4xl">
          <bdi>{{ job.ad.title }}</bdi>
        </h1>
        <p class="mt-2 text-ink-soft">
          {{ $t("hiring.applicants", { n: job.hiring.cvs }, job.hiring.cvs) }}
          <span v-if="job.hiring.deleteAt" class="block text-[0.95rem]">{{
            $t("privacy.until", { date: dayAndTime(job.hiring.deleteAt, locale) })
          }}</span>
        </p>
      </div>
      <BlindSwitch v-model="blind" />
    </div>

    <section
      v-if="!job.hiring.shared"
      class="mt-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
    >
      <UploadBox many :busy="sending > 0" @files="send" />
      <div class="flex flex-wrap gap-2 md:flex-col md:items-stretch">
        <button class="btn btn-line" :disabled="busy" data-add-samples @click="addSamples">
          <AppIcon name="plus" />{{ $t("hiring.addSamples") }}
        </button>
        <button class="btn btn-line" @click="editing = editing ? null : job.ad.requirements">
          <AppIcon name="pen" />{{ $t("hiring.requirements") }}
        </button>
        <button v-if="!asking" class="btn btn-bare text-missing-ink" @click="asking = true">
          <AppIcon name="bin" />{{ $t("hiring.delete") }}
        </button>
        <span v-else class="flex flex-wrap items-center gap-2">
          <button class="btn btn-bare font-semibold text-missing-ink" @click="removeJob">
            {{ $t("privacy.yes") }}
          </button>
          <button class="btn btn-bare" @click="asking = false">{{ $t("common.keep") }}</button>
        </span>
      </div>
    </section>
    <p v-else class="mt-4 max-w-2xl text-ink-soft">{{ $t("hiring.sharedText") }}</p>

    <section v-if="editing" class="sheet mt-6 max-w-3xl p-5 sm:p-7">
      <h2 class="text-xl">{{ $t("hiring.requirements") }}</h2>
      <p class="mt-1 text-ink-soft">{{ $t("hiring.requirementsText") }}</p>
      <RequirementEditor v-model="editing" :ad="job.ad" class="mt-3" />
      <div class="mt-5 flex gap-2">
        <button class="btn btn-pen" :disabled="busy || editing.length === 0" @click="saveRequirements">
          {{ $t("hiring.recount") }}
        </button>
        <button class="btn btn-bare" @click="editing = null">{{ $t("common.cancel") }}</button>
      </div>
    </section>

    <p v-if="waiting || sending" class="mt-6" role="status" data-waiting>
      <span class="marked mark-partly">{{
        $t("hiring.waiting", { n: waiting + sending }, waiting + sending)
      }}</span>
    </p>
    <ul v-if="failed.length" class="mt-6 grid gap-1">
      <li v-for="cv in failed" :key="cv.id" class="flex flex-wrap items-center gap-x-3">
        <span class="text-missing-ink"
          ><bdi>{{ cv.fileName || who(null, cv.number) }}</bdi
          >: {{ say(`errors.${cv.error}`, {}, $t("errors.file.damaged")) }}</span
        >
        <button class="link min-h-11" @click="removeCv(cv.id)">{{ $t("hiring.remove") }}</button>
      </li>
    </ul>

    <PageTrouble v-if="!ranking" :trouble="listTrouble" @again="loadRanking" />
    <p v-else-if="ranking.rows.length === 0 && !waiting" class="mt-10 max-w-md text-lg">
      {{ $t("hiring.noCvs") }}
    </p>
    <section v-else-if="ranking.rows.length" class="sheet mt-7 px-3 pt-5 pb-3 sm:px-6">
      <div class="px-1">
        <h2 class="text-xl">{{ $t("hiring.ranking") }}</h2>
        <p class="mt-1 text-[0.95rem] text-ink-soft">{{ $t("hiring.strip") }}</p>
        <ul
          class="mt-3 flex gap-1.5 text-[0.925rem] max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-2 sm:flex-wrap"
          @mouseleave="strong = null"
        >
          <li v-for="r in order" :key="r">
            <button
              class="min-h-9 border px-2.5 whitespace-nowrap max-sm:min-h-11"
              :class="strong === r ? 'border-pen bg-pen text-white' : 'border-desk-edge hover:border-pen'"
              :aria-pressed="strong === r"
              @mouseenter="strong = r"
              @focus="strong = r"
              @blur="strong = null"
            >
              {{ names[r] }}
            </button>
          </li>
        </ul>
      </div>
      <ol class="mt-5" data-ranking>
        <li
          v-for="row in ranking.rows.slice(0, shown)"
          :key="row.matchId"
          class="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-2 border-t border-rule py-2.5 sm:gap-x-4 md:grid-cols-[2.75rem_2rem_minmax(0,17rem)_minmax(0,1fr)_4.5rem]"
          :data-rank="row.rank"
        >
          <label class="grid size-11 cursor-pointer place-items-center">
            <input
              type="checkbox"
              class="size-5 accent-pen"
              :checked="picked.includes(row.matchId)"
              :aria-label="$t('hiring.pick', { name: who(row.label, row.cv.number) })"
              @change="pick(row.matchId)"
            />
          </label>
          <span class="num text-lg font-semibold max-md:hidden">{{ row.rank }}</span>
          <NuxtLink :to="localePath(`/hiring/${id}/${row.matchId}`)" class="group min-w-0" data-candidate>
            <span class="block truncate font-semibold group-hover:text-pen"
              ><span class="md:hidden">{{ row.rank }}. </span
              ><bdi>{{ who(row.label, row.cv.number) }}</bdi></span
            >
            <span class="block truncate text-sm text-ink-soft"
              ><bdi>{{ row.headline }}</bdi
              ><template v-if="row.months">{{ $t("common.comma") }} {{ span(row.months) }}</template></span
            >
          </NuxtLink>
          <BillStrip
            :bill="row.bill"
            :names="names"
            :strong="strong"
            class="max-md:order-last max-md:col-span-2 max-md:col-start-2 max-md:mt-1.5"
          />
          <span class="num text-end text-xl font-semibold">{{ points(row.total) }}</span>
        </li>
      </ol>
      <button
        v-if="ranking.rows.length > shown"
        class="btn btn-bare mt-2 w-full text-pen"
        @click="shown = ranking.rows.length"
      >
        {{ $t("hiring.all", { n: ranking.rows.length }) }}
      </button>
    </section>

    <div
      v-if="picked.length"
      class="fixed inset-x-0 bottom-0 z-30 border-t border-desk-edge bg-paper px-5 py-3 shadow-[0_-10px_30px_-18px_rgb(20_39_78/0.5)]"
    >
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <span>{{ $t(picked.length === 2 ? "hiring.two" : "hiring.one") }}</span>
        <span class="flex gap-2">
          <button class="btn btn-bare" @click="picked = []">{{ $t("common.cancel") }}</button>
          <NuxtLink
            v-if="picked.length === 2"
            :to="localePath({ path: `/hiring/${id}/compare`, query: { a: picked[0], b: picked[1] } })"
            class="btn btn-pen"
            data-compare
            >{{ $t("hiring.compare") }}</NuxtLink
          >
        </span>
      </div>
    </div>
  </div>
</template>
