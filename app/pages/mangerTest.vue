<script setup lang="ts">
interface AttendanceRecord {
  status?: string | null
  clock_in_time?: string | Date | null
  clock_out_time?: string | Date | null
  scheduled_day: {
    start_time: string | Date
    end_time?: string | Date
    site_ID?: string
  }
}

interface InternRecord {
  id?: string
  user_name?: string | null
  user_email?: string | null
  user_phone?: string | null
  attendance_history?: AttendanceRecord[]
}

type FilterItem = {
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


const locationItems = computed<FilterItem[]>(() => [
  { label: 'All sites', value: 'all' },
  ...(locations.value ?? []).map(l => ({
    label: l.location_name,
    value: l.id
  }))
])

const statuses: FilterItem[] = [
  { label: 'All workers', value: 'all' },
  { label: 'Present', value: 'present' },
  { label: 'Late', value: 'late' },
  { label: 'Called Off', value: 'called_off' },
  { label: 'Absent', value: 'absent' }
]

const selectedLocation = ref<FilterItem>(locationItems.value[0])
const selectedStatus = ref('all')
const searchQuery = ref('')

const siteId = computed(() => selectedLocation.value?.value ?? 'all')


const statusMeta: Record<string, { label: string, icon: string, class: string }> = {
  PRESENT: { label: 'Present', icon: 'i-lucide-circle-check', class: 'text-success' },
  LATE: { label: 'Late', icon: 'i-lucide-clock', class: 'text-warning' },
  CALLED_OFF: { label: 'Called Off', icon: 'i-lucide-circle-minus', class: 'text-callOff' },
  ABSENT: { label: 'Absent', icon: 'i-lucide-circle-x', class: 'text-error' },
  COVERING_SHIFT: { label: 'Covering Shift', icon: 'i-lucide-repeat', class: 'text-gray-600' },
  FUTURE_SHIFT: { label: 'Scheduled', icon: 'i-lucide-calendar-clock', class: 'text-gray-400' }
}

const avatarColors = [
  'bg-orange-500',
  'bg-blue-600',
  'bg-purple-600',
  'bg-teal-600',
  'bg-pink-600',
  'bg-indigo-600'
]


const buttonStyles = {
  solid:
    'bg-brand-green text-white hover:bg-brand-green/90 active:bg-brand-green/80 disabled:bg-brand-green aria-disabled:bg-brand-green focus-visible:outline-brand-green',
  outline:
    'text-brand-green ring-brand-green hover:bg-brand-green/10 active:bg-brand-green/10 focus-visible:ring-brand-green',
  link:
    'text-brand-green hover:text-brand-green/75 focus-visible:ring-brand-green'
}

const modalUi = {
  title: 'text-text-main font-semibold',
  description: 'text-text-sub-dark'
}

/* ---------- Helpers ---------- */

function toTime(value?: string | Date | null): number {
  if (!value) return Number.NaN
  return new Date(value).getTime()
}

function isToday(value?: string | Date | null): boolean {
  const time = toTime(value)
  return !Number.isNaN(time) && new Date(time).toDateString() === new Date().toDateString()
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
  return new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('')
}

function getAvatarColor(name: string): string {
  const hash = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return avatarColors[hash % avatarColors.length]
}

function getLastAttended(history: AttendanceRecord[]): Date | null {
  const times = history
    .map(a => toTime(a.clock_in_time))
    .filter(time => !Number.isNaN(time))

  return times.length ? new Date(Math.max(...times)) : null
}

function getCurrentShift(history: AttendanceRecord[], site: string): AttendanceRecord | undefined {
  const now = Date.now()

  const started = history
    .filter(a => site === 'all' || a.scheduled_day?.site_ID === site)
    .filter(a => toTime(a.scheduled_day?.start_time) <= now)
    .sort((a, b) => toTime(b.scheduled_day.start_time) - toTime(a.scheduled_day.start_time))

  const active = started.find(a => toTime(a.scheduled_day.end_time) > now)
  return active ?? started[0]
}

function getSubtitle(shift?: AttendanceRecord): string {
  if (!shift) return 'No shifts yet'

  const start = shift.scheduled_day.start_time
  const when = isToday(start)
    ? 'today'
    : `on ${new Date(start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`

  if (shift.clock_in_time) {
    const time = formatTime(shift.clock_in_time)
    return isToday(start) ? `${time} check-in` : `${time} check-in ${when}`
  }

  const meta = statusMeta[shift.status ?? '']
  return meta ? `${meta.label} ${when}` : '—'
}


const internList = computed(() => (interns.value ?? []) as unknown as InternRecord[])

const internsAtSite = computed(() => {
  if (siteId.value === 'all') return internList.value

  return internList.value.filter(intern =>
    (intern.attendance_history ?? []).some(
      a => a.scheduled_day?.site_ID === siteId.value
    )
  )
})

const searchedInterns = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return internsAtSite.value

  return internsAtSite.value.filter(intern =>
    intern.user_name?.toLowerCase().includes(query)
  )
})

