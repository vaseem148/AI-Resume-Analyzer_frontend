<script setup lang="ts">
import type { CheckedWording, EditRequest, MatchView } from "~/api/types";

/** Writes one line. While somebody types, the API says what is new in it and what it brings. */
const { matchId, line, kind, bullet, source, start } = defineProps<{
  matchId: string;
  line: number;
  kind: EditRequest["kind"];
  bullet: boolean;
  source: "own" | "fix";
  start: string;
}>();
const emit = defineEmits<{ saved: [view: MatchView]; cancel: [] }>();
const { fact, error } = useWords();
const api = useApi();

const text = ref(start);
const checked = ref<CheckedWording | null>(null);
const confirmed = ref<string[]>([]);
const trouble = ref("");
const busy = ref(false);
const field = ref<HTMLTextAreaElement>();
const id = useId();

const params = { params: { path: { id: matchId } } };
const ready = computed(
  () =>
    checked.value?.text === text.value.trim().replace(/\s+/g, " ") &&
    checked.value.facts.every((f) => confirmed.value.includes(f.text)),
);

let asked = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
async function check() {
  const mine = ++asked;
  if (text.value.trim().length < 2) {
    checked.value = null;
    return;
  }
  try {
    const answer = await need(
      api.POST("/api/matches/{id}/check", { ...params, body: { line, kind, bullet, text: text.value } }),
    );
    if (mine === asked) {
      checked.value = answer;
      trouble.value = "";
    }
  } catch (problem) {
    if (mine === asked) trouble.value = error(problem);
  }
}
watch(text, () => {
  clearTimeout(timer);
  timer = setTimeout(check, 350);
});
onMounted(() => {
  void check();
  field.value?.focus();
});
onBeforeUnmount(() => clearTimeout(timer));

async function save() {
  busy.value = true;
  try {
    emit(
      "saved",
      await need(
        api.POST("/api/matches/{id}/edits", {
          ...params,
          body: { line, kind, bullet, text: text.value, source, confirmed: confirmed.value },
        }),
      ),
    );
  } catch (problem) {
    trouble.value = error(problem);
    if (problem instanceof Problem && problem.facts.length > 0) await check();
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <form class="mt-3" @submit.prevent="save">
    <label :for="id" class="text-sm font-medium">{{ $t("editor.label") }}</label>
    <textarea
      :id="id"
      ref="field"
      v-model="text"
      class="field mt-1 min-h-20 resize-y"
      maxlength="400"
      dir="auto"
    />
    <fieldset v-if="checked && checked.facts.length > 0" class="mt-3">
      <legend class="font-medium">{{ $t("editor.new") }}</legend>
      <p class="text-[0.925rem] text-ink-soft">{{ $t("editor.newHint") }}</p>
      <label v-for="f in checked.facts" :key="f.kind + f.text" class="flex min-h-11 items-center gap-3">
        <input v-model="confirmed" type="checkbox" :value="f.text" class="size-5 accent-pen" />
        <span>{{ fact(f) }}</span>
      </label>
    </fieldset>
    <p v-else-if="checked" class="mt-2 text-[0.925rem]">
      <AppIcon name="check" :size="16" class="me-1 inline align-[-3px]" />{{ $t("editor.nothingNew") }}
    </p>
    <p v-if="trouble" class="mt-2 text-missing-ink" role="alert">{{ trouble }}</p>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button class="btn btn-pen" :disabled="!ready || busy">{{ $t("editor.save") }}</button>
      <button type="button" class="btn btn-bare" @click="emit('cancel')">{{ $t("common.cancel") }}</button>
      <GainText v-if="checked" :gain="checked.gain" class="ms-auto" />
    </div>
  </form>
</template>
