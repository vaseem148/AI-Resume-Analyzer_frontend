<script setup lang="ts">
import type { NuxtError } from "#app";

const { error } = defineProps<{ error: NuxtError }>();
const localePath = useLocalePath();
const { locale } = useI18n();
const head = useLocaleHead({ seo: false });
useHead({ htmlAttrs: { lang: () => locale.value, dir: () => head.value.htmlAttrs?.dir } });
</script>

<template>
  <div class="grid min-h-dvh place-items-center p-6">
    <div class="sheet max-w-md p-8">
      <h1 class="text-3xl">
        <span class="marked mark-missing">{{ $t(error.status === 404 ? "lost.title" : "lost.broken") }}</span>
      </h1>
      <p class="mt-3 text-ink-soft">{{ $t(error.status === 404 ? "lost.text" : "errors.server.error") }}</p>
      <button class="btn btn-pen mt-6" @click="clearError({ redirect: localePath('/') })">
        {{ $t("lost.home") }}
      </button>
    </div>
  </div>
</template>
