<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown, CircleCheck, CircleX, Clock } from 'lucide-vue-next'
import type { AttendanceStatus, Worker } from '@app-types/attendance'

/**
 * The mobile Site Overview roster: one row per worker, expanding in place to
 * show that worker's most recent shift.
 *
 * Distinct from `ListComponent` (which always leads with an avatar and cannot
 * render a panel beneath a row) and from `WorkerTable` (the desktop columns).
 */
defineProps<{
  workers: Worker[]
  emptyMessage?: string
}>()

const emit = defineEmits<{
  (e: 'view-attendance', worker: Worker): void
}>()

/**
 * Whether the attendance view for the tapped intern should be open.
 *
 * Per issue #165 the attendance view is not implemented here — the list only
 * exposes the flag and names the intern via `view-attendance`.
 */
const attendanceHistoryOpen = defineModel<boolean>('attendanceHistoryOpen', { default: false })

/** Name the intern, then raise the flag. */
function activate(worker: Worker) {
  emit('view-attendance', worker)
  attendanceHistoryOpen.value = true
}

/** Id of the row currently expanded, or `null` when all are collapsed. */
const expandedId = ref<string | null>(null)

function toggle(worker: Worker) {
  expandedId.value = expandedId.value === worker.id ? null : worker.id
}

/** Lucide glyph for the row's status, matching the desktop table. */
function statusIcon(status: AttendanceStatus) {
  if (status === 'present') return CircleCheck
  if (status === 'late') return Clock
  if (status === 'calledOff') return CircleCheck
  return CircleX
}
</script>

<template>
  <div class="flex w-full flex-col bg-white" role="list">
    <div
      v-if="workers.length === 0"
      class="px-4 py-8 text-center text-sm"
      style="color: var(--color-text-disabled);"
      role="listitem"
    >
      {{ emptyMessage || 'No workers match this filter.' }}
    </div>

    <div
      v-for="worker in workers"
      v-else
      :key="worker.id"
      class="border-b border-gray-100 last:border-b-0"
      role="listitem"
    >
      <!-- Summary row -->
      <button
        type="button"
        class="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
        :aria-expanded="expandedId === worker.id"
        :aria-label="`${worker.name}, ${statusLabel(worker.status)}`"
        @click="toggle(worker)"
      >
        <span class="flex min-w-0 flex-1 flex-col">
          <span class="truncate text-lg" style="color: var(--color-text-main);">
            {{ worker.name }}
          </span>
          <span class="truncate text-xs" style="color: var(--color-text-sub-light);">
            {{ worker.checkInLabel }}
          </span>
        </span>

        <span class="flex shrink-0 flex-col items-center gap-1">
          <component
            :is="statusIcon(worker.status)"
            :size="20"
            :style="{ color: statusPresentation(worker.status).color }"
          />
          <ChevronDown
            :size="18"
            class="transition-transform duration-200"
            :class="expandedId === worker.id ? 'rotate-180' : ''"
            style="color: var(--color-text-disabled);"
          />
        </span>
      </button>

      <!-- Expanded panel: the worker's most recent shift. -->
      <div v-if="expandedId === worker.id" class="px-4 pb-4">
        <div class="rounded-lg bg-slate-50 px-3 py-3">
          <div v-if="worker.shifts[0]" class="flex justify-between gap-2">
            <span class="flex flex-col gap-0.5">
              <span class="text-xs" style="color: var(--color-text-sub-light);">check in</span>
              <span class="text-sm" style="color: var(--color-text-main);">
                {{ worker.shifts[0].checkIn ?? '—' }}
              </span>
            </span>
            <span class="flex flex-col gap-0.5">
              <span class="text-xs" style="color: var(--color-text-sub-light);">check out</span>
              <span class="text-sm" style="color: var(--color-text-main);">
                {{ worker.shifts[0].checkOut ?? '—' }}
              </span>
            </span>
            <span class="flex flex-col gap-0.5">
              <span class="text-xs" style="color: var(--color-text-sub-light);">hours</span>
              <span class="text-sm" style="color: var(--color-text-main);">
                {{ worker.shifts[0].hours }}
              </span>
            </span>
          </div>

          <button
            type="button"
            class="mt-3 w-full rounded-lg py-2 text-sm text-white transition hover:opacity-90"
            style="background: var(--color-brand-green);"
            @click="activate(worker)"
          >
            View full attendance
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
