<script setup lang="ts">
/**
 * Intern Attendance pop-up (mobile view).
 *
 * Takes one intern and shows everything about them: name, role, attendance
 * rate, location, contact details, and a card per shift with check in,
 * check out and hours. Record shapes and the helpers below are the same ones
 * the worker attendance page uses.
 */

export interface AttendanceRecord {
  status?: string | null
  clock_in_time?: string | Date | null
  clock_out_time?: string | Date | null
  scheduled_day: {
    start_time: string | Date
    end_time?: string | Date
    site_ID?: string
  }
}

export interface InternRecord {
  id?: string
  user_name?: string | null
  user_email?: string | null
  user_phone?: string | null
  attendance_history?: AttendanceRecord[]
}

const props = defineProps<{
  intern: InternRecord | null
  /** Display name of the site the intern is being viewed from. */
  location?: string | null
  loading?: boolean
}>()

const open = defineModel<boolean>('open', { default: false })

/* ---------- Status ---------- */

const statusMeta: Record<string, { label: string, badge: string }> = {
  PRESENT: { label: 'Present', badge: 'bg-success/10 text-success' },
  LATE: { label: 'Late', badge: 'bg-warning/10 text-warning' },
  CALLED_OFF: { label: 'Called Off', badge: 'bg-callOff/10 text-callOff' },
  ABSENT: { label: 'Absent', badge: 'bg-error/10 text-error' },
  COVERING_SHIFT: { label: 'Covering Shift', badge: 'bg-gray-100 text-gray-600' }
}

/** Shifts that count as the intern showing up. */
const ATTENDED = ['PRESENT', 'LATE', 'COVERING_SHIFT']

/* ---------- Helpers ---------- */

function toTime(value?: string | Date | null): number {
  if (!value) return Number.NaN
  return new Date(value).getTime()
}

