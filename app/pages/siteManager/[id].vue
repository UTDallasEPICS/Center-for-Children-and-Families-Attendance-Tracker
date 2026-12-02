<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, Repeat2 } from 'lucide-vue-next'
import type { AttendanceStatus, Worker } from '@app-types/attendance'

/**
 * Intern detail.
 *
 * Left: the site roster, with each worker's attendance strip and rate, the
 * current intern highlighted. Right: profile header, stat row, recent shifts,
 * and a filterable shift log. Reads the same mock fixtures as the overview.
 */

const route = useRoute()

const worker = computed(() => findWorker(route.params.id as string))

// The sidebar opens on the site this intern actually belongs to, not Site 1,
// so the highlighted row is always visible in the roster beside them.
const selectedSite = ref(
  SITES.find(site => site.id === worker.value?.siteId) ?? SITES[0]!,
)
const selectedSort = ref(SORT_OPTIONS[0]!)
const searchQuery = ref('')
const shiftFilter = ref<AttendanceStatus | 'all'>('all')

// Navigating between interns reuses this component, so follow the new intern.
watch(worker, (next) => {
  if (!next) return
  const site = SITES.find(candidate => candidate.id === next.siteId)
  if (site) selectedSite.value = site
})

const siteWorkers = computed(() =>
  WORKERS.filter(w => w.siteId === selectedSite.value?.id),
)

const sidebarWorkers = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  const list = siteWorkers.value.filter(
    w => query === '' || w.name.toLowerCase().includes(query),
  )

  return [...list].sort((a, b) => {
    if (selectedSort.value?.id === 'highest') return b.attendancePercent - a.attendancePercent
    if (selectedSort.value?.id === 'name') return a.name.localeCompare(b.name)
    return a.attendancePercent - b.attendancePercent
  })
})

const totals = computed(() => (worker.value ? workerTotals(worker.value) : null))

/** `1 worker` rather than `1 workers`. */
const workerCountLabel = computed(() =>
  sidebarWorkers.value.length === 1 ? '1 worker' : `${sidebarWorkers.value.length} workers`,
)

/** The design's "Last 11 shifts" window. */
const recentDays = computed(() => worker.value?.days.slice(-11) ?? [])

const shiftFilters = computed(() => [
  { id: 'all' as const, label: 'All' },
  ...ATTENDANCE_STATUSES.map(status => ({ id: status, label: statusLabel(status) })),
])

const visibleShifts = computed(() => {
  if (!worker.value) return []
  if (shiftFilter.value === 'all') return worker.value.shifts
  return worker.value.shifts.filter(shift => shift.status === shiftFilter.value)
})

function openWorker(target: Worker) {
  navigateTo(`/siteManager/${target.id}`)
}
</script>