const rows = computed(() =>
  searchedInterns.value.map((intern, index) => {
    const history = intern.attendance_history ?? []
    const name = intern.user_name ?? 'Unknown'

    const shift = getCurrentShift(history, siteId.value)
    const status = shift?.status ?? null

    return {
      key: intern.id ?? intern.user_email ?? `intern-${index}`,
      internId: intern.id ?? null,
      name,
      initials: getInitials(name),
      avatarColor: getAvatarColor(name),
      phone: intern.user_phone ?? null,
      email: intern.user_email ?? null,
      status,
      statusMeta: status ? statusMeta[status] ?? null : null,
      subtitle: getSubtitle(shift),
      lastAttended: getLastAttended(history)
    }
  })
)

const listedRows = computed(() => {
  const status = selectedStatus.value.toUpperCase()
  return status === 'ALL' ? rows.value : rows.value.filter(r => r.status === status)
})


const counts = computed(() => {
  const totals = { PRESENT: 0, LATE: 0, CALLED_OFF: 0, ABSENT: 0 }

  for (const row of listedRows.value) {
    if (row.status && row.status in totals) {
      totals[row.status as keyof typeof totals]++
    }
  }

  return totals
})

const statCards = computed(() => [
  { key: 'present', label: 'Present', value: counts.value.PRESENT, class: 'text-success' },
  { key: 'late', label: 'Late', value: counts.value.LATE, class: 'text-warning' },
  { key: 'calledOff', label: 'Called-Off', value: counts.value.CALLED_OFF, class: 'text-callOff' },
  { key: 'absent', label: 'Absent', value: counts.value.ABSENT, class: 'text-error' }
])


const showCode = ref(false)
const code = ref<string | null>(null)
const codeLoading = ref(false)
const codeError = ref<string | null>(null)

const CODE_LENGTH = 4

const codeDigits = computed(() =>
  code.value ? [...code.value].slice(0, CODE_LENGTH) : []
)

function hideCode() {
  showCode.value = false
  code.value = null
  codeError.value = null
}

async function toggleCode() {
  if (showCode.value) {
    hideCode()
    return
  }

  const requestedSite = siteId.value
  codeLoading.value = true
  codeError.value = null

  try {
    const result = await $fetch<string>(
      `/api/site/code/${encodeURIComponent(requestedSite)}`,
      { responseType: 'text' }
    )

    if (requestedSite !== siteId.value) return

    code.value = result.trim()
    showCode.value = true
  } catch (err) {
    const e = err as { data?: { statusMessage?: string }, statusMessage?: string }
    codeError.value = e.data?.statusMessage ?? e.statusMessage ?? 'The check-in code could not be loaded.'
  } finally {
    codeLoading.value = false
  }
}

watch(selectedLocation, hideCode)


const confirmOpen = ref(false)
const selectedWorker = ref<{ id: string | null, name: string } | null>(null)

function openHistoryPrompt(row: { internId: string | null, name: string }) {
  selectedWorker.value = { id: row.internId, name: row.name }
  confirmOpen.value = true
}

async function viewHistory() {
  const worker = selectedWorker.value
  if (!worker) return

  confirmOpen.value = false
  await navigateTo({
    path: '/attendanceHistory',
    query: worker.id ? { internId: worker.id } : undefined
  })
}

