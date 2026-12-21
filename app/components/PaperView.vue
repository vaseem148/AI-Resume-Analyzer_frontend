<script setup lang="ts">
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { ReadDocument } from "~/api/types";

/** The pages as they were uploaded, with room for strokes and strips on top of them. */
const { path, document, label } = defineProps<{ path: string; document: ReadDocument; label: string }>();
defineSlots<{
  /** In points of the page, from its top left corner. */
  strokes?(props: { page: number; width: number; height: number }): unknown;
  /** Ordinary elements; "scale" is pixels per point. */
  over?(props: { page: number; scale: number }): unknown;
}>();

const root = ref<HTMLElement>();
const canvases = ref<HTMLCanvasElement[]>([]);
const width = ref(0);
const failed = ref(false);
const drawn = ref(0);
let pdf: PDFDocumentProxy | null = null;
let round = 0;

// On a phone a whole page would have letters of five pixels, so there it is larger than the screen.
const sheetWidth = computed(() =>
  width.value === 0
    ? 0
    : width.value < 560
      ? Math.round(width.value * 1.75)
      : Math.min(width.value - 40, 860),
);
const pages = computed(() => document.pages);

async function draw() {
  const current = ++round;
  if (!pdf || sheetWidth.value === 0) return;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  for (let i = 0; i < pdf.numPages && i < pages.value.length; i++) {
    const page = await pdf.getPage(i + 1);
    const canvas = canvases.value[i];
    if (current !== round || !canvas) return;
    const viewport = page.getViewport({
      scale: (sheetWidth.value / page.getViewport({ scale: 1 }).width) * density,
    });
    // Drawn beside and then put in place, so the old picture stays until the new one is ready.
    const fresh = window.document.createElement("canvas");
    fresh.width = Math.round(viewport.width);
    fresh.height = Math.round(viewport.height);
    await page.render({ canvas: fresh, viewport }).promise;
    if (current !== round) return;
    canvas.width = fresh.width;
    canvas.height = fresh.height;
    canvas.getContext("2d")?.drawImage(fresh, 0, 0);
    drawn.value = Math.max(drawn.value, i + 1);
  }
}

async function load() {
  failed.value = false;
  drawn.value = 0;
  try {
    const [pdfjs, data] = await Promise.all([import("pdfjs-dist"), fetchFile(path)]);
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    void pdf?.cleanup();
    pdf = await pdfjs.getDocument({
      data,
      standardFontDataUrl: "/pdf/standard_fonts/",
      cMapUrl: "/pdf/cmaps/",
      wasmUrl: "/pdf/wasm/",
      enableXfa: false,
    }).promise;
    await draw();
  } catch {
    failed.value = true;
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;
let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    const next = Math.round(entry?.contentRect.width ?? 0);
    if (next === width.value) return;
    width.value = next;
    clearTimeout(timer);
    timer = setTimeout(draw, drawn.value ? 200 : 0);
  });
  if (root.value) observer.observe(root.value);
  void load();
});
watch(
  () => path,
  () => void load(),
);
onBeforeUnmount(() => {
  round++;
  observer?.disconnect();
  clearTimeout(timer);
  void pdf?.cleanup();
});

/** Brings a place on a page into the middle of what one sees. */
function show(page: number, box: { x: number; y: number; w: number; h: number }) {
  const area = root.value;
  const sheet = area?.querySelector<HTMLElement>(`[data-page="${page}"]`);
  if (!area || !sheet) return;
  const scale = sheetWidth.value / (pages.value[page]?.width ?? 595);
  const top = sheet.offsetTop + (box.y + box.h / 2) * scale - area.clientHeight / 2;
  const middle = sheet.offsetLeft + (box.x + box.w / 2) * scale - area.clientWidth / 2;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  area.scrollTo({ top, left: middle, behavior: calm ? "auto" : "smooth" });
}
defineExpose({ show, root });
</script>

<template>
  <div
    ref="root"
    class="relative overflow-auto overscroll-contain"
    tabindex="0"
    role="region"
    :aria-label="label"
  >
    <div class="mx-auto flex w-max min-w-full flex-col items-center gap-6 px-5 pt-2 pb-10 max-sm:px-3">
      <p v-if="failed" class="sheet m-6 max-w-sm p-5">
        {{ $t("paper.failed") }}
        <button class="link" @click="load">{{ $t("common.again") }}</button>
      </p>
      <div
        v-for="(page, i) in pages"
        v-else
        :key="i"
        :data-page="i"
        class="sheet relative isolate shrink-0"
        :style="{ width: `${sheetWidth}px`, aspectRatio: `${page.width} / ${page.height}` }"
      >
        <canvas
          :ref="(el) => (canvases[i] = el as HTMLCanvasElement)"
          class="absolute inset-0 size-full transition-opacity duration-300"
          :class="drawn > i ? 'opacity-100' : 'opacity-0'"
          aria-hidden="true"
        />
        <svg
          :viewBox="`0 0 ${page.width} ${page.height}`"
          class="absolute inset-0 size-full mix-blend-multiply"
        >
          <!-- Until the page is drawn: grey lines where the text stands. -->
          <template v-if="drawn <= i">
            <rect
              v-for="line in document.lines.filter((l) => l.page === i && !l.hidden)"
              :key="line.id"
              :x="line.box.x"
              :y="line.box.y + line.box.h * 0.25"
              :width="line.box.w"
              :height="line.box.h * 0.5"
              fill="var(--color-rule)"
            />
          </template>
          <slot name="strokes" :page="i" :width="page.width" :height="page.height" />
        </svg>
        <slot v-if="sheetWidth" name="over" :page="i" :scale="sheetWidth / page.width" />
      </div>
    </div>
  </div>
</template>
