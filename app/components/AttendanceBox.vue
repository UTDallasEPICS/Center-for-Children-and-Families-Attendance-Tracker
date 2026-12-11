<script setup lang="ts">
import type { AttendanceStatus } from '@app-types/attendance'

/**
 * Tinted attendance stat box used by the mobile Site Overview.
 *
 * Sibling to `StatTile`, which renders the same figures as a white card for
 * the desktop layouts. This box fills the width it is given so a row of four
 * fits any phone, rather than being pinned to a fixed pixel size.
 */
const props = defineProps({
  count: {
    type: Number,
    default: 0,
  },
  /** One of `Present`, `Late`, `CalledOff`, `Absent`. */
  attType: {
    type: String,
    default: 'Present',
  },
})

/** Map the legacy capitalised prop onto the shared status vocabulary. */
const STATUS_BY_ATT_TYPE: Record<string, AttendanceStatus> = {
  Present: 'present',
  Late: 'late',
  CalledOff: 'calledOff',
  Absent: 'absent',
}

const status = computed<AttendanceStatus>(
  () => STATUS_BY_ATT_TYPE[props.attType] ?? 'present',
)
</script>

<template>
  <div
    class="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-md px-1 py-3"
    :style="statusPillStyle(status)"
  >
    <span class="text-lg leading-none">{{ count }}</span>
    <span class="text-center text-xs leading-tight">{{ statusLabel(status) }}</span>
  </div>
</template>
