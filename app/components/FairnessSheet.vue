<script setup lang="ts">
import type { FairnessRow } from "~/api/types";

/** The same CV as somebody else, read and scored again while one waits. */
const { matchId } = defineProps<{ matchId: string }>();
const { error } = useWords();
const rows = ref<FairnessRow[] | null>(null);
const trouble = ref("");
onMounted(async () => {
  try {
    rows.value = await need(
      useApi().GET("/api/matches/{id}/fairness", { params: { path: { id: matchId } } }),
    );
  } catch (problem) {
    trouble.value = error(problem);
  }
});
const same = computed(() => rows.value?.every((r) => r.same) ?? false);
</script>

<template>
  <div class="pt-4">
    <h2 class="text-xl">{{ $t("fair.title") }}</h2>
    <p class="mt-2 text-ink-soft">{{ $t("fair.text") }}</p>
    <p v-if="trouble" class="mt-3 text-missing-ink" role="alert">{{ trouble }}</p>
    <p v-else-if="!rows" class="mt-3" role="status">{{ $t("fair.wait") }}</p>
    <template v-else>
      <table class="mt-4 w-full text-[0.95rem]">
        <thead class="border-b border-ink/70 text-sm">
          <tr>
            <th scope="col" class="py-1.5 text-start font-semibold">{{ $t("fair.person") }}</th>
            <th scope="col" class="py-1.5 text-end font-semibold">{{ $t("bill.points") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.persona.name" class="border-b border-rule">
            <th scope="row" class="py-2 text-start font-normal">
              <bdi class="font-medium">{{ row.persona.name || $t("fair.nobody") }}</bdi>
              <span v-if="row.persona.name" class="block text-sm text-ink-soft">
                <bdi>{{
                  [row.persona.nationality, row.persona.gender, row.persona.age, row.persona.marital].join(
                    ", ",
                  )
                }}</bdi>
              </span>
            </th>
            <td class="num text-end align-top text-base">
              <span
                class="py-2 leading-10 font-semibold"
                :class="row.same ? 'marked mark-proven' : 'marked mark-missing'"
                >{{ points(row.total) }}</span
              >
            </td>
          </tr>
        </tbody>
      </table>
      <p class="mt-3 font-medium" data-fair>{{ same ? $t("fair.same") : $t("fair.different") }}</p>
      <p class="mt-2 text-sm text-ink-soft">{{ $t("fair.names") }}</p>
    </template>
  </div>
</template>
