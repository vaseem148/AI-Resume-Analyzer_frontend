<script setup lang="ts">
import type { FixView, MatchView, ScoreLine } from "~/api/types";

/** The score as a bill: what was asked, what it is worth, how much of it the CV proves, and the sum. */
const { view, selected } = defineProps<{ view: MatchView; selected: string | null }>();
const emit = defineEmits<{ select: [id: string | null]; look: [line: number]; fix: [fix: FixView] }>();
const { requirement, detail, factor, skill, span } = useWords();
const { t } = useI18n();

const groups = computed(() =>
  (["must", "nice"] as const)
    .map((need) => ({ need, lines: view.score.lines.filter((l) => l.requirement.need === need) }))
    .filter((g) => g.lines.length > 0),
);
const fixOf = (line: ScoreLine) => view.fixes.find((f) => f.requirement === line.requirement.id);

function relation(line: ScoreLine): string {
  const { evidence } = line;
  if (!evidence?.skill || evidence.match === "same") return "";
  const names = {
    found: skill(evidence.skill, view.skills),
    asked: requirement(line.requirement, view.skills),
  };
  return t(evidence.match === "implied" ? "bill.implied" : "bill.related", names);
}
</script>

<template>
  <div>
    <section v-for="group in groups" :key="group.need" class="mt-5 first:mt-2">
      <div class="flex items-baseline justify-between border-b border-ink/70 pb-1.5 text-sm font-semibold">
        <h3 class="font-sans text-sm font-semibold tracking-normal">{{ $t(`need.${group.need}`) }}</h3>
        <span>{{ $t("bill.points") }}</span>
      </div>
      <ul>
        <li
          v-for="line in group.lines"
          :id="`row-${line.requirement.id}`"
          :key="line.requirement.id"
          class="border-b border-rule"
        >
          <button
            class="group flex w-full items-baseline gap-2 py-2.5 text-start"
            :aria-expanded="selected === line.requirement.id"
            :data-strength="line.strength"
            @click="emit('select', selected === line.requirement.id ? null : line.requirement.id)"
          >
            <span class="min-w-0">
              <bdi class="marked font-medium" :class="`mark-${line.strength}`">{{
                requirement(line.requirement, view.skills)
              }}</bdi>
              <bdi v-if="detail(line.requirement)" class="ms-2 text-[0.925rem] text-ink-soft">{{
                detail(line.requirement)
              }}</bdi>
              <span class="sr-only">, {{ $t(`strength.${line.strength}`) }}</span>
            </span>
            <span
              class="mb-1 min-w-4 flex-1 self-end border-b border-dotted border-ink/35 group-hover:border-pen"
              aria-hidden="true"
            />
            <span class="num shrink-0 whitespace-nowrap">
              <span class="font-semibold">{{ points(line.earned) }}</span>
              <span class="text-ink-soft"> / {{ points(line.available) }}</span>
            </span>
          </button>
          <div
            v-if="selected === line.requirement.id"
            class="animate-[settle_.2s_ease-out] pb-4 text-[0.95rem]"
          >
            <blockquote v-if="line.requirement.quote" dir="auto" class="text-ink-soft">
              <span class="font-medium text-ink">{{ $t("bill.quote") }}</span> {{ line.requirement.quote }}
            </blockquote>
            <p v-if="relation(line)" class="mt-2">{{ relation(line) }}</p>
            <template v-if="line.evidence">
              <table class="mt-2 w-full max-w-sm">
                <caption class="sr-only">
                  {{
                    $t("bill.howCounted")
                  }}
                </caption>
                <tbody>
                  <tr>
                    <th scope="row" class="py-0.5 text-start font-normal">{{ $t("bill.worth") }}</th>
                    <td class="num text-end">{{ points(line.available) }}</td>
                  </tr>
                  <tr v-for="f in line.factors.map(factor)" :key="f.text">
                    <th scope="row" class="py-0.5 pe-3 text-start font-normal">
                      {{ f.text }}
                    </th>
                    <td class="num text-end">× {{ f.value }}</td>
                  </tr>
                  <tr class="border-t border-ink/40 font-semibold">
                    <th scope="row" class="pt-1 text-start">{{ $t("bill.earned") }}</th>
                    <td class="num pt-1 text-end">{{ points(line.earned) }}</td>
                  </tr>
                </tbody>
              </table>
              <p v-if="line.monthsFound && line.requirement.years" class="mt-2 text-ink-soft">
                {{ $t("bill.months", { time: span(line.monthsFound) }) }}
              </p>
              <p v-if="line.others.length" class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span class="text-ink-soft">{{ $t("bill.also") }}</span>
                <button
                  v-for="(other, i) in line.others"
                  :key="i"
                  class="link min-h-9 max-sm:min-h-11 max-w-full truncate"
                  dir="auto"
                  @click="emit('look', other.at[0]!.line)"
                >
                  {{ view.document.lines[other.at[0]!.line]?.words.map((w) => w.text).join(" ") }}
                </button>
              </p>
            </template>
            <p v-else class="mt-2">{{ $t("bill.nothing") }}</p>
            <button
              v-if="fixOf(line)"
              class="link mt-2 min-h-11 font-semibold"
              @click="emit('fix', fixOf(line)!)"
            >
              {{
                fixOf(line)!.gain > 0
                  ? $t("bill.fixGain", { points: points(fixOf(line)!.gain) })
                  : $t("bill.fix")
              }}
            </button>
          </div>
        </li>
      </ul>
    </section>
    <div
      class="mt-1 flex items-baseline justify-between border-b-4 border-double border-ink pt-3 pb-2 font-semibold"
    >
      <span>{{ $t("bill.total") }}</span>
      <span class="num text-lg">{{ points(view.score.total) }} / 100.0</span>
    </div>
  </div>
</template>
