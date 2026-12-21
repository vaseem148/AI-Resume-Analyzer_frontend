<script setup lang="ts">
import type { Box, Finding, Line, Strength } from "~/api/types";

definePageMeta({ middleware: "person" });
const route = useRoute("cvs-id");
const id = computed(() => String(route.params.id));
const { t, locale } = useI18n();
const { say, skill, error } = useWords();
const localePath = useLocalePath();
const api = useApi();
const {
  data: view,
  trouble,
  load,
} = useLoad(() => need(api.GET("/api/cvs/{id}", { params: { path: { id: id.value } } })));
useWhile(() => view.value?.cv.status === "queued", load);
useHead({ title: () => view.value?.parsed?.contact.name || t("machine.title") });

type Tab = "findings" | "text" | "parts";
const tab = ref<Tab>("findings");
const paper = useTemplateRef("paper");
const spot = ref<{ key: string; page: number; box: Box; rtl: boolean; tone: Strength } | null>(null);
const simple = ref(false);

const findings = computed(() => view.value?.findings ?? []);
const toneOf = (finding: Finding): Strength =>
  finding.severity === "good" ? "proven" : finding.severity === "note" ? "partly" : "missing";
const lineOf = (line: number) => view.value?.document?.lines[line];

function words(finding: Finding): string {
  const params: Record<string, unknown> = { ...finding.params };
  const months = Number(params.count ?? 0);
  if (finding.code.startsWith("time.")) {
    params.from = monthName(monthFromText(finding.params.from!), locale.value);
    params.to = monthName(monthFromText(finding.params.to!), locale.value);
  }
  if (finding.params.kinds) {
    const names = finding.params.kinds.split(",").map((kind) => t(`personal.${kind}`));
    params.kinds = new Intl.ListFormat(locale.value, { type: "conjunction" }).format(names);
  }
  return t(`finding.${finding.code}.text`, params, months || 1);
}
function look(finding: Finding, index: number) {
  if (finding.page === null || !finding.box) {
    if (finding.code === "layout.columns" || finding.code === "layout.table") {
      tab.value = "text";
      simple.value = true;
    }
    return;
  }
  point(
    `finding-${index}`,
    finding.page,
    finding.box,
    lineOf(finding.line ?? -1)?.rtl ?? false,
    toneOf(finding),
  );
}
function lookAt(line: number, key = `line-${line}`) {
  const found = lineOf(line);
  if (found) point(key, found.page, found.box, found.rtl, "proven");
}
function point(key: string, page: number, box: Box, rtl: boolean, tone: Strength) {
  spot.value = { key, page, box, rtl, tone };
  paper.value?.show(page, box);
}
watch(tab, () => (spot.value = null));

/** Parts of the page in the order in which they are read. */
const blocks = computed(() => {
  const all = new Map<number, { page: number; box: Box; order: number }>();
  for (const line of view.value?.document?.lines ?? []) {
    if (line.hidden) continue;
    const old = all.get(line.block);
    if (!old) all.set(line.block, { page: line.page, box: { ...line.box }, order: all.size + 1 });
    else if (old.page === line.page) {
      const right = Math.max(old.box.x + old.box.w, line.box.x + line.box.w);
      const bottom = Math.max(old.box.y + old.box.h, line.box.y + line.box.h);
      old.box.x = Math.min(old.box.x, line.box.x);
      old.box.y = Math.min(old.box.y, line.box.y);
      old.box.w = right - old.box.x;
      old.box.h = bottom - old.box.y;
    }
  }
  return [...all.values()];
});
const read = computed(() => {
  const all: { block: number; lines: Line[] }[] = [];
  for (const line of view.value?.document?.lines ?? []) {
    const last = all.at(-1);
    if (last?.block === line.block) last.lines.push(line);
    else all.push({ block: line.block, lines: [line] });
  }
  return all;
});
const textOf = (line: Line) => line.words.map((w) => w.text).join(" ");

const contact = computed(() => {
  const c = view.value?.parsed?.contact;
  return c ? (["name", "email", "phone", "location"] as const).map((kind) => ({ kind, value: c[kind] })) : [];
});
/** Every skill once, with its best place first. */
const skills = computed(() => {
  const order = ["job", "project", "certificate", "education", "summary", "list"];
  const uses = [...(view.value?.parsed?.skills ?? [])].sort(
    (a, b) => order.indexOf(a.place) - order.indexOf(b.place),
  );
  const all = new Map<string, (typeof uses)[number]>();
  for (const use of uses) if (!all.has(use.skill)) all.set(use.skill, use);
  return order
    .map((place) => ({ place, uses: [...all.values()].filter((u) => u.place === place) }))
    .filter((g) => g.uses.length > 0);
});
const headingOf = (section: string) => t(`section.${section}`);
const failed = computed(() =>
  view.value?.cv.status === "failed" ? say(`errors.${view.value.cv.error}`, {}, error(null)) : "",
);
</script>

