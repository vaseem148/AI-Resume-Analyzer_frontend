<script setup lang="ts">
definePageMeta({ middleware: "person" });
const route = useRoute("matches-id");
const id = String(route.params.id);
const { t } = useI18n();
const { error } = useWords();
const { show } = useNotice();
const localePath = useLocalePath();
const params = { params: { path: { id } } };
const { data: view, trouble, load } = useLoad(() => need(useApi().GET("/api/matches/{id}", params)));
useHead({ title: () => view.value?.ad.title ?? t("compare.title") });

async function remove() {
  try {
    await need(useApi().DELETE("/api/matches/{id}", params));
    await navigateTo(localePath("/cvs"));
    show(t("match.deleted"));
  } catch (problem) {
    show(error(problem), true);
  }
}
</script>

<template>
  <PageTrouble v-if="!view" :trouble="trouble" @again="load" />
  <MatchDesk
    v-else
    :view="view"
    :page-path="`/api/cvs/${view.cv.id}/page.pdf`"
    can-edit
    @update="view = $event"
  >
    <template #who>
      <NuxtLink :to="localePath(`/cvs/${view.cv.id}`)" class="link"
        ><bdi>{{ view.parsed.contact.name || view.cv.fileName }}</bdi></NuxtLink
      >
    </template>
    <template #below>
      <div class="mt-5 flex flex-wrap gap-2 border-t border-rule pt-4">
        <NuxtLink :to="localePath({ path: '/compare', query: { cv: view.cv.id } })" class="btn btn-line">{{
          $t("match.another")
        }}</NuxtLink>
        <button class="btn btn-bare text-missing-ink" @click="remove">
          <AppIcon name="bin" />{{ $t("match.delete") }}
        </button>
      </div>
    </template>
  </MatchDesk>
</template>
