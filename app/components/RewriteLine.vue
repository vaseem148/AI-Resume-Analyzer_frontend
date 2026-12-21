<script setup lang="ts">
import type { MatchView, Suggestions } from "~/api/types";

/** Other wordings for one line. What the checker found new in them is shown and keeps them from being used. */
const { matchId, line, text } = defineProps<{ matchId: string; line: number; text: string }>();
const emit = defineEmits<{ saved: [view: MatchView]; cancel: [] }>();
const { fact, error } = useWords();
const api = useApi();

const answer = ref<Suggestions | null>(null);
const trouble = ref("");
const busy = ref(false);
const own = ref(false);
const params = computed(() => ({ params: { path: { id: matchId } } }));

async function ask() {
  answer.value = null;
  trouble.value = "";
  own.value = false;
  try {
    answer.value = await need(api.POST("/api/matches/{id}/suggest", { ...params.value, body: { line } }));
  } catch (problem) {
    trouble.value = error(problem);
  }
}
watch(() => line, ask, { immediate: true });

async function use(wording: string) {
  busy.value = true;
  try {
    const source = answer.value?.by === "claude" ? "claude" : "rules";
    const body = { line, kind: "replace", text: wording, bullet: false, source } as const;
    emit("saved", await need(api.POST("/api/matches/{id}/edits", { ...params.value, body })));
  } catch (problem) {
    trouble.value = error(problem);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="border-b border-ink/70 pb-4" :aria-label="$t('rewrite.title')">
    <div class="flex items-start gap-2">
      <blockquote class="flex-1 py-1 text-lg leading-snug" dir="auto">{{ text }}</blockquote>
      <button
        class="grid size-11 shrink-0 place-items-center"
        :aria-label="$t('common.close')"
        @click="emit('cancel')"
      >
        <AppIcon name="close" />
      </button>
    </div>
    <p v-if="trouble" class="mt-2 text-missing-ink" role="alert">{{ trouble }}</p>
    <p v-else-if="!answer" class="mt-2 text-ink-soft" role="status">{{ $t("rewrite.asking") }}</p>
    <template v-if="answer">
      <ul v-if="answer.tips.length" class="mt-1 list-disc ps-5 text-[0.95rem] text-ink-soft">
        <li v-for="tip in answer.tips" :key="tip">{{ $t(`tip.${tip}`) }}</li>
      </ul>
      <ul class="mt-3 grid gap-2">
        <li
          v-for="wording in answer.wordings"
          :key="wording.text"
          class="border border-rule p-3"
          data-wording
        >
          <p
            dir="auto"
            :class="{ 'text-ink-soft line-through decoration-missing-ink/60': wording.facts.length }"
          >
            {{ wording.text }}
          </p>
          <template v-if="wording.facts.length">
            <p class="mt-2 text-[0.95rem] font-medium text-missing-ink">{{ $t("rewrite.refused") }}</p>
            <ul class="text-[0.95rem]">
              <li v-for="f in wording.facts" :key="f.text">{{ fact(f) }}</li>
            </ul>
          </template>
          <div v-else class="mt-2 flex items-center justify-between gap-2">
            <button class="btn btn-line" :disabled="busy" @click="use(wording.text)">
              {{ $t("rewrite.use") }}
            </button>
            <GainText v-if="wording.gain" :gain="wording.gain" />
          </div>
        </li>
      </ul>
      <p v-if="answer.wordings.length === 0" class="mt-2">{{ $t("rewrite.none") }}</p>
      <p class="mt-2 text-sm text-ink-soft" data-by>
        {{
          answer.by === "claude" ? $t("rewrite.byClaude") : $t(`rewrite.byRules.${answer.reason ?? "failed"}`)
        }}
      </p>
      <WordingEditor
        v-if="own"
        :match-id="matchId"
        :line="line"
        kind="replace"
        :bullet="false"
        :start="answer.line"
        source="own"
        @saved="emit('saved', $event)"
        @cancel="own = false"
      />
      <button v-else class="btn btn-bare -ms-2 mt-1 text-pen" @click="own = true">
        <AppIcon name="pen" />{{ $t("rewrite.own") }}
      </button>
    </template>
  </section>
</template>
