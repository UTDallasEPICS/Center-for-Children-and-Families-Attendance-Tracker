<script setup lang="ts">
interface AttendanceRow {
  id: string
  clock_in_time?: string | Date | null
  clock_out_time?: string | Date | null
  status?: string | null
  notes?: string | null
  scheduled_day: {
    date: string | Date
    start_time?: string | Date
    site_ID?: string
  }
  shift_request?: {
    notes?: string | null
  } | null
}

type LocationItem = {
  label: string
  value: string
}

const {
  data: interns,
  error,
  pending,
  refresh
} = await useFetch('/api/intern')

const {
  data: locations
} = await useFetch('/api/location')

const route = useRoute()
const { isInRange } = useDateRange()

const attendanceOpen = ref(false)
const isMobile = ref(false)
let mobileQuery: MediaQueryList | null = null

function onBreakpointChange(event: MediaQueryListEvent) {
  isMobile.value = event.matches

  if (!event.matches) attendanceOpen.value = false
}

onMounted(() => {
  mobileQuery = window.matchMedia('(max-width: 1023px)')
  isMobile.value = mobileQuery.matches
  mobileQuery.addEventListener('change', onBreakpointChange)

  if (selectedIntern.value && isMobile.value) attendanceOpen.value = true
})

onBeforeUnmount(() => {
  mobileQuery?.removeEventListener('change', onBreakpointChange)
})

const modalLocation = computed(() => {
  const selected = selectedLocation.value
  if (selected && selected.value !== 'all') return selected.label

  const siteId = selectedIntern.value?.attendance_history
    ?.find((a: any) => a.scheduled_day?.site_ID)?.scheduled_day?.site_ID

  return (locations.value ?? []).find(l => l.id === siteId)?.location_name ?? null
})

const locationItems = computed<LocationItem[]>(() => [
  { label: 'All locations', value: 'all' },
  ...(locations.value ?? []).map(l => ({
    label: l.location_name,
    value: l.id
  }))
])

// The worker passed from the attendance list (?internId=...) is selected right away
function findInternFromQuery() {
  const id = route.query.internId
  if (typeof id !== 'string') return null

  return (interns.value ?? []).find(intern => intern.id === id) ?? null
}

const selectedLocation = ref<LocationItem>(locationItems.value[0])
const searchQuery = ref('')
const selectedIntern = ref<any>(findInternFromQuery())
const selectedStatus = ref('all')


function selectIntern(intern: any) {
  selectedIntern.value = intern
  if (isMobile.value) attendanceOpen.value = true
}

// Follow the query if it changes while the page is open
watch(() => route.query.internId, () => {
  const found = findInternFromQuery()
  
  if (!found) return
  selectIntern(found)
})

const statuses = [
  { label: 'All', value: 'all' },
  { label: 'Present', value: 'present' },
  { label: 'Late', value: 'late' },
  { label: 'Called Off', value: 'called_off' },
  { label: 'Absent', value: 'absent' }
]

const statusMeta: Record<string, { label: string, class: string }> = {
  PRESENT: { label: 'Present', class: 'text-success bg-success-bg' },
  LATE: { label: 'Late', class: 'text-warning bg-warning-bg' },
  CALLED_OFF: { label: 'Called Off', class: 'text-callOff bg-callOff-bg' },
  ABSENT: { label: 'Absent', class: 'text-error bg-error-bg' },
  COVERING_SHIFT: { label: 'Covering Shift', class: 'text-gray-600 bg-gray-300' }
}

const internsAtSite = computed(() => {
  const list = interns.value ?? []
  const siteId = selectedLocation.value?.value

  if (!siteId || siteId === 'all') return list

  return list.filter(intern =>
    (intern.attendance_history ?? []).some(
      a => a.scheduled_day?.site_ID === siteId
    )
  )
})

const visibleInterns = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return internsAtSite.value

  return internsAtSite.value.filter(intern =>
    intern.user_name?.toLowerCase().includes(query)
  )
})

