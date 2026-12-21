<script setup lang="ts">
import type { Strength } from "~/api/types";

/** The idea of the product in one picture: a line of the bill, a thread, and the words that prove it. */
interface Row {
  id: "code" | "data" | "cloud" | "language" | "queue";
  strength: Strength;
  earned: number;
  available: number;
}
const rows: Row[] = [
  { id: "code", strength: "proven", earned: 231, available: 231 },
  { id: "data", strength: "proven", earned: 231, available: 231 },
  { id: "cloud", strength: "partly", earned: 115, available: 231 },
  { id: "language", strength: "proven", earned: 230, available: 230 },
  { id: "queue", strength: "missing", earned: 0, available: 77 },
];
const total = rows.reduce((sum, row) => sum + row.earned, 0);
const chosen = ref<Row["id"] | null>(null);
const tone = computed<Strength>(() => rows.find((r) => r.id === chosen.value)?.strength ?? "proven");

let timer: ReturnType<typeof setInterval> | undefined;
const stop = () => clearInterval(timer);
function choose(id: Row["id"]) {
  stop();
  chosen.value = id;
}
onMounted(() => {
  chosen.value = "code";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let turn = 0;
  timer = setInterval(() => (chosen.value = rows[++turn % rows.length]!.id), 3600);
});
onBeforeUnmount(stop);
</script>

<template>
  <div class="relative isolate grid pb-2 sm:pb-0">
    <div
      class="sheet w-full max-w-[27rem] -rotate-1 px-6 pt-7 pb-24 text-[0.9rem] leading-relaxed sm:px-8 sm:pb-40 sm:text-[0.95rem] rtl:rotate-1"
    >
      <p class="font-display text-2xl font-bold tracking-tight rtl:tracking-normal">{{ $t("hero.name") }}</p>
      <p class="text-ink-soft">{{ $t("hero.job") }}</p>
      <p class="mt-4 border-b border-ink/60 pb-0.5 font-semibold">{{ $t("section.experience") }}</p>
      <p class="mt-1.5 flex flex-wrap justify-between gap-x-3 font-medium">
        <span>{{ $t("hero.first") }}</span><span class="text-ink-soft">{{ $t("hero.firstDates") }}</span>
      </p>
      <ul class="list-disc ps-4">
        <li>
          <HeroMark id="code" :chosen="chosen" tone="proven">{{ $t("hero.code") }}</HeroMark>
        </li>
        <li>
          <HeroMark id="data" :chosen="chosen" tone="proven">{{ $t("hero.data") }}</HeroMark>
        </li>
      </ul>
      <p class="mt-2.5 flex flex-wrap justify-between gap-x-3 font-medium">
        <span>{{ $t("hero.second") }}</span><span class="text-ink-soft">{{ $t("hero.secondDates") }}</span>
      </p>
      <ul class="list-disc ps-4">
        <li>{{ $t("hero.other") }}</li>
        <li>
          <span
            id="hero-to-queue"
            class="inline-block h-[1.35em] w-40 border-[1.5px] border-dashed border-missing-ink align-middle transition-opacity"
            :class="chosen === 'queue' ? 'opacity-100' : 'opacity-35'"
          />
        </li>
      </ul>
      <p class="mt-4 border-b border-ink/60 pb-0.5 font-semibold">{{ $t("section.skills") }}</p>
      <p class="mt-1.5">
        Git, Redis, <HeroMark id="cloud" :chosen="chosen" tone="partly">Kubernetes</HeroMark>, Linux
      </p>
      <p class="mt-4 border-b border-ink/60 pb-0.5 font-semibold">{{ $t("section.languages") }}</p>
      <p class="mt-1.5">
        <HeroMark id="language" :chosen="chosen" tone="proven">{{ $t("hero.language") }}</HeroMark>
      </p>
    </div>
    <div
      class="sheet relative z-10 -mt-20 ms-auto w-[min(100%,24rem)] rotate-[0.6deg] px-5 pt-4 pb-3 sm:-mt-36 sm:-me-2 rtl:-rotate-[0.6deg]"
    >
      <ul>
        <li v-for="row in rows" :id="`hero-from-${row.id}`" :key="row.id">
          <button
            class="group flex min-h-11 w-full items-baseline gap-2 border-b border-rule py-2 text-start"
            :aria-pressed="chosen === row.id"
            @click="choose(row.id)"
            @mouseenter="choose(row.id)"
          >
            <span class="marked font-medium" :class="`mark-${row.strength}`">{{
              $t(`hero.ask.${row.id}`)
            }}</span>
            <span class="mb-1 min-w-3 flex-1 self-end border-b border-dotted border-ink/35" />
            <span class="num font-semibold">{{ points(row.earned) }}</span>
            <span class="num text-ink-soft">/ {{ points(row.available) }}</span>
          </button>
        </li>
      </ul>
      <p
        class="flex items-baseline justify-between border-b-4 border-double border-ink pt-2.5 pb-1.5 font-semibold"
      >
        <span>{{ $t("bill.total") }}</span><span class="num text-xl">{{ points(total) }} / 100.0</span>
      </p>
      <p class="min-h-[3.2em] pt-2 text-[0.925rem] leading-snug text-ink-soft" aria-live="off">
        {{ chosen ? $t(`hero.why.${chosen}`) : "" }}
      </p>
    </div>
    <ThreadLayer
      :from="chosen ? `hero-from-${chosen}` : null"
      :to="chosen ? `hero-to-${chosen}` : null"
      :tone="tone"
      :turn="chosen ?? ''"
      near
    />
  </div>
</template>
