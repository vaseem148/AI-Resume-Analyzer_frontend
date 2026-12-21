<script setup lang="ts">
const head = useLocaleHead({ seo: false });
useHead({
  titleTemplate: (title) => (title ? `${title} – Sira` : "Sira"),
  htmlAttrs: { lang: () => head.value.htmlAttrs?.lang, dir: () => head.value.htmlAttrs?.dir as "ltr" },
});
</script>

<template>
  <NuxtLoadingIndicator color="#2340c7" :height="3" />
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <AppNotice />
</template>