const sortedHistory = computed(() =>
  [...(selectedIntern.value?.attendance_history ?? [])].sort(
    (a, b) =>
      new Date(b.scheduled_day.start_time).getTime() -
      new Date(a.scheduled_day.start_time).getTime()
  )
)

const filteredHistory = computed(() => {
  const status = selectedStatus.value.toUpperCase()

  return status === 'ALL'
    ? sortedHistory.value
    : sortedHistory.value.filter(a => a.status === status)
})

const rangedHistory = computed(() =>
  (selectedIntern.value?.attendance_history ?? []).filter(a =>
    isInRange(a.scheduled_day.start_time)
  )
)

const stats = computed(() => {
  if (!selectedIntern.value) {
    return { present: '—', late: '—', calledOff: '—', absent: '—', hours: '—' }
  }

  const rows = rangedHistory.value
  const count = (status: string) => rows.filter(a => a.status === status).length
  const hours = rows.reduce((sum, a) => sum + hoursWorked(a), 0)

  return {
    total: rows.length,
    present: count('PRESENT'),
    late: count('LATE'),
    calledOff: count('CALLED_OFF'),
    absent: count('ABSENT'),
    hours: hours.toFixed(1)
  }
})

const initials = computed(() => {
  return selectedIntern.value.user_name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(name => name[0]?.toUpperCase())
    .join('')
})

function formatDate(value?: string | Date | null): string {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString()
}

