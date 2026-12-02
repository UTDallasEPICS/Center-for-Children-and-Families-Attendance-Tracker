<script setup lang="ts">
import type { AttendanceDay } from '@app-types/attendance'

/**
 * A run of per-day attendance outcomes, in two renderings:
 *
 * - `compact`  — a dense row of small colour swatches, used under each name
 *                in the intern detail sidebar.
 * - `detailed` — a lettered, tinted badge per day with weekday and date
 *                beneath, used by the "Last N shifts" card.
 *
 * Colours come from `statusSwatchStyle` / `statusPillStyle` in
 * `app/utils/attendance.ts`, so every status reads the same across the app.
 */
withDefaults(
  defineProps<{
    /** Days to render, oldest first. */
    days: AttendanceDay[]
    variant?: 'compact' | 'detailed'
    /** Ring the final day, marking it as the most recent shift. */
    highlightLast?: boolean
  }>(),
  { variant: 'compact', highlightLast: false },
)
</script>

<template>
  <!-- Compact: a dense swatch strip. -->
  <div
    v-if="variant === 'compact'"
    class="flex gap-0.5"
    role="img"
    :aria-label="`Attendance for the last ${days.length} shifts`"
  >
    <span
      v-for="(day, index) in days"
      :key="`${day.date}-${index}`"
      class="h-2 w-2 rounded-[2px]"
      :style="statusSwatchStyle(day.status)"
      :title="`${day.weekday} ${day.date}: ${statusLabel(day.status)}`"
    />
  </div>

  <!-- Detailed: a labelled badge per day. -->
  <div v-else class="flex flex-wrap gap-3">
    <div
      v-for="(day, index) in days"
      :key="`${day.date}-${index}`"
      class="flex flex-1 flex-col items-center gap-2"
    >
      <span
        class="flex h-9 w-full min-w-9 items-center justify-center rounded-md text-sm"
        :style="statusPillStyle(day.status)"
        :class="highlightLast && index === days.length - 1 ? 'ring-2 ring-offset-1' : ''"
        :title="statusLabel(day.status)"
      >{{ statusPresentation(day.status).letter }}</span>
      <span class="text-xs leading-tight" style="color: var(--color-text-sub-light);">
        {{ day.weekday }}
      </span>
      <span class="-mt-1.5 text-xs leading-tight" style="color: var(--color-text-sub-light);">
        {{ day.date }}
      </span>
    </div>
  </div>
</template>
