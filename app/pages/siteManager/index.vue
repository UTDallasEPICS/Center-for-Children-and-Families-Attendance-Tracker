<script setup lang="ts">
import { computed, ref } from 'vue'
import { Calendar, Filter } from 'lucide-vue-next'
import type { RosterResponse, Site, Worker } from '@app-types/attendance'
import type { WorkerFilterOption } from '~/components/WorkerFilter.vue'

/**
 * Site Overview.
 *
 * One route, two layouts: the mobile stack below `md`, and the desktop
 * two-column view at `md` and up (matching Navbar's existing mobile/desktop
 * split). Both render the same roster, fetched from the database for the
 * current week.
 *
 * Sites are the one thing not read from the database — their source of truth
 * is REDCap and syncing it is unsolved — so `/api/site` serves the same
 * hardcoded branch list the participant check-in page uses.
 */

const { data: sites } = await useFetch<Site[]>('/api/site', { default: () => [] })

const selectedSiteId = ref(sites.value[0]?.id ?? '1')

const selectedSite = computed(
  () => sites.value.find(site => site.id === selectedSiteId.value) ?? sites.value[0],
)

const {
  data: roster,
  pending,
  error,
} = await useFetch<RosterResponse>(() => `/api/site/roster/${selectedSiteId.value}`, {
  watch: [selectedSiteId],
})

const selectedFilter = ref<WorkerFilterOption>({ id: 'all', label: 'All Workers' })
const searchQuery = ref('')

/** The site's roster, mapped from the API shape to the row view model. */
const siteWorkers = computed<Worker[]>(() => (roster.value?.workers ?? []).map(toWorker))

const visibleWorkers = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  return siteWorkers.value.filter((worker) => {
    const matchesFilter
      = selectedFilter.value.id === 'all' || worker.status === selectedFilter.value.id
    const matchesQuery
      = query === ''
        || worker.name.toLowerCase().includes(query)
        || worker.email.toLowerCase().includes(query)

    return matchesFilter && matchesQuery
  })
})

/** Counts come from the API, so they cover the site rather than the filter. */
const totals = computed(() => roster.value?.totals ?? { present: 0, late: 0, calledOff: 0, absent: 0 })

/** `1 worker` rather than `1 workers`. */
const workerCountLabel = computed(() =>
  visibleWorkers.value.length === 1 ? '1 worker' : `${visibleWorkers.value.length} workers`,
)

const today = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

const emptyMessage = computed(() => {
  if (pending.value) return 'Loading roster…'
  if (error.value) return 'Could not load this site’s roster.'
  if (siteWorkers.value.length === 0) return 'No shifts have been recorded at this site this week.'
  return 'No workers match this filter.'
})

// Attendance check-in is owned by another team member and is not part of this
// PR. Both rosters expose an `attendanceHistoryOpen` boolean saying the view
// should open; until that view exists, the page acknowledges it with a banner
// rather than navigating anywhere.
const attendanceHistoryOpen = ref(false)
const attendanceWorker = ref<Worker | null>(null)

/** `Dropdown` works in `{ id, label }` items, so map to and from the id. */
const siteItem = computed({
  get: () => selectedSite.value ?? { id: '1', label: '' },
  set: (item: Site) => { selectedSiteId.value = item.id },
})
</script>

<template>
  <div>
    <!-- Mobile layout -->
    <div class="md:hidden">
      <div class="flex justify-center px-4 py-3">
        <Dropdown v-model:current="siteItem" :items="sites" width-class="w-72" />
      </div>

      <div class="flex items-center gap-2 px-4" style="color: var(--color-text-sub-light);">
        <Calendar class="h-5 w-5 shrink-0" />
        <span class="truncate text-sm">{{ today }}</span>
      </div>

      <div class="px-4 pt-3">
        <CheckInCodeCard :site-id="selectedSiteId" />
      </div>

      <div class="flex gap-2 px-4 py-4">
        <AttendanceBox :count="totals.present" att-type="Present" />
        <AttendanceBox :count="totals.late" att-type="Late" />
        <AttendanceBox :count="totals.calledOff" att-type="CalledOff" />
        <AttendanceBox :count="totals.absent" att-type="Absent" />
      </div>

      <div class="px-4">
        <SearchBarComponent
          placeholder="Search workers..."
          @search="searchQuery = $event"
        />
      </div>

      <div
        class="flex items-center gap-3 px-4 py-4"
        style="color: var(--color-text-sub-light);"
      >
        <Filter class="h-4 w-4 shrink-0" />
        <WorkerFilter v-model="selectedFilter" width-class="flex-1 min-w-0" />
        <span class="shrink-0 text-sm">{{ workerCountLabel }}</span>
      </div>

      <WorkerAccordionList
        v-model:attendance-history-open="attendanceHistoryOpen"
        :workers="visibleWorkers"
        :empty-message="emptyMessage"
        @view-attendance="attendanceWorker = $event"
      />
    </div>

    <!-- Desktop layout -->
    <div class="mx-auto hidden w-full max-w-[1400px] gap-8 px-8 py-8 md:grid md:grid-cols-[minmax(0,1fr)_320px]">
      <!-- Roster -->
      <section class="flex min-w-0 flex-col gap-4">
        <div class="flex items-center gap-4">
          <div class="min-w-0 flex-1">
            <SearchBarComponent
              placeholder="Search workers..."
              @search="searchQuery = $event"
            />
          </div>
          <WorkerFilter v-model="selectedFilter" width-class="w-48" />
          <Dropdown v-model:current="siteItem" :items="sites" width-class="w-64" />
          <span class="whitespace-nowrap text-sm" style="color: var(--color-text-sub-light);">
            {{ workerCountLabel }}
          </span>
        </div>

        <WorkerTable
          v-model:attendance-history-open="attendanceHistoryOpen"
          :workers="visibleWorkers"
          :empty-message="emptyMessage"
          @row-click="attendanceWorker = $event"
        />
      </section>

      <!-- Right rail -->
      <aside class="flex flex-col gap-6">
        <div class="grid grid-cols-2 gap-4">
          <StatTile :count="totals.present" label="Present" tone="present" centered />
          <StatTile :count="totals.late" label="Late" tone="late" centered />
          <StatTile :count="totals.calledOff" label="Called-Off" tone="calledOff" centered />
          <StatTile :count="totals.absent" label="Absent" tone="absent" centered />
        </div>

        <CheckInCodeCard :site-id="selectedSiteId" />
      </aside>
    </div>

    <!-- Shared by every viewport: the stand-in for attendance check-in. -->
    <AttendanceHistoryPlaceholder
      v-model="attendanceHistoryOpen"
      :worker-name="attendanceWorker?.name"
    />
  </div>
</template>
