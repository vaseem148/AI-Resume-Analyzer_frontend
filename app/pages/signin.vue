<script setup lang="ts">
const session = useSession();
const localePath = useLocalePath();
const route = useRoute();
const { t } = useI18n();
const { error } = useWords();
useHead({ title: () => t("signin.title") });

const email = ref("");
const password = ref("");
const trouble = ref("");
const busy = ref(false);

async function enter(body: { email: string; password: string }) {
  busy.value = true;
  trouble.value = "";
  try {
    await session.enter("login", body);
    const next = String(route.query.next ?? "");
    const home = session.user?.role === "recruiter" ? "/hiring" : "/cvs";
    // Only a path of this site, never the address of another one.
    await navigateTo(/^\/(?![/\\])/.test(next) ? next : localePath(home));
  } catch (problem) {
    trouble.value = error(problem);
  } finally {
    busy.value = false;
  }
}
const demo = (role: "candidate" | "recruiter") => enter({ email: `${role}@sira.demo`, password: "Demo@123" });
</script>

<template>
  <div class="mx-auto grid w-full max-w-4xl gap-10 px-5 py-8 md:grid-cols-2 md:py-16">
    <section>
      <h1 class="text-4xl">{{ $t("signin.title") }}</h1>
      <h2 class="mt-8 text-xl">{{ $t("signin.demo") }}</h2>
      <p class="mt-1 max-w-prose text-ink-soft">{{ $t("signin.demoText") }}</p>
      <div class="mt-4 grid gap-3">
        <button
          v-for="role in ['candidate', 'recruiter'] as const"
          :key="role"
          class="sheet group flex items-center gap-4 p-4 text-start hover:shadow-[var(--shadow-sheet),0_0_0_2px_var(--color-pen)]"
          :disabled="busy"
          @click="demo(role)"
        >
          <span class="min-w-0 flex-1">
            <span class="block text-lg font-semibold"
              ><span class="marked" :class="role === 'candidate' ? 'mark-proven' : 'mark-partly'">{{
                $t(`signin.${role}`)
              }}</span></span
            >
            <span class="block text-[0.95rem] text-ink-soft">{{ $t(`signin.${role}Text`) }}</span>
            <span
              class="mt-1 block text-sm text-ink-soft"
              dir="ltr"
              :class="{ 'text-end': $i18n.locale === 'ar' }"
              >{{ role }}@sira.demo, Demo@123</span
            >
          </span>
          <AppIcon name="next" class="text-pen" />
        </button>
      </div>
    </section>
    <form class="sheet self-start p-6 md:mt-[4.4rem]" @submit.prevent="enter({ email, password })">
      <h2 class="text-xl">{{ $t("signin.own") }}</h2>
      <label class="mt-4 block">
        <span class="text-sm font-medium">{{ $t("form.email") }}</span>
        <input
          v-model="email"
          type="email"
          class="field mt-1"
          autocomplete="username"
          required
          maxlength="254"
          dir="ltr"
        />
      </label>
      <label class="mt-4 block">
        <span class="text-sm font-medium">{{ $t("form.password") }}</span>
        <input
          v-model="password"
          type="password"
          class="field mt-1"
          autocomplete="current-password"
          required
          dir="ltr"
        />
      </label>
      <p v-if="trouble" class="mt-3 text-missing-ink" role="alert">{{ trouble }}</p>
      <button class="btn btn-pen mt-5 w-full" :disabled="busy">{{ $t("signin.enter") }}</button>
      <p class="mt-4 text-[0.95rem]">
        {{ $t("signin.none") }}
        <NuxtLink :to="localePath('/register')" class="link">{{ $t("signin.create") }}</NuxtLink>
      </p>
    </form>
  </div>
</template>
