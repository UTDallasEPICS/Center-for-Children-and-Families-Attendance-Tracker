<script setup lang="ts">
import type {Participant} from '~/types/participants'


const items = [
  /*
    BRANCHES 
      1	Tuesday - Prairie Creek Branch Library (Pleasant Grove) - 10 am
      2	Wednesday - St. Mark's Smyth Pastoral Center in Plano - 10am
      3	Wednesday - For Oak Cliff - 6 pm
      4	Thursday - Vickery Meadow Success Center
      5	Saturday - UT Dallas Callier Center Richardson -10 am
      6	Saturday - For Oak Cliff - 10 am
      7	Saturday - UT Dallas Callier Center Richardson Mandarin -10 am
      8	Wednesday - Hampton Illinois Branch Library -10 am
      9	Friday - Bachman Lake Branch Library - 10 am
      10	Thursday - Vickery Meadow Success Center - Refugee program
  */
  { id: 1, label: 'Tue 10am Prairie Creek Branch Library (Pleasant Grove)' },
  { id: 2, label: 'Wed 10am St. Mark Smyth Pastoral Center in Plano' },
  { id: 3, label: 'Wed 6pm For Oak Cliff' },
  { id: 4, label: 'Thu Vickery Meadow Success Center' },
  { id: 5, label: 'Sat 10am UT Dallas Callier Center Richardson' },
  { id: 6, label: 'Sat 10am For Oak Cliff' },
  { id: 7, label: 'Sat 10am UT Dallas Callier Center Richardson Mandarin' },
  { id: 8, label: 'Wed 10am Hampton Illinois Branch Library' },
  { id: 9, label: 'Fri 10am Bachman Lake Branch Library' },
  { id: 10, label: 'Thu Vickery Meadow Success Center - Refugee Program - Sat 10am' },
]

const selectedItem = ref(items[0])
const semester = ref(4)   // TODO: make this dynamic 
const search = ref('')
const week = ref(4) //TODO: Make this dynamic  
const selectedChildId = ref<string | null>(null)

// Mobile-only flow: confirm modal -> full-screen form
const isMobile = ref(false)
const confirmOpen = ref(false)
const mobileFormOpen = ref(false)

const { data: participants, error, refresh } = await useFetch<Participant[]>('/api/attendance/checkInParticipants',{
    query: { semester, week, location: computed(() => selectedItem.value.id) },
    default: () => [],
  },
)

// Clear selection when switching libraries
watch(selectedItem, () => { selectedChildId.value = null })

const total = computed(() => participants.value.length)
const checked = computed(() => participants.value.filter((p: any) => p.checkedIn).length)
const percent = computed(() => (total.value ? (checked.value / total.value) * 100 : 0))

const toItem = (p: any): ListItem => ({
  id: p.id,
  label: p.name,
  sublabel: p.dob,
  initials: p.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase(),
  status: p.checkedIn ? 'green' : 'yellow',
  needsCheckIn: !p.checkedIn,
  action:{},
})

// Search by name or DOB
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  const all = participants.value.map(toItem)
  if (!q) return all
  return all.filter(i =>
    i.label.toLowerCase().includes(q) ||
    (i.sublabel ?? '').toLowerCase().includes(q),
  )
})

const needsList = computed(() => filtered.value.filter(i => i.needsCheckIn))
const checkedList = computed(() => filtered.value.filter(i => !i.needsCheckIn))

const selectedChild = computed(() =>
  participants.value.find((p: any) => p.id === selectedChildId.value) ?? null,
)

// Track the md breakpoint (768px) so the mobile flow only runs below it
let mq: MediaQueryList
const syncMq = () => {
  isMobile.value = !mq.matches
  if (!isMobile.value) { confirmOpen.value = false; mobileFormOpen.value = false }
}

//Might not be needed bc form submission refreshes list
let timer: ReturnType<typeof setInterval>
onMounted(() => {
  mq = window.matchMedia('(min-width: 768px)')
  syncMq()
  mq.addEventListener('change', syncMq)
  timer = setInterval(refresh, 15000)
})
onUnmounted(() => {
  clearInterval(timer)
  mq?.removeEventListener('change', syncMq)
})

function onSelect(value: unknown) {
  const id = typeof value === 'object' && value !== null ? (value as any).id : value
  selectedChildId.value = id == null ? null : String(id)
  if (isMobile.value && selectedChildId.value) confirmOpen.value = true
}

function startCheckIn() {
  confirmOpen.value = false
  mobileFormOpen.value = true
}

function cancelMobile() {
  confirmOpen.value = false
  mobileFormOpen.value = false
  selectedChildId.value = null
}

