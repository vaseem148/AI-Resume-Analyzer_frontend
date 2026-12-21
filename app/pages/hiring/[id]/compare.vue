<script setup lang="ts">
import type { MatchView, ScoreLine } from "~/api/types";

definePageMeta({ middleware: "person" });
const route = useRoute("hiring-id-compare");
const id = String(route.params.id);
const { t } = useI18n();
const { requirement, detail, span } = useWords();
const localePath = useLocalePath();
const blind = useBlind();
useHead({ title: () => t("two.title") });

const get = (match: unknown) =>
  need(
    useApi().GET("/api/hirings/{id}/candidates/{match}", {
      params: { path: { id, match: String(match) }, query: { blind: blind.value } },
    }),
  );
const { data: both, trouble, load } = useLoad(() => Promise.all([get(route.query.a), get(route.query.b)]));
watch(blind, load);

const who = (view: MatchView) =>
  (view.blind ? "" : view.parsed.contact.name) || t("hiring.applicant", { n: view.cv.number });
const rows = computed(() => {
  const [a, b] = both.value ?? [];
  if (!a || !b) return [];
  return a.score.lines.map((line) => ({
    line,
    sides: [line, b.score.lines.find((l) => l.requirement.id === line.requirement.id)!],
  }));
});
const difference = computed(() => {
  const [a, b] = both.value ?? [];
  if (!a || !b) return "";
  const more = a.score.total - b.score.total;
  if (more === 0) return t("two.same");
  return t("two.ahead", { name: who(more > 0 ? a : b), points: points(Math.abs(more)) });
});
function proof(view: MatchView, line: ScoreLine): string {
  const at = line.evidence?.at[0];
  return at ? (view.document.lines[at.line]?.words.map((w) => w.text).join(" ") ?? "") : "";
}
</script>

<template>
  <PageTrouble v-if="!both" :trouble="trouble" @again="load" />
  <div v-else class="mx-auto w-full max-w-6xl px-5 pt-3 pb-20">
    <NuxtLink :to="localePath(`/hiring/${id}`)" class="link inline-flex min-h-11 items-center gap-1.5"
      ><AppIcon name="back" :size="16" />{{ $t("hiring.back") }}</NuxtLink
    >
    <div class="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
      <div>
        <h1 class="text-4xl">{{ $t("two.title") }}</h1>
        <p class="mt-2 text-ink-soft" data-difference>{{ difference }}</p>
      </div>
      <BlindSwitch v-model="blind" />
    </div>
    <table
      class="sheet mt-6 block w-full px-4 py-2 sm:px-6 md:table md:border-separate md:border-spacing-0 md:py-4"
      data-two
    >
      <thead class="max-md:sticky max-md:top-0 max-md:z-10 max-md:block max-md:bg-paper">
        <tr class="max-md:grid max-md:grid-cols-2 max-md:gap-x-4">
          <th scope="col" class="border-b border-ink max-md:hidden md:w-1/4">
            <span class="sr-only">{{ $t("two.requirement") }}</span>
          </th>
          <th
            v-for="view in both"
            :key="view.id"
            scope="col"
            class="border-b border-ink py-3 text-start align-bottom md:ps-6"
          >
            <NuxtLink :to="localePath(`/hiring/${id}/${view.id}`)" class="block text-lg hover:text-pen"
              ><bdi>{{ who(view) }}</bdi></NuxtLink
            >
            <span class="block text-sm font-normal text-ink-soft">{{ span(view.parsed.months) }}</span>
            <span class="num mt-1 block font-display text-3xl font-bold">{{ points(view.score.total) }}</span>
          </th>
        </tr>
      </thead>
      <tbody class="max-md:block">
        <tr
          v-for="{ line, sides } in rows"
          :key="line.requirement.id"
          class="max-md:grid max-md:grid-cols-2 max-md:gap-x-4 max-md:border-b max-md:border-rule max-md:py-3"
        >
          <th
            scope="row"
            class="border-rule text-start align-top font-semibold max-md:col-span-2 max-md:pb-1 md:border-b md:py-3"
          >
            {{ requirement(line.requirement, both[0].skills) }}
            <span class="block text-sm font-normal text-ink-soft">{{
              [$t(`need.${line.requirement.need}`), detail(line.requirement)]
                .filter(Boolean)
                .join($t("common.comma") + " ")
            }}</span>
          </th>
          <td v-for="(side, i) in sides" :key="i" class="border-rule align-top md:border-b md:py-3 md:ps-6">
            <span class="num font-semibold">{{ points(side.earned) }}</span><span class="num text-ink-soft">
              / {{ points(side.available) }}</span
            >
            <span class="mt-0.5 block text-[0.95rem] leading-relaxed" dir="auto">
              <span v-if="side.evidence" class="marked" :class="`mark-${side.strength}`">{{
                proof(both[i as 0 | 1], side)
              }}</span>
              <span v-else class="marked mark-missing">{{ $t("strength.missing") }}</span>
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
