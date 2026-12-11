<script lang="ts">
import type { AttendanceStatus } from '@app-types/attendance'

export interface WorkerFilterOption {
  id: AttendanceStatus | 'all'
  label: string
}

/**
 * The filter's options are a fixed property of the control, not data, so they
 * live here with the filter rather than in a shared data module.
 *
 * Declared in a plain `<script>` block because `defineModel`'s default is
 * hoisted out of `setup()` and so cannot reference a `<script setup>` local.
 */
export const WORKER_FILTERS: WorkerFilterOption[] = [
  { id: 'all', label: 'All Workers' },
  { id: 'present', label: 'Present' },
  { id: 'late', label: 'Late' },
  { id: 'calledOff', label: 'Called Off' },
  { id: 'absent', label: 'Absent' },
]
</script>

<script setup lang="ts">
/** The roster's status filter. */
defineProps<{
  /** Passed through to `Dropdown`, e.g. `w-48` or `flex-1 min-w-0`. */
  widthClass?: string
}>()

const selected = defineModel<WorkerFilterOption>({ default: () => WORKER_FILTERS[0]! })
</script>

<template>
  <Dropdown v-model:current="selected" :items="WORKER_FILTERS" :width-class="widthClass" />
</template>
