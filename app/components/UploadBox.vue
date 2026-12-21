<script setup lang="ts">
/** Takes files by click or by drop. What is wrong with a file is said here before it is sent. */
const { many = false, busy = false } = defineProps<{ many?: boolean; busy?: boolean }>();
const emit = defineEmits<{ files: [files: File[]] }>();
const { t } = useI18n();
const { show } = useNotice();
const over = ref(false);
const input = ref<HTMLInputElement>();
const MAX = 4 * 1024 * 1024;

function take(list: FileList | null | undefined) {
  const files = [...(list ?? [])].slice(0, many ? 60 : 1);
  if (input.value) input.value.value = "";
  const large = files.find((f) => f.size > MAX);
  if (large) show(t("upload.large", { name: large.name }), true);
  const good = files.filter((f) => f.size <= MAX);
  if (good.length > 0) emit("files", good);
}
</script>

<template>
  <div
    class="relative border-2 border-dashed p-6 text-center transition-colors focus-within:border-pen hover:border-pen"
    :class="over ? 'border-pen bg-paper' : 'border-desk-edge bg-paper/50'"
    @dragover.prevent="over = true"
    @dragleave="over = false"
    @drop.prevent="
      over = false;
      take($event.dataTransfer?.files);
    "
  >
    <input
      ref="input"
      type="file"
      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      :multiple="many"
      :disabled="busy"
      class="absolute inset-0 size-full cursor-pointer opacity-0"
      :aria-label="$t(many ? 'upload.many' : 'upload.one')"
      @change="take(($event.target as HTMLInputElement).files)"
    />
    <AppIcon name="upload" :size="26" class="mx-auto text-pen" />
    <p class="mt-2 font-semibold">{{ busy ? $t("upload.busy") : $t(many ? "upload.many" : "upload.one") }}</p>
    <p class="mt-1 text-sm text-ink-soft">{{ $t("upload.hint") }}</p>
  </div>
</template>
