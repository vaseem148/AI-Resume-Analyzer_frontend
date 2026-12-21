<script setup lang="ts">
const session = useSession();
const localePath = useLocalePath();
const { t } = useI18n();
const { error } = useWords();
useHead({ title: () => t("register.title") });

const form = reactive({ name: "", email: "", password: "", role: "candidate" as "candidate" | "recruiter" });
const problem = ref<unknown>(null);
const busy = ref(false);
const fields = computed(() => (problem.value instanceof Problem ? problem.value.fields : {}));
/** As the API counts: characters that people see, not bytes. */
const length = computed(() => [...form.password.normalize("NFC")].length);

async function create() {
  if (length.value < 8 || length.value > 128) {
    problem.value = new Problem("password.length", 400, { password: "password.length" });
    return;
  }
  busy.value = true;
  problem.value = null;
  try {
    await session.enter("register", form);
    await navigateTo(localePath(form.role === "recruiter" ? "/hiring" : "/cvs"));
  } catch (caught) {
    problem.value = caught;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <form
    class="sheet mx-auto my-8 w-[calc(100%-2.5rem)] max-w-lg p-6 sm:p-8 md:my-14"
    novalidate
    @submit.prevent="create"
  >
    <h1 class="text-3xl">{{ $t("register.title") }}</h1>
    <p class="mt-2 text-ink-soft">{{ $t("register.text") }}</p>
    <fieldset class="mt-6">
      <legend class="text-sm font-medium">{{ $t("register.role") }}</legend>
      <div class="mt-1 grid gap-2 sm:grid-cols-2">
        <label
          v-for="role in ['candidate', 'recruiter'] as const"
          :key="role"
          class="flex min-h-12 cursor-pointer items-center gap-3 border-[1.5px] px-3 py-2"
          :class="form.role === role ? 'border-pen' : 'border-desk-edge'"
        >
          <input v-model="form.role" type="radio" name="role" :value="role" class="size-5 accent-pen" />
          {{ $t(`register.${role}`) }}
        </label>
      </div>
    </fieldset>
    <label class="mt-4 block">
      <span class="text-sm font-medium">{{ $t("form.name") }}</span>
      <input
        v-model="form.name"
        class="field mt-1"
        autocomplete="name"
        maxlength="80"
        dir="auto"
        :aria-invalid="!!fields.name"
      />
      <span v-if="fields.name" class="mt-1 block text-sm text-missing-ink">{{
        $t(`errors.${fields.name}`)
      }}</span>
    </label>
    <label class="mt-4 block">
      <span class="text-sm font-medium">{{ $t("form.email") }}</span>
      <input
        v-model="form.email"
        type="email"
        class="field mt-1"
        autocomplete="username"
        maxlength="254"
        dir="ltr"
        :aria-invalid="!!fields.email"
      />
      <span v-if="fields.email" class="mt-1 block text-sm text-missing-ink">{{
        $t(`errors.${fields.email}`)
      }}</span>
    </label>
    <label class="mt-4 block">
      <span class="text-sm font-medium">{{ $t("form.newPassword") }}</span>
      <input
        v-model="form.password"
        type="password"
        class="field mt-1"
        autocomplete="new-password"
        dir="ltr"
        :aria-invalid="!!fields.password"
      />
      <span class="mt-1 block text-sm" :class="fields.password ? 'text-missing-ink' : 'text-ink-soft'">{{
        $t(fields.password ? `errors.${fields.password}` : "register.passwordHint")
      }}</span>
    </label>
    <p v-if="problem && Object.keys(fields).length === 0" class="mt-3 text-missing-ink" role="alert">
      {{ error(problem) }}
    </p>
    <button class="btn btn-pen mt-6 w-full" :disabled="busy">{{ $t("register.create") }}</button>
    <p class="mt-4 text-[0.95rem]">
      {{ $t("register.have") }}
      <NuxtLink :to="localePath('/signin')" class="link">{{ $t("nav.signin") }}</NuxtLink>
    </p>
  </form>
</template>
