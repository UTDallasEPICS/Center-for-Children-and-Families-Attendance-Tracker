<template>
  <div class="min-h-screen w-full bg-neutral-50">
    <div class="mx-auto w-full max-w-[800px] px-4 pb-10 pt-6 md:max-w-6xl md:px-8 md:pt-12">
      <h1 class="mb-3 text-center text-2xl font-medium text-neutral-900 md:hidden">Intern Home</h1>

      <div class="grid grid-cols-1 gap-y-4 md:grid-cols-2 md:items-end md:gap-x-8 md:gap-y-0 lg:gap-x-12">

        <!-- Mobile header (centered on small screens) -->
        <div class="min-w-0 text-center md:hidden">
          <div class="flex items-center justify-center gap-2">
            <AvatarComponent
              avatar-url="https://i.pravatar.cc/150?img=69"
              initials="JD"
              status="green"
              :checked-in="checkedIn"
            />
            <div class="relative flex h-10 items-center justify-center rounded-2xl bg-white px-4 text-xs text-neutral-900 shadow-sm">
              <div class="absolute -left-[5px] bottom-0 h-3 w-3 rounded-full bg-white"></div>
              {{ checkedIn ? 'Checked in' : 'Not checked in' }}
            </div>
          </div>

          <div class="mt-4 flex items-center justify-center gap-1.5 text-sm text-neutral-600">
            <span class="font-medium text-neutral-900">Next shift</span>
            <span class="h-1 w-1 rounded-full bg-neutral-400"></span>
            <span>{{ nextShift?.date ?? 'None scheduled' }}</span>
          </div>

          <div class="mt-1 flex justify-center text-[26px] font-medium text-neutral-900 sm:text-4xl">
            <span v-if="timePending" class="inline-block h-9 w-64 animate-pulse rounded bg-neutral-200"></span>
            <span v-else class="text-center">{{ !timeError && nextShift ? nextShift.time : 'No Upcoming Shift' }}</span>
          </div>
        </div>

        <!-- Shift cards + button -->
        <div class="flex min-w-0 flex-col items-center md:items-stretch">
          <div class="flex flex-col">
            <section class="hidden rounded-2xl border border-neutral-100 bg-white px-7 py-5 shadow-sm md:block md:min-h-[266px] md:w-full md:max-w-[512px]">
              <h2 class="mb-4 text-center text-[24px] font-medium leading-[1.4] text-neutral-900">
                Upcoming Shifts
              </h2>

              <div v-if="timePending" class="space-y-4">
                <div class="h-14 w-full animate-pulse rounded bg-neutral-100"></div>
                <div class="h-14 w-full animate-pulse rounded bg-neutral-100"></div>
              </div>

              <div v-else-if="shiftTime1.date || shiftTime2.date" class="space-y-4">
                <!-- Shift 1 (most recent / next shift in green) -->
                <div v-if="shiftTime1.date" class="text-[#00A651]">
                  <div class="flex items-center gap-3 text-[20px] font-semibold leading-snug">
                    <svg class="h-6 w-6 shrink-0 text-neutral-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                      <text x="12" y="18" text-anchor="middle" font-size="8" font-weight="600" fill="currentColor" stroke="none">1</text>
                    </svg>
                    <span>{{ shiftTime1.date }}</span>
                  </div>

                  <div class="mt-1.5 flex items-center gap-3 pl-9 text-[18px] font-normal">
                    <svg class="h-5 w-5 shrink-0 text-[#0B5D3B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                    <span>{{ shiftTime1.startTime }} &rarr; {{ shiftTime1.endTime }}</span>
                  </div>
                </div>

                <!-- Shift 2 (subsequent shift in dark/black) -->
                <div v-if="shiftTime2.date" class="text-[#111111]">
                  <div class="flex items-center gap-3 text-[20px] font-semibold leading-snug">
                    <svg class="h-6 w-6 shrink-0 text-neutral-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                      <text x="12" y="18" text-anchor="middle" font-size="8" font-weight="600" fill="currentColor" stroke="none">1</text>
                    </svg>
                    <span class="text-[#143D2B]">{{ shiftTime2.date }}</span>
                  </div>

                  <div class="mt-1.5 flex items-center gap-3 pl-9 text-[18px] font-normal text-[#111111]">
                    <svg class="h-5 w-5 shrink-0 text-[#0B5D3B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                    <span>{{ shiftTime2.startTime }} &rarr; {{ shiftTime2.endTime }}</span>
                  </div>
                </div>
              </div>

              <p v-else class="mt-8 text-center text-neutral-500">No upcoming shifts</p>
            </section>

            <section class="hidden rounded-lg border border-neutral-200 bg-white p-5 md:mt-[30px] md:block md:h-[187px] md:w-full md:max-w-[513px]">
              <h2 class="mb-4 text-center text-[24px] font-medium leading-[1.4] text-neutral-900">Current Shift</h2>
              <div class="flex min-h-[3rem] items-center gap-4 px-6">
                <svg class="h-6 w-6 shrink-0 text-neutral-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                <span v-if="timePending" class="inline-block h-7 w-48 animate-pulse rounded bg-neutral-200"></span>
                <span v-else class="text-xl font-medium text-neutral-900">
                  {{ currentShiftText }}
                </span>
              </div>
            </section>
          </div>

          <button
            :disabled="submitting"
            class="mx-auto flex h-11 w-full max-w-xs items-center justify-center rounded-lg bg-[#E87500] px-6 text-sm font-medium text-white transition-colors duration-300 hover:bg-[#cf6800] disabled:opacity-50
                   md:mx-0 md:mt-[34px] md:h-[87px] md:w-full md:max-w-[274px] md:self-center md:rounded-full md:px-0 md:text-[24px] md:leading-[1.4]"
            @click="openPopup"
          >
            {{ checkedIn ? 'Check out' : 'Check in' }}
          </button>

          <p v-if="checkError && !showPopup" class="mt-2 text-center text-sm text-red-500">
            {{ checkError }}
          </p>
        </div>

        <!-- Calendar: natural size on sm, bottom-aligned without stretching on md -->
    <!-- Calendar: aligned with top of boxes on md, natural size on sm -->
        <div class="min-w-0 md:self-start">
          <CalendarSection class="mx-auto" />
        </div>
      </div>
    </div>

    <!-- Check-in PIN Modal -->

