<script setup lang="ts">
import type { FixView, MatchView, Strength } from "~/api/types";

/** The CV on the desk and its bill beside it. What one chooses in the bill is marked on the paper. */
const {
  view,
  pagePath,
  canEdit = false,
} = defineProps<{ view: MatchView; pagePath: string; canEdit?: boolean }>();
const emit = defineEmits<{ update: [view: MatchView] }>();
const { requirement, skill, error } = useWords();
const { t } = useI18n();
const { show } = useNotice();

type Tab = "bill" | "improve" | "fair";
const tab = ref<Tab>("bill");
const selected = ref<string | null>(null);
const openFix = ref<string | null>(null);
const rewriting = ref<number | null>(null);
const paper = useTemplateRef("paper");
const tabs = computed<Tab[]>(() => (canEdit ? ["bill", "improve", "fair"] : ["bill"]));

const drawing = computed(() =>
  view.score.lines.flatMap((line, order) => {
    const { id } = line.requirement;
    if (line.evidence) {
      return strokesFor(view.document, line.evidence.at).map((stroke, i) => ({
        id,
        i,
        order,
        stroke,
        tone: line.strength,
        empty: false,
      }));
    }
    const place = line.behind === null ? null : emptyStroke(view.document, line.behind);
    return place ? [{ id, i: 0, order, stroke: place, tone: line.strength, empty: true }] : [];
  }),
);
/** All proofs lie on the page at first. With one line of the bill chosen, only what belongs to it stays strong. */
const onPage = (page: number) =>
  drawing.value.filter((d) => d.stroke.page === page && (d.empty ? d.id === selected.value : true));
const chosen = computed(() => view.score.lines.find((l) => l.requirement.id === selected.value));
const tone = computed<Strength>(() => chosen.value?.strength ?? "proven");

function select(id: string | null) {
  selected.value = id;
  const first = drawing.value.find((d) => d.id === id);
  if (first) nextTick(() => paper.value?.show(first.stroke.page, first.stroke.box));
}
function look(line: number) {
  const place = view.document.lines[line];
  if (place) paper.value?.show(place.page, place.box);
}
function fix(what: FixView) {
  tab.value = "improve";
  openFix.value = what.edit ? what.requirement : null;
  nextTick(() =>
    document
      .getElementById(`fix-${what.requirement}`)
      ?.scrollIntoView({ block: "start", behavior: "smooth" }),
  );
}
function saved(next: MatchView) {
  openFix.value = null;
  rewriting.value = null;
  const change = next.score.total - view.score.total;
  emit("update", next);
  show(t(change > 0 ? "edits.savedGain" : "edits.saved", { points: points(change) }));
}

// ---- Changes, shown as strips of paper that were glued on ------------------------------------------------------------

const strips = computed(() =>
  view.edits.flatMap((edit) => {
    const line = view.document.lines[edit.newLines[0] ?? -1];
    if (!line) return [];
    const below = edit.kind === "insert" ? line.box.h + 1 : 0;
    const page = view.document.pages[line.page];
    const right = Math.max(
      ...view.document.lines
        .filter((l) => l.page === line.page && l.block === line.block)
        .map((l) => l.box.x + l.box.w),
    );
    const width = edit.kind === "insert" ? Math.max(right - line.box.x, 120) : Math.max(line.box.w, 60);
    const x = line.rtl ? line.box.x + line.box.w - width : line.box.x;
    return [
      {
        edit,
        page: line.page,
        x: Math.max(4, x),
        y: line.box.y + below,
        width: Math.min(width, (page?.width ?? 595) - x),
        line,
      },
    ];
  }),
);
const paragraphs = computed(() => {
  const changed = new Set(view.edits.flatMap((e) => e.newLines));
  const all = new Map<
    number,
    { id: number; page: number; text: string; x: number; y: number; right: number; bottom: number }
  >();
  for (const line of view.document.lines) {
    if (line.hidden || changed.has(line.id) || view.parsed.headingLines.includes(line.id)) continue;
    const { x, y, w, h } = line.box;
    const text = line.words.map((word) => word.text).join(" ");
    const old = all.get(line.para);
    if (old && old.page === line.page) {
      old.text += ` ${text}`;
      old.x = Math.min(old.x, x);
      old.right = Math.max(old.right, x + w);
      old.bottom = Math.max(old.bottom, y + h);
    } else if (!old && (line.bullet || view.parsed.sections[line.id] === "summary")) {
      all.set(line.para, { id: line.id, page: line.page, text, x, y, right: x + w, bottom: y + h });
    }
  }
  return [...all.values()];
});
const rewritten = computed(() => paragraphs.value.find((p) => p.id === rewriting.value));

