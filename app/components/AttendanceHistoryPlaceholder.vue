<script setup lang="ts">
import { ArrowRight, X } from 'lucide-vue-next'

/**
 * Stand-in for the attendance check-in view, which is owned by another team
 * member and not part of this PR.
 *
 * The roster components expose an `attendanceHistoryOpen` boolean saying
 * whether the attendance view should be open (see issue #165). Nothing
 * renders that view yet, so this banner acknowledges the request instead.
 * When the real component lands, swap this out for it — the flag it binds to
 * does not change.
 */
defineProps<{
  /** Name of the intern whose attendance was requested. */
  workerName?: string | null
}>()

const isOpen = defineModel<boolean>({ default: false })
</script>

<template>
  <div
    v-if="isOpen"
    role="status"
    aria-live="polite"
    class="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-4"
  >
    <div
      class="flex w-full max-w-md items-center gap-3 rounded-xl px-4 py-3 text-white shadow-lg"
      style="background: var(--color-brand-green);"
    >
      <ArrowRight :size="18" class="shrink-0" />

      <span class="flex min-w-0 flex-1 flex-col">
        <span class="text-sm">Taking you to attendance check-in</span>
        <span v-if="workerName" class="truncate text-xs opacity-80">
          {{ workerName }} — that view is being built separately
        </span>
      </span>

      <button
        type="button"
        class="shrink-0 rounded p-1 transition hover:bg-white/15"
        aria-label="Dismiss"
        @click="isOpen = false"
      >
        <X :size="16" />
      </button>
    </div>
  </div>
</template>