<template>
  <PageTrouble v-if="!view?.document || !view.parsed" :trouble="trouble || failed" @again="load" />
  <div v-else class="lg:grid lg:h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(25rem,35rem)]">
    <PaperView
      ref="paper"
      :path="`/api/cvs/${id}/page.pdf`"
      :document="view.document"
      :label="$t('paper.label')"
      data-window
      class="z-20 h-[44dvh] border-b border-desk-edge bg-desk max-lg:sticky max-lg:top-0 lg:h-full lg:border-0"
    >
      <template #strokes="{ page }">
        <template v-if="tab === 'text' && !simple">
          <g v-for="block in blocks.filter((b) => b.page === page)" :key="block.order">
            <rect
              :x="block.box.x - 4"
              :y="block.box.y - 3"
              :width="block.box.w + 8"
              :height="block.box.h + 6"
              fill="none"
              stroke="var(--color-pen)"
              stroke-width="0.8"
              stroke-dasharray="3 2.500"
            />
            <circle :cx="block.box.x - 4" :cy="block.box.y - 3" r="6.500" fill="var(--color-pen)" />
            <text
              :x="block.box.x - 4"
              :y="block.box.y - 0.3"
              text-anchor="middle"
              fill="white"
              font-size="7.500"
              font-weight="600"
              >{{ block.order }}</text
            >
          </g>
        </template>
        <g v-if="spot?.page === page" id="spot" :key="spot.key">
          <MarkerStroke :stroke="spot" :tone="spot.tone" />
        </g>
      </template>
    </PaperView>

    <div data-window class="relative overflow-x-clip lg:overflow-y-auto lg:overscroll-contain" tabindex="-1">
      <div
        class="sheet mx-auto max-w-2xl px-4 pt-5 pb-10 max-lg:rounded-none sm:px-7 lg:mx-0 lg:me-5 lg:mt-2 lg:mb-8 lg:min-h-[calc(100%-2.5rem)]"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h1 class="text-2xl">{{ $t("machine.title") }}</h1>
            <p class="mt-1 text-ink-soft">
              <bdi>{{ view.parsed.contact.name || view.cv.fileName }}</bdi>
            </p>
          </div>
          <NuxtLink :to="localePath({ path: '/compare', query: { cv: id } })" class="btn btn-pen">{{
            $t("cvs.compare")
          }}</NuxtLink>
        </div>
        <TabRow v-model="tab" :tabs="['findings', 'text', 'parts'] as const" name="cv" class="mt-4" />

        <div v-if="tab === 'findings'" id="panel-cv-findings" role="tabpanel" class="pt-2">
          <p v-if="findings.length === 0" class="py-4">{{ $t("machine.fine") }}</p>
          <ul>
            <li
              v-for="(finding, i) in findings"
              :id="`finding-${i}`"
              :key="i"
              class="border-b border-rule py-3.5"
              :data-finding="finding.code"
            >
              <h2 class="font-sans text-base font-semibold tracking-normal">
                <span class="marked" :class="`mark-${toneOf(finding)}`">{{
                  $t(`finding.${finding.code}.title`)
                }}</span>
              </h2>
              <p class="mt-1.5" dir="auto">{{ words(finding) }}</p>
              <button
                v-if="finding.box || finding.code === 'layout.columns' || finding.code === 'layout.table'"
                class="link min-h-11"
                @click="look(finding, i)"
              >
                {{ $t(finding.box ? "machine.show" : "machine.orders") }}
              </button>
            </li>
          </ul>
        </div>

        <div v-else-if="tab === 'text'" id="panel-cv-text" role="tabpanel" class="pt-4">
          <fieldset class="flex flex-wrap gap-x-6">
            <legend class="sr-only">{{ $t("tab.cv.text") }}</legend>
            <label
              v-for="value in [false, true]"
              :key="String(value)"
              class="flex min-h-11 cursor-pointer items-center gap-2.5"
            >
              <input v-model="simple" type="radio" name="order" :value="value" class="size-5 accent-pen" />
              {{ $t(value ? "machine.simple" : "machine.sira") }}
            </label>
          </fieldset>
          <p class="mt-1 text-[0.95rem] text-ink-soft">
            {{ $t(simple ? "machine.simpleText" : "machine.siraText") }}
          </p>
          <div v-if="simple" class="mt-4 text-[0.95rem] leading-relaxed" data-plain>
            <p v-for="(line, i) in view.document.plain" :key="i" dir="auto">
              <span :class="{ 'marked mark-missing': line.mixed }">{{ line.text }}</span>
            </p>
          </div>
          <ol v-else class="mt-4 grid gap-4 text-[0.95rem]" data-order>
            <li v-for="(block, i) in read" :key="i" class="flex gap-3">
              <span
                class="num mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-pen text-[0.8125rem] font-semibold text-white"
                >{{ i + 1 }}</span
              >
              <div class="min-w-0 flex-1">
                <p v-for="line in block.lines" :key="line.id" dir="auto">
                  <button class="text-start hover:text-pen" @click="lookAt(line.id)">
                    <span
                      :class="{
                        'marked mark-missing': line.hidden,
                        'font-semibold': view.parsed.headingLines.includes(line.id),
                      }"
                      >{{ textOf(line) }}</span
                    >
                  </button>
                </p>
              </div>
            </li>
          </ol>
        </div>

        <div v-else id="panel-cv-parts" role="tabpanel" class="grid gap-7 pt-5">
          <section>
            <h2 class="text-xl">{{ $t("parts.contact") }}</h2>
            <dl class="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1">
              <template v-for="fact in contact" :key="fact.kind">
                <dt class="text-ink-soft">{{ $t(`parts.${fact.kind}`) }}</dt>
                <dd>
                  <bdi v-if="fact.value" class="break-words">{{ fact.value }}</bdi>
                  <span v-else class="marked mark-missing">{{ $t("parts.notFound") }}</span>
                </dd>
              </template>
            </dl>
          </section>
          <section>
            <h2 class="text-xl">{{ headingOf("experience") }}</h2>
            <JobTimeline :cv="view.parsed" class="mt-3" @look="lookAt" />
            <ul v-if="view.parsed.jobs.some((j) => !j.period)" class="mt-3">
              <li v-for="job in view.parsed.jobs.filter((j) => !j.period)" :key="job.index" class="py-1">
                <button class="text-start hover:text-pen" @click="lookAt(job.headLine)">
                  <bdi class="font-medium">{{ job.title }}</bdi><template v-if="job.employer"
                    >, <bdi>{{ job.employer }}</bdi></template
                  >
                </button>
                <span class="block text-sm"
                  ><span class="marked mark-missing">{{ $t("parts.noDates") }}</span></span
                >
              </li>
            </ul>
            <p v-if="view.parsed.jobs.length === 0" class="mt-2">{{ $t("finding.jobs.none.title") }}</p>
          </section>
          <section v-if="view.parsed.education.length">
            <h2 class="text-xl">{{ headingOf("education") }}</h2>
            <ul class="mt-2 grid gap-1">
              <li v-for="(study, i) in view.parsed.education" :key="i">
                <button class="text-start hover:text-pen" dir="auto" @click="lookAt(study.at.line)">
                  {{ study.text }}
                </button>
                <span v-if="study.level !== 'none'" class="block text-sm text-ink-soft">{{
                  study.fields[0]
                    ? $t("requirement.degreeIn", {
                        degree: $t(`degree.${study.level}`),
                        field: $t(`field.${study.fields[0]}`),
                      })
                    : $t(`degree.${study.level}`)
                }}</span>
              </li>
            </ul>
          </section>
          <section v-if="view.parsed.languages.length">
            <h2 class="text-xl">{{ headingOf("languages") }}</h2>
            <ul class="mt-2 grid gap-1">
              <li v-for="spoken in view.parsed.languages" :key="spoken.language">
                <button class="font-medium hover:text-pen" @click="lookAt(spoken.at.line)">
                  {{ $t(`language.${spoken.language}`) }}
                </button>
                <span class="ms-2 text-ink-soft">{{ $t(`level.${spoken.level}`) }}</span>
              </li>
            </ul>
          </section>
          <section v-if="skills.length">
            <h2 class="text-xl">{{ headingOf("skills") }}</h2>
            <div v-for="group in skills" :key="group.place" class="mt-3">
              <h3 class="font-sans text-sm font-semibold tracking-normal text-ink-soft">
                {{ $t(`place.${group.place}`) }}
              </h3>
              <p class="mt-1 leading-loose">
                <template v-for="(use, i) in group.uses" :key="use.skill"
                  ><button
                    class="hover:text-pen"
                    :class="{ 'font-medium': group.place === 'job' }"
                    @click="lookAt(use.at[0]!.line)"
                  >
                    {{ skill(use.skill, view.skills) }}</button
                  ><template v-if="i < group.uses.length - 1">{{ $t("common.comma") }} </template></template
                >
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
    <ThreadLayer
      :from="spot?.key.startsWith('finding') ? spot.key : null"
      :to="spot ? 'spot' : null"
      :tone="spot?.tone ?? 'proven'"
      :turn="spot?.key ?? ''"
    />
  </div>
</template>
