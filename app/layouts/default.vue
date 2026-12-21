<script setup lang="ts">
const session = useSession();
const localePath = useLocalePath();
const switchPath = useSwitchLocalePath();
const { show } = useNotice();
const { t, locale } = useI18n();
const { error } = useWords();
const route = useRoute();

const other = computed(() => (locale.value === "ar" ? "en" : "ar"));
const name = computed(() => {
  const { user } = session;
  if (user?.kind === "guest") return t("account.guest");
  return user?.kind === "visitor" ? t(`signin.${user.role}`) : (user?.name ?? "");
});
const home = computed(() => (session.user?.role === "recruiter" ? "/hiring" : "/cvs"));
const asking = ref<HTMLDialogElement>();
const open = ref(false);
watch(
  () => route.path,
  () => (open.value = false),
);

async function leave() {
  await session.leave();
  await navigateTo(localePath("/"));
}

async function deleteAccount() {
  try {
    await need(useApi().DELETE("/api/me"));
    asking.value?.close();
    session.clear();
    await navigateTo(localePath("/"));
    show(t("account.deleted"));
  } catch (problem) {
    show(error(problem), true);
  }
}
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <a
      href="#main"
      class="sr-only z-50 rounded bg-paper p-3 focus:not-sr-only focus:absolute focus:start-3 focus:top-3"
      >{{ $t("nav.skip") }}</a
    >
    <header class="flex h-16 shrink-0 items-center gap-1 px-4 sm:gap-2 sm:px-6 print:hidden">
      <NuxtLink
        :to="localePath('/')"
        class="me-3 grid min-h-11 place-items-center"
        :aria-label="$t('nav.start')"
      >
        <AppLogo />
      </NuxtLink>
      <ClientOnly>
        <NuxtLink v-if="session.user" :to="localePath(home)" class="btn btn-bare max-xs:px-2">{{
          $t(session.user.role === "recruiter" ? "nav.hiring" : "nav.cvs")
        }}</NuxtLink>
      </ClientOnly>
      <span class="flex-1" />
      <a :href="switchPath(other)" :lang="other" :hreflang="other" class="btn btn-bare">{{
        other === "ar" ? "العربية" : "English"
      }}</a>
      <ClientOnly>
        <NuxtLink v-if="!session.user" :to="localePath('/signin')" class="btn btn-line">{{
          $t("nav.signin")
        }}</NuxtLink>
        <div v-else class="relative" @keydown.esc="open = false">
          <button
            class="btn btn-bare max-w-52"
            :aria-expanded="open"
            aria-controls="account"
            @click="open = !open"
          >
            <span class="truncate max-sm:sr-only">{{ name }}</span>
            <span
              class="grid size-8 place-items-center rounded-full bg-paper font-semibold sm:hidden"
              aria-hidden="true"
              >{{ name.charAt(0) }}</span
            >
            <AppIcon name="down" :size="16" />
          </button>
          <div
            v-show="open"
            id="account"
            class="sheet absolute end-0 top-full z-40 mt-1 w-72 p-2 text-[0.95rem]"
          >
            <p v-if="session.user.expiresAt" class="px-3 py-2 text-sm text-ink-soft">
              {{ $t("account.visit") }}
            </p>
            <button class="btn btn-bare w-full justify-start" @click="leave">
              <AppIcon name="leave" />{{ $t("account.signout") }}
            </button>
            <button class="btn btn-bare w-full justify-start text-missing-ink" @click="asking?.showModal()">
              <AppIcon name="bin" />{{ $t("account.delete") }}
            </button>
          </div>
        </div>
      </ClientOnly>
    </header>
    <main id="main" class="flex flex-1 flex-col" tabindex="-1">
      <slot />
    </main>
    <dialog ref="asking" class="sheet m-auto max-w-md p-6 text-ink backdrop:bg-ink/40">
      <h2 class="text-2xl">{{ $t("account.deleteTitle") }}</h2>
      <p class="mt-3 text-ink-soft">{{ $t("account.deleteText") }}</p>
      <div class="mt-6 flex flex-wrap justify-end gap-2">
        <button class="btn btn-line" @click="asking?.close()">{{ $t("common.keep") }}</button>
        <button class="btn btn-pen" @click="deleteAccount">{{ $t("account.deleteNow") }}</button>
      </div>
    </dialog>
  </div>
</template>
