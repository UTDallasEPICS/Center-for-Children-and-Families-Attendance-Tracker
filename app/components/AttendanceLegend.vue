<script setup lang="ts">
/**
 * Colour key for `AttendanceStrip`'s detailed variant. Kept separate so the
 * strip can be embedded without a legend where space is tight.
 */
</script>

<template>
  <div class="flex flex-wrap items-center gap-4">
    <span
      v-for="status in ATTENDANCE_STATUSES"
      :key="status"
      class="flex items-center gap-1.5 text-xs"
      style="color: var(--color-text-sub-light);"
    >
      <span class="h-2 w-2 rounded-[2px]" :style="statusSwatchStyle(status)" />
      {{ statusLabel(status) }}
    </span>
  </div>
</template>
