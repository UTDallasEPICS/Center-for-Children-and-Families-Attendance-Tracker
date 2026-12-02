<script setup lang="ts">
import type { StatTone } from '@app-types/attendance'

/**
 * A white stat card with a large coloured numeral over a muted label.
 *
 * Sibling to `AttendanceBox`, which renders the same figures as a fixed-size
 * tinted-background box for the mobile layout. This variant is used by the
 * desktop Site Overview right rail and the intern detail stat row, and it
 * sizes itself from its container rather than from hardcoded pixels.
 */
withDefaults(
  defineProps<{
    /** The figure to display. */
    count: number
    /** Caption beneath the figure, e.g. `Present`. */
    label: string
    /** Colour treatment for the numeral. `neutral` renders it as body text. */
    tone?: StatTone
    /** Centre the contents, as in the Site Overview 2x2 grid. */
    centered?: boolean
  }>(),
  { tone: 'neutral', centered: false },
)
</script>

<template>
  <div
    class="flex flex-col justify-center rounded-xl border border-gray-200 bg-white px-4 py-4 shadow-sm"
    :class="centered ? 'items-center text-center' : 'items-start'"
  >
    <span
      class="font-sans leading-none"
      :class="centered ? 'text-4xl' : 'text-2xl'"
      :style="{ color: toneColor(tone) }"
    >{{ count }}</span>
    <span
      class="mt-2 text-sm"
      style="color: var(--color-text-sub-light);"
    >{{ label }}</span>
  </div>
</template>