function formatTime(value?: string | Date | null): string {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function formatHoursWorked(row: AttendanceRow): string {
  if (!row.clock_in_time || !row.clock_out_time) return '0 hrs'
  const start = new Date(row.clock_in_time).getTime()
  const end = new Date(row.clock_out_time).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return '—'

  const hours = (end - start) / (1000 * 60 * 60)
  return `${hours.toFixed(2)} hrs`
}

function getNotes(row: AttendanceRow): string | null {
  return row.notes?.trim() || row.shift_request?.notes?.trim() || null
}

function hoursWorked(row: AttendanceRow): number {
  if (!row.clock_in_time || !row.clock_out_time) return 0
  const start = new Date(row.clock_in_time).getTime()
  const end = new Date(row.clock_out_time).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0
  return (end - start) / (1000 * 60 * 60)
}
</script>

<template>
  <div class="flex h-screen w-full gap-0 overflow-hidden bg-neutral-100">
    <!-- LEFT SIDEBAR -->
    <div class="flex h-full w-[240px] shrink-0 flex-col bg-white lg:w-[315px]">
      <!-- Sidebar Header -->
      <div class="flex flex-col gap-2 shrink-0 p-2 lg:p-[10.8px]">
        <div>
          <Dropdown
            v-model:current="selectedLocation"
            :items="locationItems"
            width-class="w-[150px] lg:w-[180px]"
            place-holder="Select a location..."
          />
        </div>

        <SearchBarComponent
          v-model="searchQuery"
          placeholder="Search by name..."
        />

        <p class="text-[11px] text-[#737373] lg:text-[12.6px]">
          Worker count: {{ internsAtSite.length }}
        </p>
      </div>

      <!-- Intern List -->
      <div class="flex-1 overflow-y-auto">
        <p v-if="error" class="p-[7.2px]">
          Couldn't load interns.
        </p>

        <button
          v-for="intern in visibleInterns"
          :key="intern.id"
          @click="selectIntern(intern)"
          class="w-full border-b px-1.5 py-0.5 text-left transition-colors lg:px-[7.2px] lg:py-[3.6px]"
          :class="selectedIntern?.id === intern.id
            ? 'bg-gray-200'
            : 'hover:bg-gray-300'"
        >
          <InternAttendanceCard :user="intern" />
        </button>
      </div>
    </div>

    <!-- RIGHT DASHBOARD -->
    <div class="flex h-full min-w-0 flex-1 flex-col gap-[3.6px] overflow-y-auto">
      <!-- Intern Info -->
      <div class="flex h-[72px] shrink-0 flex-row bg-white lg:h-[90px]">
        <div class="flex w-3/5 min-w-0 items-center p-2 lg:w-[40%] lg:p-[10.8px]">
          <template v-if="selectedIntern">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-200 text-base text-gray-900 lg:h-[54px] lg:w-[54px] lg:text-lg"
            >
              {{ initials }}
            </div>

            <div class="ml-2 min-w-0 lg:ml-[10.8px]">
             <p class="truncate text-sm font-semibold text-gray-900 lg:text-base">
                {{ selectedIntern.user_name }}
              </p>
              <a 
                :href="`mailto:${selectedIntern.user_email}`" 
                class="block truncate text-[11px] text-blue-600 hover:underline lg:text-[12.6px]"
              >
                {{ selectedIntern.user_email }}
              </a>
              <a 
                :href="`tel:${selectedIntern.user_phone}`" 
                class="block truncate text-[11px] text-blue-600 hover:underline  lg:text-[12.6px]"
              >
                {{ selectedIntern.user_phone }}
              </a>
            </div>
          </template>

          <p v-else class="text-sm lg:text-base">
            Select an intern
          </p>
        </div>
      </div>

      <!-- Attendance Statistics -->
      <div class="flex h-[56px] w-full shrink-0 flex-row gap-1.5 lg:h-[65px] lg:gap-[7.2px]">
        <div class="flex min-w-0 flex-1 flex-col items-start justify-center rounded-lg border bg-white p-1.5 lg:p-[7.2px]">
          <div class="text-sm font-semibold text-success lg:text-base">{{ stats.present }}</div>
          <div class="text-[10px] lg:text-[10.8px]">Present</div>
        </div>

        <div class="flex min-w-0 flex-1 flex-col items-start justify-center rounded-lg border bg-white p-1.5 lg:p-[7.2px]">
          <div class="text-sm font-semibold text-warning lg:text-base">{{ stats.late }}</div>
          <div class="text-[10px] lg:text-[10.8px]">Late</div>
        </div>

        <div class="flex min-w-0 flex-1 flex-col items-start justify-center rounded-lg border bg-white p-1.5 lg:p-[7.2px]">
          <div class="text-sm font-semibold text-callOff lg:text-base">{{ stats.calledOff }}</div>
          <div class="text-[10px] lg:text-[10.8px]">Called off</div>
        </div>

        <div class="flex min-w-0 flex-1 flex-col items-start justify-center rounded-lg border bg-white p-1.5 lg:p-[7.2px]">
          <div class="text-sm font-semibold text-error lg:text-base">{{ stats.absent }}</div>
          <div class="text-[10px] lg:text-[10.8px]">Absent</div>
        </div>

        <div class="flex min-w-0 flex-1 flex-col items-start justify-center rounded-lg border bg-white p-1.5 lg:p-[7.2px]">
          <div class="text-sm font-semibold lg:text-base">{{ stats.hours }}</div>
          <div class="text-[10px] lg:text-[10.8px]">Hours worked</div>
        </div>
      </div>

      <!-- Recent Shifts -->
      <div class="h-[100px] shrink-0 rounded bg-white border border-gray-400 lg:h-[112px]">
        <div class="flex h-6 items-center px-2 text-xs text-black lg:h-[27px] lg:px-[10.8px] lg:text-sm">
          Last 10 shifts
        </div>

        <div class="flex h-[74px] w-full items-center justify-center lg:h-[85px]">
          <p v-if="!selectedIntern" class="text-[11px] lg:text-[12.6px]">
            Select an intern to view shifts.
          </p>

          <template v-else>
            <div
              v-for="attendance in [...(selectedIntern?.attendance_history ?? [])]
                .sort((a, b) =>
                  new Date(b.scheduled_day.start_time).getTime() -
                  new Date(a.scheduled_day.start_time).getTime()
                )
                .slice(0, 10)
                .reverse()"
              :key="attendance.id"
              class="flex flex-1 flex-col items-center justify-center gap-1 border-r border-gray-400 lg:gap-[7.2px]"
            >
              <div
                class="flex h-7 w-9 items-center justify-center rounded text-center text-xs lg:h-[34px] lg:w-[43px] lg:text-base"
                :class="{
                  'text-success bg-success-bg': attendance.status === 'PRESENT',
                  'text-error bg-error-bg': attendance.status === 'ABSENT',
                  'text-callOff bg-callOff-bg': attendance.status === 'CALLED_OFF',
                  'text-warning bg-warning-bg': attendance.status === 'LATE',
                  'text-gray-600': attendance.status === 'COVERING_SHIFT',
                  'bg-gray-300': !['PRESENT', 'ABSENT', 'CALLED_OFF', 'LATE'].includes(attendance.status)
                }"
              >
                <p v-if="attendance.status === 'PRESENT'">P</p>
                <p v-else-if="attendance.status === 'ABSENT'">A</p>
                <p v-else-if="attendance.status === 'CALLED_OFF'">CO</p>
                <p v-else-if="attendance.status === 'LATE'">L</p>
                <p v-else-if="attendance.status === 'COVERING_SHIFT'">CS</p>
              </div>

              <span class="text-[10px] lg:text-[10.8px]">
                {{ new Date(attendance.scheduled_day.start_time).toLocaleDateString('en-US', {
                  month: 'numeric',
                  day: 'numeric'
                }) }}
              </span>
            </div>
          </template>
        </div>
      </div>

      <!-- Shift Log Section -->
      <div class="flex min-h-0 flex-1 flex-col bg-white">
        <div class="flex min-h-[44px] w-full shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 px-2 py-1 lg:h-[52px] lg:flex-nowrap lg:px-[10.8px] lg:py-0">
          <span class="text-sm lg:text-base">Shift Log</span>

          <div class="flex items-center gap-1.5 lg:gap-[14.4px]">
            <UButton
              v-for="status in statuses"
              :key="status.value"
              :label="status.label"
              color="neutral"
              variant="outline"
              class="rounded-full px-2 py-1 text-xs lg:px-2.5 lg:py-1.5 lg:text-sm"
              :class="selectedStatus === status.value
                ? '!bg-brand-green !text-white !border-brand-green'
                : ''"
              @click="selectedStatus = status.value"
            />
          </div>

          <div>
            <DateRangePicker />
          </div>
        </div>

        <!-- Single Scrollable Container for Header + Rows -->
        <div class="max-h-96 overflow-y-auto border rounded">
          <!-- Sticky Header inside the same scroll container -->
          <div
            class="sticky top-0 z-10 grid grid-cols-6 gap-2 px-2 py-1.5 bg-neutral-50 border-b text-[10px] font-medium text-gray-500 text-center lg:gap-[10.8px] lg:px-[10.8px] lg:py-[7.2px] lg:text-[10.8px]"
          >
            <div>Date</div>
            <div>Status</div>
            <div>Check In</div>
            <div>Check Out</div>
            <div>Hours</div>
            <div>Notes</div>
          </div>

          <!-- Rows -->
          <div>
            <div
              v-for="attendance in filteredHistory"
              :key="attendance.id"
              class="grid grid-cols-6 gap-2 px-2 py-1.5 border-b text-[11px] lg:gap-[10.8px] lg:px-[10.8px] lg:py-[7.2px] lg:text-[12.6px]"
            >
              <div class="text-center">{{ formatDate(attendance.scheduled_day.start_time) }}</div>
              <div class="text-center">
                <UBadge
                  v-if="attendance.status"
                  color="neutral"
                  variant="soft"
                  :class="[
                    statusMeta[attendance.status]?.class,
                    'px-1.5 py-0.5 text-[10px] lg:px-2 lg:py-1 lg:text-xs'
                  ]"
                >
                  {{ statusMeta[attendance.status]?.label ?? attendance.status }}
                </UBadge>
                <span v-else>—</span>
              </div>
              <div class="text-center">{{ formatTime(attendance.clock_in_time) }}</div>
              <div class="text-center">{{ formatTime(attendance.clock_out_time) }}</div>
              <div class="text-center">{{ formatHoursWorked(attendance) }}</div>
              <div>
                <span>{{ getNotes(attendance) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <AttendanceHistoryModal
      v-model:open="attendanceOpen"
      :intern="selectedIntern"
      :location="modalLocation"
      :loading="pending"
    />

  </div>
</template>