async function undo(id: string) {
  try {
    const params = { params: { path: { id: view.id, edit: id } } };
    emit("update", await need(useApi().DELETE("/api/matches/{id}/edits/{edit}", params)));
  } catch (problem) {
    show(error(problem), true);
  }
}
const downloading = ref(false);
async function download() {
  downloading.value = true;
  try {
    const url = URL.createObjectURL(new Blob([await fetchFile(`/api/matches/${view.id}/cv.docx`)]));
    const link = Object.assign(document.createElement("a"), { href: url, download: t("edits.fileName") });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (problem) {
    show(error(problem), true);
  } finally {
    downloading.value = false;
  }
}
/** The first look: the strongest proof is connected at once, so that one sees how the page works. */
onMounted(() => {
  if (window.matchMedia("(min-width: 64rem)").matches) {
    selected.value =
      view.score.lines.find((l) => l.strength === "proven" && l.requirement.kind === "skill")?.requirement
        .id ?? null;
  }
});
defineExpose({ select, tab });
</script>

<template>
  <div class="desk lg:grid lg:h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(25rem,33rem)]">
    <PaperView
      ref="paper"
      :path="pagePath"
      :document="view.document"
      :label="$t('paper.label')"
      data-window
      class="z-20 h-[44dvh] border-b border-desk-edge bg-desk max-lg:sticky max-lg:top-0 lg:h-full lg:border-0"
    >
      <template #strokes="{ page }">
        <g v-for="d in onPage(page)" :id="d.i === 0 ? `stroke-${d.id}` : undefined" :key="`${d.id}-${d.i}`">
          <MarkerStroke
            :key="d.id === selected ? 'strong' : 'plain'"
            :stroke="d.stroke"
            :tone="d.tone"
            :empty="d.empty"
            :faint="selected !== null && d.id !== selected"
            :delay="d.id === selected ? d.i * 90 : selected ? 0 : 300 + d.order * 70"
          />
        </g>
      </template>
      <template #over="{ page, scale }">
        <button
          v-for="p in tab === 'improve' ? paragraphs.filter((x) => x.page === page) : []"
          :key="p.id"
          class="absolute z-10 rounded-sm outline-offset-0 hover:bg-pen/10 hover:ring-2 hover:ring-pen/50"
          :class="{ 'bg-pen/10 ring-2 ring-pen': rewriting === p.id }"
          :style="{
            insetInlineStart: 'auto',
            left: `${(p.x - 3) * scale}px`,
            top: `${(p.y - 1.5) * scale}px`,
            width: `${(p.right - p.x + 6) * scale}px`,
            height: `${(p.bottom - p.y + 3) * scale}px`,
          }"
          :aria-label="$t('rewrite.line', { text: p.text })"
          data-paragraph
          @click="rewriting = p.id"
        />
        <div
          v-for="s in strips.filter((x) => x.page === page)"
          :key="s.edit.id"
          class="absolute z-10 -rotate-[0.35deg] animate-[settle_.3s_ease-out] bg-paper shadow-slip transition-opacity hover:opacity-30"
          :dir="s.line.rtl ? 'rtl' : 'ltr'"
          :style="{
            left: `${(s.x - 3) * scale}px`,
            top: `${(s.y - 1) * scale}px`,
            width: `${(s.width + 6) * scale}px`,
            minHeight: `${(s.line.box.h + 2) * scale}px`,
            fontSize: `${s.line.size * scale * 0.98}px`,
            lineHeight: 1.3,
            padding: `${1 * scale}px ${3 * scale}px`,
          }"
          data-strip
        >
          <span
            :class="{
              marked: view.score.lines.some((l) =>
                l.evidence?.at.some((m) => s.edit.newLines.includes(m.line)),
              ),
            }"
            >{{ s.edit.text }}</span
          >
        </div>
      </template>
    </PaperView>

    <div data-window class="relative overflow-x-clip lg:overflow-y-auto lg:overscroll-contain" tabindex="-1">
      <div
        class="sheet mx-auto max-w-2xl px-4 pt-5 pb-10 max-lg:rounded-none sm:px-7 lg:mx-0 lg:me-5 lg:mt-2 lg:mb-8 lg:min-h-[calc(100%-2.5rem)]"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <slot name="above" />
            <h1 class="text-2xl">
              <bdi>{{ view.ad.title }}</bdi>
            </h1>
            <p class="mt-1 text-[0.95rem] text-ink-soft">
              <slot name="who">
                <bdi>{{ view.parsed.contact.name || view.cv.fileName }}</bdi>
              </slot>
            </p>
          </div>
          <div class="shrink-0 text-end">
            <PointsNumber
              :value="view.score.total"
              class="block font-display text-5xl leading-none font-bold tracking-tight"
              data-total
            />
            <span class="text-sm text-ink-soft">{{ $t("bill.of") }}</span>
            <span v-if="view.score.total !== view.firstTotal" class="block text-sm font-medium" data-first
              >{{ $t("bill.first", { points: points(view.firstTotal) }) }}
            </span>
          </div>
        </div>
        <p class="mt-3 text-[0.95rem]">
          {{ $t("bill.musts", { proven: view.score.mustsProven, all: view.score.musts }) }}
          <template v-if="view.score.mustsMissing">{{
            $t("bill.mustsMissing", { n: view.score.mustsMissing }, view.score.mustsMissing)
          }}</template>
        </p>

        <TabRow v-if="tabs.length > 1" v-model="tab" :tabs="tabs" name="match" class="mt-4" />

        <div
          v-if="tab === 'bill'"
          :id="'panel-match-bill'"
          :role="tabs.length > 1 ? 'tabpanel' : undefined"
          class="pt-2"
        >
          <BillSheet :view="view" :selected="selected" @select="select" @look="look" @fix="fix" />
          <details v-if="view.ad.leftOut.length" class="mt-5">
            <summary class="min-h-11 py-2 font-medium">
              {{ $t("left.title", { n: view.ad.leftOut.length }, view.ad.leftOut.length) }}
            </summary>
            <LeftOutList :items="view.ad.leftOut" />
          </details>
          <p class="mt-4 text-sm text-ink-soft">
            {{ $t(view.ad.readBy === "claude" ? "ad.byClaude" : "ad.byRules") }}
          </p>
          <slot name="below" />
        </div>

        <div v-else-if="tab === 'improve'" id="panel-match-improve" role="tabpanel" class="pt-4">
          <RewriteLine
            v-if="rewritten"
            :key="rewritten.id"
            :match-id="view.id"
            :line="view.origin[rewritten.id] ?? 0"
            :text="rewritten.text"
            @saved="saved"
            @cancel="rewriting = null"
          />
          <p v-else class="flex items-start gap-3">
            <AppIcon name="pen" class="mt-1" />
            <span>{{ $t("rewrite.how") }}</span>
          </p>
          <section v-if="view.edits.length" class="mt-5">
            <h2 class="text-xl">{{ $t("edits.title") }}</h2>
            <ul class="mt-1">
              <li
                v-for="edit in view.edits"
                :key="edit.id"
                class="flex items-start gap-3 border-b border-rule py-2"
                data-edit
              >
                <span class="min-w-0 flex-1">
                  <span dir="auto" class="block">{{ edit.text }}</span>
                  <span v-if="edit.confirmed.length" class="text-sm text-ink-soft">{{
                    $t("edits.confirmed", { facts: edit.confirmed.join(", ") })
                  }}</span>
                </span>
                <button class="btn btn-bare text-pen" @click="undo(edit.id)">{{ $t("edits.undo") }}</button>
              </li>
            </ul>
          </section>
          <button class="btn btn-pen mt-5" :disabled="downloading" @click="download">
            <AppIcon name="download" />{{ $t("edits.download") }}
          </button>
          <p class="mt-2 text-sm text-ink-soft">{{ $t("edits.downloadHint") }}</p>
          <h2 class="mt-7 text-xl">{{ $t("fix.title") }}</h2>
          <p class="mt-1 text-[0.95rem] text-ink-soft">{{ $t("fix.intro") }}</p>
          <FixList :view="view" :open="openFix" class="mt-2" @open="openFix = $event" @saved="saved" />
        </div>

        <div v-else id="panel-match-fair" role="tabpanel">
          <FairnessSheet :key="view.score.total" :match-id="view.id" />
        </div>
      </div>
    </div>

    <ThreadLayer
      :from="tab === 'bill' && selected ? `row-${selected}` : null"
      :to="selected ? `stroke-${selected}` : null"
      :tone="tone"
      :turn="`${tab}-${selected}-${view.edits.length}`"
    />
    <p class="sr-only" aria-live="polite">
      <template v-if="chosen?.evidence">{{
        $t("bill.shown", {
          name: requirement(chosen.requirement, view.skills),
          found: chosen.evidence.skill ? skill(chosen.evidence.skill, view.skills) : "",
        })
      }}</template>
    </p>
  </div>
</template>
