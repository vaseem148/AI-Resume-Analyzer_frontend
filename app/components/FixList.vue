<script setup lang="ts">
import type { FixView, MatchView } from "~/api/types";

/** What would bring points, the most first. The points are counted by the API on a copy of the CV. */
const { view, open } = defineProps<{ view: MatchView; open: string | null }>();
const emit = defineEmits<{ open: [requirement: string | null]; saved: [view: MatchView] }>();
const { requirement, detail } = useWords();

function name(fix: FixView): string {
  const r = view.score.lines.find((l) => l.requirement.id === fix.requirement)?.requirement;
  return r ? requirement(r, view.skills) : "";
}
function wanted(fix: FixView): string {
  const r = view.score.lines.find((l) => l.requirement.id === fix.requirement)?.requirement;
  return r ? detail(r) : "";
}
</script>

<template>
  <div>
    <p v-if="view.fixes.length === 0" class="py-3">{{ $t("fix.none") }}</p>
    <ul>
      <li
        v-for="fix in view.fixes"
        :id="`fix-${fix.requirement}`"
        :key="fix.requirement"
        class="border-b border-rule py-3"
      >
        <div class="flex items-baseline justify-between gap-3">
          <h3 class="font-sans text-base font-semibold tracking-normal">
            {{ $t(`fix.${fix.code}.title`, { name: name(fix) }) }}
          </h3>
          <GainText v-if="fix.gain > 0" :gain="fix.gain" />
        </div>
        <p class="mt-1 text-[0.95rem] text-ink-soft">
          {{ $t(`fix.${fix.code}.text`, { name: name(fix), wanted: wanted(fix) }) }}
        </p>
        <template v-if="fix.edit">
          <WordingEditor
            v-if="open === fix.requirement"
            :key="fix.requirement"
            :match-id="view.id"
            :line="fix.edit.line"
            :kind="fix.edit.kind"
            :bullet="fix.edit.bullet"
            :start="fix.edit.text"
            source="fix"
            @saved="emit('saved', $event)"
            @cancel="emit('open', null)"
          />
          <button v-else class="btn btn-line mt-2" @click="emit('open', fix.requirement)">
            <AppIcon name="pen" />{{ $t("fix.write") }}
          </button>
        </template>
      </li>
    </ul>
  </div>
</template>