function formatDate(value?: string | Date | null): string {
  const time = toTime(value)
  if (Number.isNaN(time)) return '—'
  return new Date(time).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

function formatTime(value?: string | Date | null): string {
  const time = toTime(value)
  if (Number.isNaN(time)) return '—'
  return new Date(time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

/** Hours between clock in and clock out, to one decimal (`3.5`). */
function formatHours(start?: string | Date | null, end?: string | Date | null): string {
  const from = toTime(start)
  const to = toTime(end)
  if (Number.isNaN(from) || Number.isNaN(to) || to < from) return '—'
  return String(Math.round(((to - from) / 36e5) * 10) / 10)
}

/* ---------- View model ---------- */

/** Scheduled shifts that haven't happened yet aren't attendance history. */
const history = computed(() =>
  (props.intern?.attendance_history ?? []).filter(a => a.status !== 'FUTURE_SHIFT')
)

/** Newest first. */
const records = computed(() =>
  [...history.value]
    .sort((a, b) => (toTime(b.scheduled_day?.start_time) || 0) - (toTime(a.scheduled_day?.start_time) || 0))
    .map((a, index) => ({
      key: `${toTime(a.scheduled_day?.start_time)}-${index}`,
      date: formatDate(a.scheduled_day?.start_time),
      meta: a.status ? statusMeta[a.status] ?? null : null,
      checkIn: formatTime(a.clock_in_time),
      checkOut: formatTime(a.clock_out_time),
      hours: formatHours(a.clock_in_time, a.clock_out_time)
    }))
)

const attendanceRate = computed<number | null>(() => {
  const counted = history.value.filter(a => a.status)
  if (!counted.length) return null

  const attended = counted.filter(a => ATTENDED.includes(a.status as string)).length
  return Math.round((attended / counted.length) * 100)
})

const rateClass = computed(() => {
  const rate = attendanceRate.value
  if (rate === null) return 'text-gray-400'
  if (rate >= 90) return 'text-success'
  if (rate >= 75) return 'text-warning'
  return 'text-error'
})

const name = computed(() => props.intern?.user_name ?? 'Unknown')
</script>

<template>
  <UModal
    v-model:open="open"
    fullscreen
    title="Attendance"
    :description="`Attendance history for ${name}`"
    :close="false"
    :ui="{ header: 'sr-only', body: 'p-0 sm:p-0 bg-gray-50' }"
  >
    <template #body>
      <div class="min-h-full">
        <!-- Top bar -->
        <div class="sticky top-0 z-10 flex items-center justify-center border-b border-gray-200 bg-white px-4 py-3">
          <h2 class="text-sm font-medium text-gray-900">
            Attendance
          </h2>
          <UButton
            icon="i-lucide-x"
            variant="ghost"
            color="neutral"
            aria-label="Close"
            class="absolute right-2"
            @click="open = false"
          />
        </div>

        <!-- Intern details -->
        <section class="bg-white px-4 pb-4 pt-4 shadow-sm">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="truncate text-lg font-semibold text-gray-900">
                {{ name }}
              </p>
              <p class="text-sm text-gray-500">
                Intern
              </p>
            </div>
            <div class="shrink-0 text-right">
              <p :class="rateClass" class="text-sm font-semibold">
                {{ attendanceRate === null ? '—' : `${attendanceRate}%` }}
              </p>
              <p class="text-xs text-gray-500">
                Attendance
              </p>
            </div>
          </div>

          <div class="mt-4 flex items-center gap-2 text-sm text-gray-500">
            <UIcon name="i-lucide-map-pin" class="size-4 shrink-0" />
            <span class="truncate">{{ location || 'No location' }}</span>
          </div>

          <div class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <a
              v-if="intern?.user_email"
              :href="`mailto:${intern.user_email}`"
              class="flex min-w-0 items-center gap-2 text-blue-600"
            >
              <UIcon name="i-lucide-mail" class="size-4 shrink-0" />
              <span class="truncate">{{ intern.user_email }}</span>
            </a>
            <span v-else class="flex items-center gap-2 text-gray-400">
              <UIcon name="i-lucide-mail" class="size-4 shrink-0" />
              No email
            </span>

            <a
              v-if="intern?.user_phone"
              :href="`tel:${intern.user_phone}`"
              class="flex min-w-0 items-center gap-2 text-blue-600"
            >
              <UIcon name="i-lucide-phone" class="size-4 shrink-0" />
              <span class="truncate">{{ intern.user_phone }}</span>
            </a>
            <span v-else class="flex items-center gap-2 text-gray-400">
              <UIcon name="i-lucide-phone" class="size-4 shrink-0" />
              No phone
            </span>
          </div>
        </section>

        <!-- Shift history -->
        <div class="flex flex-col gap-3 p-4">
          <p v-if="loading" class="py-6 text-center text-sm text-gray-500">
            Loading attendance…
          </p>
          <p v-else-if="!intern" class="py-6 text-center text-sm text-gray-500">
            No attendance information was found for this worker.
          </p>
          <p v-else-if="!records.length" class="py-6 text-center text-sm text-gray-500">
            No attendance has been recorded yet.
          </p>

          <template v-else>
            <article
              v-for="record in records"
              :key="record.key"
              class="rounded-xl bg-white p-4 shadow-md"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 text-sm text-gray-600">
                  <UIcon name="i-lucide-calendar" class="size-4 shrink-0" />
                  <span>{{ record.date }}</span>
                </div>
                <span
                  v-if="record.meta"
                  :class="record.meta.badge"
                  class="rounded-full px-3 py-0.5 text-xs font-medium"
                >
                  {{ record.meta.label }}
                </span>
              </div>

              <dl class="mt-4 grid grid-cols-3 gap-2">
                <div>
                  <dt class="text-xs text-gray-500">
                    check in
                  </dt>
                  <dd class="mt-1 text-sm font-semibold text-gray-900">
                    {{ record.checkIn }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs text-gray-500">
                    check out
                  </dt>
                  <dd class="mt-1 text-sm font-semibold text-gray-900">
                    {{ record.checkOut }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs text-gray-500">
                    hours
                  </dt>
                  <dd class="mt-1 text-sm font-semibold text-gray-900">
                    {{ record.hours }}
                  </dd>
                </div>
              </dl>
            </article>
          </template>
        </div>
      </div>
    </template>
  </UModal>
</template>