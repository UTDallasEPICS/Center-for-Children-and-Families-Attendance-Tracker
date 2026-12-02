<script setup lang="ts">
import { CalendarDays, Mail, MapPin, Phone } from 'lucide-vue-next'
import type { Worker } from '@app-types/attendance'

/**
 * Full-screen mobile attendance sheet for one intern: profile header, contact
 * details, then a card per shift.
 *
 * The mobile counterpart of the `/siteManager/[id]` desktop detail page. It
 * dismisses rather than navigating, so it uses `FullScreenPopup`'s `close`
 * affordance (an X on the right).
 */
defineProps<{
  /** The intern to show. `null` renders nothing. */
  worker: Worker | null
}>()

const isOpen = defineModel<boolean>({ default: false })
</script>

<template>
  <FullScreenPopup v-model="isOpen" title="Attendance" close-icon="close">
    <div v-if="worker" class="flex flex-col">
      <!-- Profile header -->
      <div class="flex items-start justify-between gap-4 px-4 py-4">
        <div class="flex min-w-0 flex-col">
          <span class="truncate text-xl" style="color: var(--color-text-main);">
            {{ worker.name }}
          </span>
          <span class="text-xs" style="color: var(--color-text-sub-light);">
            {{ worker.role }}
          </span>
        </div>
        <div class="shrink-0 text-right">
          <div class="text-lg" style="color: var(--color-success);">
            {{ worker.attendancePercent }}%
          </div>
          <div class="text-xs" style="color: var(--color-text-sub-light);">
            Attendance
          </div>
        </div>
      </div>

      <!-- Contact details -->
      <div class="flex flex-col gap-3 border-b border-gray-200 px-4 pb-4">
        <span class="flex items-center gap-2 text-sm" style="color: var(--color-text-sub-light);">
          <MapPin :size="16" class="shrink-0" />
          <span class="truncate">{{ worker.location }}</span>
        </span>

        <div class="flex items-center gap-6">
          <a
            :href="`mailto:${worker.email}`"
            class="flex min-w-0 items-center gap-2 text-sm text-blue-600 hover:underline"
          >
            <Mail :size="16" class="shrink-0" style="color: var(--color-text-sub-light);" />
            Email
          </a>
          <a
            :href="`tel:${worker.phone}`"
            class="flex min-w-0 items-center gap-2 text-sm text-blue-600 hover:underline"
          >
            <Phone :size="16" class="shrink-0" style="color: var(--color-text-sub-light);" />
            Phone
          </a>
        </div>
      </div>

      <!-- Shift cards -->
      <div class="flex flex-col gap-3 px-4 py-4">
        <article
          v-for="shift in worker.shifts"
          :key="shift.date"
          class="rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm"
        >
          <div class="flex items-center justify-between gap-3">
            <span class="flex items-center gap-2 text-sm" style="color: var(--color-text-main);">
              <CalendarDays :size="16" style="color: var(--color-text-sub-light);" />
              {{ shift.date }}
            </span>
            <span
              class="shrink-0 rounded px-2 py-0.5 text-xs"
              :style="statusPillStyle(shift.status)"
            >{{ statusLabel(shift.status) }}</span>
          </div>

          <div class="mt-3 flex justify-between gap-2">
            <span class="flex flex-col gap-0.5">
              <span class="text-xs" style="color: var(--color-text-sub-light);">check in</span>
              <span class="text-sm" style="color: var(--color-text-main);">
                {{ shift.checkIn ?? '—' }}
              </span>
            </span>
            <span class="flex flex-col gap-0.5">
              <span class="text-xs" style="color: var(--color-text-sub-light);">check out</span>
              <span class="text-sm" style="color: var(--color-text-main);">
                {{ shift.checkOut ?? '—' }}
              </span>
            </span>
            <span class="flex flex-col gap-0.5">
              <span class="text-xs" style="color: var(--color-text-sub-light);">hours</span>
              <span class="text-sm" style="color: var(--color-text-main);">
                {{ shift.hours }}
              </span>
            </span>
          </div>

          <p
            v-if="shift.note"
            class="mt-2 text-xs"
            style="color: var(--color-text-sub-light);"
          >
            {{ shift.note }}
          </p>
        </article>
      </div>
    </div>
  </FullScreenPopup>
</template>
