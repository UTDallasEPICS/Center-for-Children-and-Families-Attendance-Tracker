<script setup lang="ts">
import { Calendar, CircleCheck, CircleX, Clock, Mail, Phone } from 'lucide-vue-next'
import type { AttendanceStatus, Worker } from '@app-types/attendance'

/**
 * The desktop Site Overview roster: one row per worker across six columns.
 *
 * `ListComponent` renders avatar rows with a label/sublabel stack and cannot
 * express columns, so this is a separate component rather than a variant.
 */
withDefaults(
  defineProps<{
    workers: Worker[]
    emptyMessage?: string
  }>(),
  { emptyMessage: 'No workers match this filter.' },
)

const emit = defineEmits<{
  (e: 'row-click', worker: Worker): void
}>()

/**
 * Whether the attendance view for the clicked row should be open.
 *
 * The attendance view itself lives outside this component (issue #165), so
 * the table only declares that it should open and leaves the rendering to
 * whatever the parent binds this to.
 */
const attendanceHistoryOpen = defineModel<boolean>('attendanceHistoryOpen', { default: false })

/** Name the row, then raise the flag. */
function activate(worker: Worker) {
  emit('row-click', worker)
  attendanceHistoryOpen.value = true
}

/** Lucide glyph for the STATUS column. */
function statusIcon(status: AttendanceStatus) {
  if (status === 'present') return CircleCheck
  if (status === 'late') return Clock
  if (status === 'calledOff') return CircleCheck
  return CircleX
}
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-gray-200 bg-white">
    <table class="w-full table-fixed border-collapse text-left">
      <thead>
        <tr
          class="border-b border-gray-200 text-xs uppercase"
          style="color: var(--color-text-sub-light);"
        >
          <th scope="col" class="w-[26%] px-4 py-3 font-normal">Name</th>
          <th scope="col" class="w-[16%] px-4 py-3 font-normal">Contact</th>
          <th scope="col" class="w-[22%] px-4 py-3 font-normal">Email</th>
          <th scope="col" class="w-[12%] px-4 py-3 font-normal">Attendance</th>
          <th scope="col" class="w-[16%] px-4 py-3 font-normal">Last attended</th>
          <th scope="col" class="w-[8%] px-4 py-3 font-normal">Status</th>
        </tr>
      </thead>

      <tbody>
        <tr v-if="workers.length === 0">
          <td
            colspan="6"
            class="px-4 py-8 text-center text-sm"
            style="color: var(--color-text-disabled);"
          >
            {{ emptyMessage }}
          </td>
        </tr>

        <tr
          v-for="worker in workers"
          v-else
          :key="worker.id"
          class="cursor-pointer border-b border-gray-100 transition-colors last:border-b-0 hover:bg-slate-50"
          tabindex="0"
          @click="activate(worker)"
          @keydown.enter="activate(worker)"
          @keydown.space.prevent="activate(worker)"
        >
          <!-- Name: avatar + check-in time. `checked-in` suppresses
               AvatarComponent's orange "needs check-in" ring. -->
          <td class="px-4 py-3">
            <div class="flex items-center gap-3">
              <AvatarComponent
                :initials="worker.initials"
                :bg-class="worker.avatarClass"
                size-class="w-8 h-8"
                text-class="text-xs"
                :checked-in="true"
              />
              <div class="flex min-w-0 flex-col">
                <span class="truncate text-sm" style="color: var(--color-text-main);">
                  {{ worker.name }}
                </span>
                <span class="truncate text-xs" style="color: var(--color-text-sub-light);">
                  {{ worker.checkInLabel }}
                </span>
              </div>
            </div>
          </td>

          <td class="px-4 py-3">
            <a
              :href="`tel:${worker.phone}`"
              class="flex items-center gap-2 text-sm text-blue-600 hover:underline"
              @click.stop
            >
              <Phone :size="14" class="shrink-0" />
              <span class="truncate">{{ worker.phone }}</span>
            </a>
          </td>

          <td class="px-4 py-3">
            <a
              :href="`mailto:${worker.email}`"
              class="flex items-center gap-2 text-sm text-blue-600 hover:underline"
              @click.stop
            >
              <Mail :size="14" class="shrink-0" style="color: var(--color-text-sub-light);" />
              <span class="truncate">{{ worker.email }}</span>
            </a>
          </td>

          <td class="px-4 py-3">
            <span
              class="inline-block rounded px-2 py-0.5 text-xs"
              :style="attendanceRateStyle(worker.attendancePercent)"
            >{{ worker.attendancePercent }}%</span>
          </td>

          <td class="px-4 py-3">
            <span
              class="flex items-center gap-2 text-sm"
              style="color: var(--color-text-sub-dark);"
            >
              <Calendar :size="14" class="shrink-0" style="color: var(--color-text-sub-light);" />
              <span class="truncate">{{ worker.lastAttended }}</span>
            </span>
          </td>

          <td class="px-4 py-3">
            <component
              :is="statusIcon(worker.status)"
              :size="18"
              :style="{ color: statusPresentation(worker.status).color }"
              :aria-label="statusLabel(worker.status)"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