<CheckInPinModal
      v-model="showPopup"
      :checked-in="checkedIn"
      @confirm="handleClick"
    />
  </div>
</template>
<script setup lang="ts">
interface Attendance {
  clock_in_time: string | null
  clock_out_time: string | null
}

interface Shift {
  id: string
  start_time: string
  end_time: string
  site_ID: string
  attendance?: Attendance[]
}

interface TimeEntries {
  shifts: Shift[]
}

// placeholder until BetterAuth is implemented
const internID = 'intern-seed-001'

const {
  data: timeEntries,
  pending: timePending,
  error: timeError,
  refresh
} = await useFetch<TimeEntries>(`/api/intern/time/${internID}`)

const firstShift = computed(() => timeEntries.value?.shifts?.[0] ?? null)
const secondShift = computed(() => timeEntries.value?.shifts?.[1] ?? null)
const firstShiftAttendance = computed(() => firstShift.value?.attendance?.[0] ?? null)

const checkedIn = computed(() => {
  const att = firstShiftAttendance.value
  return Boolean(att?.clock_in_time && !att?.clock_out_time)
})

const formatShift = (shift: Shift | null) => {
  if (!shift) return { date: null, startTime: null, endTime: null }

  const start = new Date(shift.start_time)
  const end = new Date(shift.end_time)

  return {
    date: start.toLocaleDateString('en-US'),
    startTime: start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s+/g, '').toLowerCase(),
    endTime: end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s+/g, '').toLowerCase()
  }
}

const shiftTime1 = computed(() => formatShift(firstShift.value))
const shiftTime2 = computed(() => formatShift(secondShift.value))

const nextShift = computed(() => {
  if (!shiftTime1.value.date) return null
  return {
    date: shiftTime1.value.date,
    time: `${shiftTime1.value.startTime} - ${shiftTime1.value.endTime}`
  }
})

const currentShiftText = computed(() => {
  if (!checkedIn.value || !firstShiftAttendance.value?.clock_in_time) {
    return 'Not currently clocked in'
  }
  const clockIn = new Date(firstShiftAttendance.value.clock_in_time).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  })
  return `Clocked in at ${clockIn}`
})

const showPopup = ref(false)
const checkError = ref<string | null>(null)
const submitting = ref(false)

const openPopup = () => {
  checkError.value = null

  if (checkedIn.value) {
    handleClick("")
    return
  }

  showPopup.value = true
}

const closePopup = () => {
  showPopup.value = false
  checkError.value = null
}

async function handleClick(pin: string) {

  if (submitting.value) {
    return
  }

  submitting.value = true
  checkError.value = null

  const isCheckingOut = checkedIn.value

  try {

    const response = await $fetch(`/api/intern/time/${internID}`, {
      method: 'POST',
      body: {
        check_in_code: pin,
        check_in_type: !isCheckingOut
      }
    })

    closePopup()

    await refresh()
    await refreshNuxtData(`intern-schedule-${internID}`)

    closePopup()

  } catch (error) {

    checkError.value = isCheckingOut
      ? 'Check-out failed. Please try again.'
      : 'Check-in failed. Please check your PIN and try again.'

  } finally {
    submitting.value = false
  }
}
</script>