function onSaved() {
  refresh()
  if (isMobile.value) cancelMobile()
}
</script>

<template>
  <div class="px-4 md:px-8 pt-4 flex flex-col lg:h-[calc(100vh-64px)]">
    <!-- Progress Bar -->
    <div class="text-[#737373] text-sm">
      <span class="text-4xl text-brand-orange">{{ checked }}</span>
      of {{ total }} checked in
    </div>
    <div class="mt-1">
      <ProgressBar :value="checked" :max="total" :percent="percent" />
    </div>

    <!-- Header -> Week/Search Bar -->
    <div class="flex flex-wrap items-center gap-4 mt-6">
      <span class="text-[#737373] text-lg font-medium shrink-0">Week {{ week }}</span>
      <SearchBarComponent v-model="search" class="w-full order-last lg:order-none lg:w-72" />
      <div class="w-full min-w-0 sm:w-auto sm:ml-auto">
        <Dropdown v-model:current="selectedItem" :items="items" width-class="w-full sm:w-72" />
      </div>
    </div>

    <p v-if="error" class="text-red-500 mt-4">Couldn't load participants.</p>


    <!-- Three columns -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-8 flex-1 min-h-0 mt-8">
      <!-- Needs check-in -->
      <section class="min-w-0 md:pr-6 md:border-r border-neutral-300 lg:overflow-y-auto">
        <h2 class="text-[#737373] text-lg font-medium uppercase flex items-center gap-2 pb-2 border-b border-neutral-200">
          Needs Check-In
          <span class="w-1 h-1 bg-neutral-300 rounded-full" />
          {{ needsList.length }}
        </h2>
        <ListComponent
          :groups="[{ title: '', items: needsList }]"
          :selected-id="selectedChildId"
          @item-click= "onSelect"
        />
      </section>

      <!-- Checked in -->
      <section class="min-w-0 md:pl-6 lg:pr-6 lg:border-r border-neutral-300 lg:overflow-y-auto">
        <h2 class="text-[#737373] text-lg font-medium uppercase flex items-center gap-2 pb-2 border-b border-neutral-200">
          Checked In
          <span class="w-1 h-1 bg-neutral-300 rounded-full" />
          {{ checkedList.length }}
        </h2>
        <ListComponent
          :groups="[{ title: '', items: checkedList }]"
          :selected-id="selectedChildId"
          @item-click= "onSelect"
        />
      </section>

      <!-- Selected child form for only tablet + desktop -->
      <section class="hidden md:block min-w-0 md:col-span-2 lg:col-span-1 lg:pl-6 lg:overflow-y-auto border-t border-neutral-300 pt-6 lg:border-t-0 lg:pt-0">
        <template v-if="selectedChild && !isMobile">
          <h2 class="text-[#737373] text-lg font-medium mb-3">
            Selected: {{ selectedChild.name }}
          </h2>
          <WeeklyCheckInForm :participant="selectedChild" @saved="onSaved" />
        </template>
        <p v-else class="text-neutral-400 mt-10 text-center">
          Select a child to check in
        </p>
      </section>
    </div>

    <!-- Mobile: Participant -->
    <div
      v-if="confirmOpen && selectedChild"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6 md:hidden"
      @click.self="cancelMobile"
    >
      <div class="w-full max-w-xs rounded-2xl bg-white p-6 text-center shadow-xl">
        <h2 class="text-base font-medium text-neutral-900">Is this the right participant?</h2>
        <p class="mt-3 text-xs text-neutral-600">Name: {{ selectedChild.name }}</p>
        <p class="text-xs text-neutral-600">DOB: {{ selectedChild.dob }}</p>
        <button
          type="button"
          class="mt-5 w-full rounded-md bg-brand-orange py-2.5 font-medium text-white"
          @click="startCheckIn"
        >
          Start Check-in
        </button>
      </div>
    </div>

    <!-- Mobile form -->
    <div v-if="mobileFormOpen && selectedChild" class="fixed inset-0 z-50 flex flex-col bg-white md:hidden">
      <header class="relative flex items-center justify-center border-b border-neutral-200 px-4 py-3">
        <button type="button" class="absolute left-4" aria-label="Back" @click="cancelMobile">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <h2 class="text-sm font-medium text-neutral-900">Participant Check-in</h2>
      </header>
      <div class="flex-1 overflow-y-auto px-4 py-6">
        <WeeklyCheckInForm
          :participant="selectedChild"
          submit-label="Complete Participant Check-in"
          @saved="onSaved"
        />
      </div>
    </div>
  </div>
</template>