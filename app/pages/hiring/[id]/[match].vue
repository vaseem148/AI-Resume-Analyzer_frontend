<script setup lang="ts">
definePageMeta({ middleware: "person" });
const route = useRoute("hiring-id-match");
const id = String(route.params.id);
const match = String(route.params.match);
const { t } = useI18n();
const localePath = useLocalePath();
const blind = useBlind();
const params = computed(() => ({ params: { path: { id, match }, query: { blind: blind.value } } }));
const {
  data: view,
  trouble,
  load,
} = useLoad(() => need(useApi().GET("/api/hirings/{id}/candidates/{match}", params.value)));
watch(blind, load);
const who = computed(
  () =>
    (view.value?.blind ? "" : view.value?.parsed.contact.name) ||
    t("hiring.applicant", { n: view.value?.cv.number ?? 0 }),
);
useHead({ title: () => (view.value ? who.value : t("hiring.title")) });
</script>

<template>
  <PageTrouble v-if="!view" :trouble="trouble" @again="load" />
  <MatchDesk
    v-else
    :view="view"
    :page-path="`/api/hirings/${id}/candidates/${match}/page.pdf?blind=${view.blind}`"
  >
    <template #above>
      <NuxtLink :to="localePath(`/hiring/${id}`)" class="link inline-flex min-h-11 items-center gap-1.5"
        ><AppIcon name="back" :size="16" />{{ $t("hiring.back") }}</NuxtLink
      >
    </template>
    <template #who
      ><bdi class="text-lg font-semibold text-ink" data-who>{{ who }}</bdi></template
    >
    <template #below><BlindSwitch v-model="blind" class="mt-5 border-t border-rule pt-4" /></template>
  </MatchDesk>
</template>