<template>
  <div class="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-8">
    <!-- Unknown id -->
    <div
      v-if="!worker"
      class="rounded-xl border border-gray-200 bg-white px-6 py-12 text-center text-sm"
      style="color: var(--color-text-disabled);"
    >
      That intern could not be found.
      <NuxtLink to="/siteManager" class="underline" style="color: var(--color-brand-orange);">
        Back to the site overview
      </NuxtLink>
    </div>

    <div v-else class="grid gap-6 md:grid-cols-[280px_minmax(0,1fr)]">
      <!-- ------------------------------------------------------------ -->
      <!-- Sidebar roster                                                -->
      <!-- ------------------------------------------------------------ -->
      <aside class="flex flex-col gap-4 self-start rounded-xl border border-gray-200 bg-white p-4">
        <div class="flex gap-3">
          <label class="flex min-w-0 flex-1 flex-col gap-1">
            <span class="text-xs" style="color: var(--color-text-sub-light);">Site</span>
            <Dropdown v-model:current="selectedSite" :items="SITES" width-class="w-full" />
          </label>
          <label class="flex min-w-0 flex-1 flex-col gap-1">
            <span class="text-xs" style="color: var(--color-text-sub-light);">Sort by</span>
            <Dropdown v-model:current="selectedSort" :items="SORT_OPTIONS" width-class="w-full" />
          </label>
        </div>

        <SearchBarComponent placeholder="Search workers..." @search="searchQuery = $event" />

        <span class="text-xs" style="color: var(--color-text-sub-light);">
          {{ workerCountLabel }} · {{ REPORTING_RANGE }}
        </span>

        <ul class="flex flex-col">
          <li v-for="entry in sidebarWorkers" :key="entry.id">
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors"
              :class="entry.id === worker.id ? 'bg-orange-50' : 'hover:bg-slate-50'"
              :style="entry.id === worker.id
                ? 'box-shadow: inset 3px 0 0 var(--color-brand-orange);'
                : ''"
              :aria-current="entry.id === worker.id ? 'true' : undefined"
              @click="openWorker(entry)"
            >
              <AvatarComponent
                :initials="entry.initials"
                :bg-class="entry.avatarClass"
                size-class="w-8 h-8"
                text-class="text-xs"
                :checked-in="true"
              />
              <span class="flex min-w-0 flex-1 flex-col gap-1">
                <span class="truncate text-sm" style="color: var(--color-text-main);">
                  {{ entry.name }}
                </span>
                <AttendanceStrip :days="entry.days" variant="compact" />
              </span>
              <span class="shrink-0 text-xs" style="color: var(--color-text-sub-light);">
                {{ entry.attendancePercent }}%
              </span>
            </button>
          </li>
        </ul>
      </aside>

      <!-- ------------------------------------------------------------ -->
      <!-- Detail                                                        -->
      <!-- ------------------------------------------------------------ -->
      <div class="flex min-w-0 flex-col gap-4">
        <!-- Profile header -->
        <section class="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5">
          <AvatarComponent
            :initials="worker.initials"
            :bg-class="worker.avatarClass"
            size-class="w-14 h-14"
            text-class="text-lg"
            :checked-in="true"
          />

          <div class="flex min-w-0 flex-1 flex-col">
            <h1 class="truncate text-2xl" style="color: var(--color-text-main);">
              {{ worker.name }}
            </h1>
            <span class="text-sm" style="color: var(--color-text-sub-light);">
              {{ worker.role }}
            </span>
            <div class="mt-1 flex flex-wrap items-center gap-4 text-sm">
              <a :href="`mailto:${worker.email}`" class="text-blue-600 hover:underline">
                {{ worker.email }}
              </a>
              <a :href="`tel:${worker.phone}`" class="text-blue-600 hover:underline">
                {{ worker.phone }}
              </a>
            </div>
          </div>

          <div class="shrink-0 text-right">
            <div class="text-2xl" style="color: var(--color-text-main);">
              {{ worker.attendancePercent }}%
            </div>
            <div class="text-xs" style="color: var(--color-text-sub-light);">
              Attendance (range)
            </div>
          </div>
        </section>

        <!-- Stat row -->
        <section class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatTile :count="totals!.present" label="Present" tone="present" />
          <StatTile :count="totals!.late" label="Late" tone="late" />
          <StatTile :count="totals!.calledOff" label="Called off" tone="calledOff" />
          <StatTile :count="totals!.absent" label="Absent" tone="absent" />
          <StatTile :count="worker.hoursWorked" label="Hours worked" tone="neutral" />
        </section>

        <!-- Recent shifts -->
        <section class="rounded-xl border border-gray-200 bg-white p-5">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-base" style="color: var(--color-text-main);">
              Last {{ recentDays.length }} shifts
            </h2>
            <AttendanceLegend />
          </div>
          <AttendanceStrip :days="recentDays" variant="detailed" highlight-last />
        </section>

        <!-- Shift log -->
        <section class="rounded-xl border border-gray-200 bg-white p-5">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-base" style="color: var(--color-text-main);">Shift log</h2>

            <div class="flex items-center gap-3">
              <div class="flex items-center gap-1 rounded-full bg-gray-100 p-1">
                <button
                  v-for="option in shiftFilters"
                  :key="option.id"
                  type="button"
                  class="rounded-full px-3 py-1 text-xs transition-colors"
                  :class="shiftFilter === option.id
                    ? 'bg-gray-900 text-white'
                    : 'hover:bg-white'"
                  :style="shiftFilter === option.id ? '' : 'color: var(--color-text-sub-light);'"
                  :aria-pressed="shiftFilter === option.id"
                  @click="shiftFilter = option.id"
                >
                  {{ option.label }}
                </button>
              </div>

              <span
                class="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-xs"
                style="color: var(--color-text-sub-dark);"
              >
                {{ REPORTING_RANGE }}, 2026
                <ChevronDown :size="14" />
              </span>
            </div>
          </div>

          <table class="w-full table-fixed border-collapse text-left">
            <thead>
              <tr
                class="border-b border-gray-200 text-xs"
                style="color: var(--color-text-sub-light);"
              >
                <th scope="col" class="w-[18%] px-3 py-2 font-normal">date</th>
                <th scope="col" class="w-[13%] px-3 py-2 font-normal">status</th>
                <th scope="col" class="w-[13%] px-3 py-2 font-normal">check in</th>
                <th scope="col" class="w-[13%] px-3 py-2 font-normal">check out</th>
                <th scope="col" class="w-[10%] px-3 py-2 font-normal">hours</th>
                <th scope="col" class="w-[33%] px-3 py-2 font-normal">note</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="visibleShifts.length === 0">
                <td
                  colspan="6"
                  class="px-3 py-8 text-center text-sm"
                  style="color: var(--color-text-disabled);"
                >
                  No shifts match this filter.
                </td>
              </tr>
              <tr
                v-for="shift in visibleShifts"
                v-else
                :key="shift.date"
                class="border-b border-gray-100 last:border-b-0"
              >
                <td class="px-3 py-2 text-sm" style="color: var(--color-text-sub-dark);">
                  <span class="flex items-center gap-2">
                    <Repeat2 :size="14" style="color: var(--color-text-sub-light);" />
                    {{ shift.date }}
                  </span>
                </td>
                <td class="px-3 py-2">
                  <span
                    class="inline-block rounded px-2 py-0.5 text-xs"
                    :style="statusPillStyle(shift.status)"
                  >{{ statusLabel(shift.status) }}</span>
                </td>
                <td class="px-3 py-2 text-sm" style="color: var(--color-text-sub-dark);">
                  {{ shift.checkIn ?? '—' }}
                </td>
                <td class="px-3 py-2 text-sm" style="color: var(--color-text-sub-dark);">
                  {{ shift.checkOut ?? '—' }}
                </td>
                <td class="px-3 py-2 text-sm" style="color: var(--color-text-sub-dark);">
                  {{ shift.hours }}
                </td>
                <td
                  class="truncate px-3 py-2 text-sm"
                  style="color: var(--color-text-sub-light);"
                >
                  {{ shift.note ?? '' }}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  </div>
</template>
