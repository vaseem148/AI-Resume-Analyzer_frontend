<script setup lang="ts">
import type { AdView, Requirement, SkillName } from "~/api/types";

/** What the advertisement was understood to ask for, to be corrected before anything is counted. */
const { ad } = defineProps<{ ad: AdView }>();
const list = defineModel<Requirement[]>({ required: true });
const { requirement, detail } = useWords();
const names = ref<Record<string, SkillName>>({ ...ad.skills });
const wanted = ref("");
const found = ref<Record<string, SkillName>>({});
const api = useApi();
const id = useId();

let timer: ReturnType<typeof setTimeout> | undefined;
watch(wanted, (q) => {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    found.value =
      q.trim().length < 2
        ? {}
        : await need(api.GET("/api/skills", { params: { query: { q } } })).catch(() => ({}));
  }, 200);
});
onBeforeUnmount(() => clearTimeout(timer));

function change(at: number, part: Partial<Requirement>) {
  list.value = list.value.map((r, i) => (i === at ? { ...r, ...part } : r));
}
function add(skill: string | null, name: SkillName | null) {
  if (skill && name) names.value[skill] = name;
  const blank = {
    years: null,
    language: null,
    level: "unknown",
    degree: "none",
    fields: [],
    quote: "",
  } as const;
  list.value = [
    ...list.value,
    {
      ...blank,
      id: "",
      fields: [],
      kind: "skill",
      need: "must",
      skills: skill ? [skill] : [],
      terms: skill ? [] : [wanted.value.trim()],
    },
  ];
  wanted.value = "";
}
const canHaveYears = (r: Requirement) => r.kind === "skill" || r.kind === "experience";
</script>

<template>
  <div>
    <ul>
      <li
        v-for="(r, i) in list"
        :key="`${r.kind}-${r.skills.join()}-${r.terms.join()}-${r.language}`"
        class="flex flex-wrap items-center gap-x-1 gap-y-1 border-b border-rule py-1.5"
      >
        <div class="min-w-0 flex-1 basis-40 pe-2">
          <bdi class="font-medium">{{ requirement(r, names) }}</bdi>
          <bdi v-if="r.kind === 'language' && detail(r)" class="ms-2 text-ink-soft">{{ detail(r) }}</bdi>
          <span v-if="r.quote" dir="auto" class="block truncate text-sm text-ink-soft" :title="r.quote">{{
            r.quote
          }}</span>
        </div>
        <div v-if="canHaveYears(r)" class="-ms-3 flex items-center sm:ms-0">
          <button
            class="grid size-11 place-items-center disabled:opacity-30"
            :disabled="!r.years || (r.kind === 'experience' && r.years === 1)"
            :aria-label="$t('ad.fewer', { name: requirement(r, names) })"
            @click="change(i, { years: (r.years ?? 1) - 1 || null })"
          >
            <AppIcon name="minus" :size="16" />
          </button>
          <span class="num w-[3.75rem] text-center text-[0.925rem]" :class="{ 'text-ink-soft': !r.years }">{{
            r.years ? $t("requirement.years", { n: r.years }, r.years) : $t("ad.noYears")
          }}</span>
          <button
            class="grid size-11 place-items-center disabled:opacity-30"
            :disabled="r.years === 25"
            :aria-label="$t('ad.more', { name: requirement(r, names) })"
            @click="change(i, { years: (r.years ?? 0) + 1 })"
          >
            <AppIcon name="plus" :size="16" />
          </button>
        </div>
        <button
          class="btn min-w-[7.25rem] px-2 text-[0.925rem] shadow-[inset_0_0_0_1.5px_var(--color-desk-edge)] hover:shadow-[inset_0_0_0_1.5px_var(--color-pen)]"
          :class="r.need === 'must' ? 'bg-desk' : 'font-normal text-ink-soft'"
          :aria-label="$t('ad.toggle', { name: requirement(r, names), need: $t(`need.${r.need}`) })"
          @click="change(i, { need: r.need === 'must' ? 'nice' : 'must' })"
        >
          {{ $t(`need.${r.need}`) }}
        </button>
        <button
          class="grid size-11 place-items-center text-ink-soft hover:text-missing-ink"
          :aria-label="$t('ad.remove', { name: requirement(r, names) })"
          @click="list = list.filter((_, k) => k !== i)"
        >
          <AppIcon name="close" />
        </button>
      </li>
    </ul>
    <div class="relative mt-3 max-w-md">
      <label :for="id" class="text-sm font-medium">{{ $t("ad.add") }}</label>
      <input
        :id="id"
        v-model="wanted"
        class="field mt-1"
        autocomplete="off"
        maxlength="60"
        dir="auto"
        :placeholder="$t('ad.addHint')"
      />
      <ul
        v-if="wanted.trim().length > 1"
        class="sheet absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto py-1"
      >
        <li v-for="(name, skill) in found" :key="skill">
          <button class="w-full px-3 py-2.5 text-start hover:bg-desk" @click="add(String(skill), name)">
            {{ $i18n.locale === "ar" ? name.ar : name.en }}
            <span class="text-sm text-ink-soft">{{ $i18n.locale === "ar" ? name.en : name.ar }}</span>
          </button>
        </li>
        <li>
          <button class="w-full px-3 py-2.5 text-start hover:bg-desk" @click="add(null, null)">
            {{ $t("ad.addWord", { word: wanted.trim() }) }}
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>