const columns
  = 'grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.5fr)_96px_40px] items-center gap-2 px-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_minmax(0,1.7fr)_104px_56px] lg:gap-3 lg:px-4'

const controlUi = {
  base: 'text-sm lg:text-base'
}
</script>

<template>
  <div class="flex flex-col h-screen">
    <!-- Top search and filters -->
    <div class="h-20 shrink-0 flex items-center gap-3 px-4 lg:h-[120px] lg:gap-4 lg:px-6">
      <UInput
        v-model="searchQuery"
        icon="i-lucide-search"
        placeholder="Search workers..."
        size="xl"
        :ui="controlUi"
        class="flex-1"
      />

      <USelect
        v-model="selectedStatus"
        :items="statuses"
        value-key="value"
        label-key="label"
        size="xl"
        :ui="controlUi"
        class="w-36 lg:w-44"
      />

      <USelectMenu
        v-model="selectedLocation"
        :items="locationItems"
        :search-input="false"
        size="xl"
        :ui="controlUi"
        class="w-36 lg:w-44"
      />

      <span class="text-[11px] text-gray-500 whitespace-nowrap lg:text-xs">
        {{ listedRows.length }} {{ listedRows.length === 1 ? 'Worker' : 'Workers' }}
      </span>
    </div>

    <div class="flex flex-1 min-h-0 overflow-hidden">
      <!-- Left b-half: list of all users at specified location -->
      <div class="w-3/5 overflow-auto px-4 pb-4 lg:w-1/2 lg:px-6 lg:pb-6">
        <div class="min-w-[480px] rounded-lg border border-gray-200 bg-white lg:min-w-[560px]">
          <!-- Column headers -->
          <div
            :class="columns"
            class="sticky top-0 z-10 py-2 bg-white rounded-t-lg border-b border-gray-200 text-[10px] font-semibold uppercase tracking-wide text-gray-500 lg:py-3"
          >
            <span>Name</span>
            <span>Contact</span>
            <span>Email</span>
            <span>Last attended</span>
            <span>Status</span>
          </div>

          <div v-if="pending" class="p-4 text-xs text-gray-500 lg:p-6 lg:text-sm">
            Loading workers…
          </div>

          <div v-else-if="error" class="p-4 text-xs text-error lg:p-6 lg:text-sm">
            Workers could not be loaded.
            <UButton
              label="Try again"
              variant="link"
              :class="buttonStyles.link"
              @click="refresh()"
            />
          </div>

          <div v-else-if="!listedRows.length" class="p-4 text-xs text-gray-500 lg:p-6 lg:text-sm">
            No workers match these filters.
          </div>

          <template v-else>
            <div
              v-for="row in listedRows"
              :key="row.key"
              :class="columns"
              class="py-2.5 border-b border-gray-100 last:border-b-0 last:rounded-b-lg cursor-pointer hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 lg:py-3"
              role="button"
              tabindex="0"
              @click="openHistoryPrompt(row)"
              @keydown.enter="openHistoryPrompt(row)"
              @keydown.space.prevent="openHistoryPrompt(row)"
            >
              <!-- Name -->
              <div class="flex items-center gap-2 min-w-0 lg:gap-3">
                <div
                  :class="row.avatarColor"
                  class="size-7 shrink-0 rounded-full flex items-center justify-center text-[11px] font-semibold text-white lg:size-8 lg:text-xs"
                >
                  {{ row.initials }}
                </div>
                <div class="min-w-0">
                  <p class="text-xs font-medium text-gray-900 truncate lg:text-sm">
                    {{ row.name }}
                  </p>
                  <p class="text-[11px] text-gray-500 truncate lg:text-xs">
                    {{ row.subtitle }}
                  </p>
                </div>
              </div>

              <!-- Contact -->
              <a
                v-if="row.phone"
                :href="`tel:${row.phone}`"
                class="flex items-center gap-1 min-w-0 text-[11px] text-blue-600 lg:gap-1.5 lg:text-xs"
                @click.stop
                @keydown.stop
              >
                <UIcon name="i-lucide-phone" class="size-3 shrink-0 lg:size-3.5" />
                <span class="truncate">{{ row.phone }}</span>
              </a>
              <span v-else class="text-[11px] text-gray-400 lg:text-xs">—</span>

              <!-- Email -->
              <a
                v-if="row.email"
                :href="`mailto:${row.email}`"
                class="flex items-center gap-1 min-w-0 text-[11px] text-blue-600 lg:gap-1.5 lg:text-xs"
                @click.stop
                @keydown.stop
              >
                <UIcon name="i-lucide-mail" class="size-3 shrink-0 lg:size-3.5" />
                <span class="truncate">{{ row.email }}</span>
              </a>
              <span v-else class="text-[11px] text-gray-400 lg:text-xs">—</span>

              <!-- Last attended -->
              <div class="flex items-center gap-1 text-[11px] text-gray-500 lg:gap-1.5 lg:text-xs">
                <UIcon name="i-lucide-calendar" class="size-3 shrink-0 lg:size-3.5" />
                <span class="truncate">{{ row.lastAttended ? formatDate(row.lastAttended) : '—' }}</span>
              </div>

              <!-- Status -->
              <div>
                <UIcon
                  v-if="row.statusMeta"
                  :name="row.statusMeta.icon"
                  :class="row.statusMeta.class"
                  :title="row.statusMeta.label"
                  class="size-4 lg:size-5"
                />
                <span v-else class="text-[11px] text-gray-400 lg:text-xs">—</span>
              </div>
            </div>
          </template>
        </div>
      </div>

      <!-- Right b-half -->
      <div class="w-2/5 flex flex-col min-h-0 lg:w-1/2">
        <div class="h-1/2 px-4 flex items-center lg:px-10">
          <div class="grid grid-cols-2 gap-3 w-full max-w-md mx-auto lg:gap-6">
            <div
              v-for="card in statCards"
              :key="card.key"
              class="rounded-xl bg-white shadow-md py-3 text-center lg:py-5 lg:shadow-lg"
            >
              <p :class="card.class" class="text-3xl font-semibold leading-none lg:text-5xl">
                {{ card.value }}
              </p>
              <p class="mt-2 text-xs font-medium text-gray-900 lg:mt-3 lg:text-sm">
                {{ card.label }}
              </p>
            </div>
          </div>
        </div>

        <div class="h-1/2 px-4 flex flex-col gap-5 lg:px-10 lg:gap-8">
          <div class="w-full max-w-xl mx-auto flex flex-col gap-2">
            <UButton
              block
              size="xl"
              class="mt-4"
              :class="[buttonStyles.solid, 'text-sm lg:text-base']"
              :loading="codeLoading"
              :disabled="siteId === 'all'"
              :label="showCode ? 'Hide Daily Check-In Code' : 'Show Daily Check-In Code'"
              @click="toggleCode"
            />
            <p v-if="siteId === 'all'" class="text-xs text-gray-500 text-center">
              Select a site to show its check-in code.
            </p>
            <p v-else-if="codeError" class="text-xs text-error text-center lg:text-sm">
              {{ codeError }}
            </p>
          </div>

          <div v-if="showCode && codeDigits.length" class="flex justify-center gap-2 lg:gap-3">
            <div
              v-for="(digit, index) in codeDigits"
              :key="index"
              class="w-12 h-16 rounded-lg bg-white shadow-md flex items-center justify-center text-3xl text-gray-900 lg:w-16 lg:h-20 lg:text-4xl lg:shadow-lg"
            >
              {{ digit }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <UModal
      v-model:open="confirmOpen"
      title="View attendance history?"
      :description="`Would you like to see extended attendance information for ${selectedWorker?.name ?? 'this worker'}?`"
      :ui="modalUi"
      :close="{ class: 'text-text-sub-light hover:text-text-main' }"
    >
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton
            label="Cancel"
            variant="outline"
            :class="buttonStyles.outline"
            @click="confirmOpen = false"
          />
          <UButton
            label="View attendance history"
            :class="buttonStyles.solid"
            @click="viewHistory"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>