<script setup lang="ts">
import { CalendarDate, getLocalTimeZone } from '@internationalized/date'
import { Dot } from 'lucide-vue-next'

interface Shift {
  datetime: string
  start_time: string
  end_time: string
  attendance_status: string | null
  clock_in_time: string | null
  clock_out_time: string | null
}

interface AttendanceResponse {
  attendance_history: {
    previous_shifts: Shift[]
    future_shifts: Shift[]
  }
}
const now = new Date()
const todayDate = new CalendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate())

const modelValue = shallowRef(todayDate)
const placeholder = shallowRef(todayDate)


//user id needs to passed from the better auth
//so using this as a temp user info for now
const userID = 'intern-seed-001'

const { data: attendanceData } = await useFetch<AttendanceResponse>(
  () => `/api/intern/schedule/${userID}`,
  { key: `intern-schedule-${userID}` },
)

const allShifts = computed(() => {
  const history = attendanceData.value?.attendance_history

  return [
    ...(history?.previous_shifts || []),
    ...(history?.future_shifts || [])
  ]
})

const shiftCount = computed(() => {
  const shifts = allShifts.value

  return {
    present: shifts.filter(s => s.attendance_status === 'present').length,
    absent: shifts.filter(s => s.attendance_status === 'absent').length,
    late: shifts.filter(s => s.attendance_status === 'late').length,
    covered: shifts.filter(s => s.attendance_status === 'covering_shift').length,
    callOut: shifts.filter(s => s.attendance_status === 'called_off').length,
    future: shifts.filter(s => s.attendance_status === 'future_shift').length,
    total: shifts.length
  }
})

function formatTime(value: string | Date | null | undefined) {
  if (value == null) return null
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

/** Calendar day key in the viewer's local timezone (matches UCalendar selection). */
function localDateKey(isoOrDate: string | Date) {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const selectedDayWorkTime = computed(() => {
  const selectedDate = modelValue.value.toString()

  return allShifts.value
    .filter((shift) => localDateKey(shift.start_time ?? shift.datetime) === selectedDate)
    .map((shift) => {
      const clockInRaw = shift.clock_in_time
      const clockOutRaw = shift.clock_out_time
      const clockIn = clockInRaw ? new Date(clockInRaw) : null
      const clockOut = clockOutRaw ? new Date(clockOutRaw) : null
      const scheduledStart = formatTime(shift.start_time)
      const scheduledEnd = formatTime(shift.end_time)

      let duration = ''

      if (
        shift.attendance_status !== 'absent' &&
        clockIn &&
        clockOut &&
        !Number.isNaN(clockIn.getTime()) &&
        !Number.isNaN(clockOut.getTime()) &&
        clockOut >= clockIn
      ) {
        const totalMinutes = Math.floor(
          (clockOut.getTime() - clockIn.getTime()) / 60000
        )
        const hours = Math.floor(totalMinutes / 60)
        const minutes = totalMinutes % 60
        duration = `${hours}h ${minutes}m`
      }

      const clockInLabel = formatTime(clockInRaw)
      const clockOutLabel = formatTime(clockOutRaw)
      return {
        timeRange: clockInLabel
          ? `${clockInLabel} – ${clockOutLabel ?? 'In progress'}`
          : scheduledStart && scheduledEnd
            ? `${scheduledStart} – ${scheduledEnd}`
            : 'No clock times',
        duration,
        attendance_status: shift.attendance_status,
      }
    })
})

function getColorByDate(date: Date) {
  const key = localDateKey(date)
  const shift = allShifts.value.find(
    (s) => localDateKey(s.start_time ?? s.datetime) === key,
  )

  if (!shift) return undefined

  switch (shift.attendance_status) {
    case 'present':
      return 'success'
    case 'absent':
      return 'error'
    case 'late':
      return 'warning'
    case 'future_shift':
      return 'neutral'
    case 'called_off':
      return 'secondary'
    case 'covering_shift':
      return 'secondary'
    default:
      return undefined
  }
}
</script>

<template>
  <div class="w-[340px] h-[491px] sm:w-[364px] sm:h-[466px] xl:w-[733px] xl:h-[700px] border rounded-lg bg-white drop-shadow-md">
    
    <div class="w-[340px] h-[108px] sm:w-[364px] sm:h-[92px] xl:mt-[16px] xl:w-[733px] xl:h-[124px] xl:text-[28px] flex flex-col justify-center pr-[14px] mt-[16px]">
      <div class="flex items-center justify-between">
        <span class="flex items-center">
          <Dot :size="36" class="text-[var(--color-success)]" />
          Good
        </span>
        <span class="text-[var(--color-success)]">{{ shiftCount.present }}</span>
      </div>

      <div class="flex items-center justify-between">
        <span class="flex items-center">
          <Dot :size="36" class="text-[var(--color-warning)]" />
          Late
        </span>
        <span class="text-[var(--color-warning)]">{{ shiftCount.late }}</span>
      </div>

      <div class="flex items-center justify-between mb-[16px]">
        <span class="flex items-center">
          <Dot :size="36" class="text-[var(--color-error)]" />
          Absent
        </span>
        <span class="text-[var(--color-error)]">{{ shiftCount.absent }}</span>
      </div>
    </div>

    <USeparator class="my-1" />

    <UCalendar
      v-model="modelValue"
      v-model:placeholder="placeholder"
      :year-controls="false"
      :month-controls="false"
      :view-control="false"
      weekday-format="short"
      variant="outline"
      :ui="{
        header: 'flex items-center justify-between [&>button]:hidden ',
        heading: 'mr-auto',
        cell: 'h-[40px] xl:h-[70px]',
        cellTrigger: [
          '[&>div>span]:text-[16px] xl:[&>div>span]:text-[28px]',
          'hover:not-data-selected:bg-[var(--color-warning)]',
          'data-selected:hover:!bg-transparent',
          'data-[selected]:!ring-[var(--color-brand-orange)]',
          'data-selected:!text-[var(--color-brand-orange)]',
        ],
      }"
    >
      <template #heading="{ value, date, setPlaceholder }">
        <div class="flex md:text-[18px] xl:text-[24px] h-[33px] xl:h-[44px] w-full items-center justify-between pl-[8px] xl:pt-[20px] text-[16px] font-bold">
          <span>{{ value }}</span>

          <div class="flex items-center gap-1">
            <UButton
              icon="i-lucide-chevron-left"
              color="neutral"
              variant="ghost"
              size="xl"
              aria-label="Previous month"
              @click.stop="setPlaceholder(date.add({ months: -1 }))"
            />

            <UButton
              icon="i-lucide-chevron-right"
              color="neutral"
              variant="ghost"
              size="xl"
              aria-label="Next month"
              @click.stop="setPlaceholder(date.add({ months: 1 }))"
            />
          </div>
        </div>
      </template>

      <template #week-day="{ day }">
        <span class="flex h-[20px] justify-center items-center pt-[10px] sm:text-[16px] font-normal text-[var(--color-text-sub-light)]">
          {{ day }}
        </span>
      </template>

      <template #day="{ day }">
        <UChip
          position="top-right"
          :class="[
                    'text-[var(--color-text-main)]',
                    { 'opacity-40': day.month !== placeholder.month }
                  ]"    
          :show="!!getColorByDate(day.toDate(getLocalTimeZone()))"
          :color="getColorByDate(day.toDate(getLocalTimeZone()))"
          size="md"
        >
          <span>{{ day.day }}</span>
        </UChip>
      </template>
    </UCalendar>

    <USeparator class="mt-1" />

    <div>
      <template v-if="selectedDayWorkTime.length">
        <div
          v-for="(shift, index) in selectedDayWorkTime"
          :key="index"
          class="flex flex-wrap items-center justify-between py-1"
        >
          <div>
            <p class="flex items-center text-sm xl:text-[22px]">
              <Dot :size="24" />
              <template v-if="shift.attendance_status === 'absent'">
                Absent
              </template>
              <template v-else-if="shift.attendance_status === 'called_off'">
                Called Off
              </template>
              <template v-else-if="shift.attendance_status === 'null'">
                No Shift
              </template>
              
              <template v-else>
                {{ shift.timeRange }}
              </template>
            </p>
          </div>

          <span class="text-sm xl:text-[22px] pr-[10px]">
            <template v-if="shift.attendance_status === 'present'">
              {{ shift.duration }}
            </template>
          </span>
        </div>
      </template>

    </div>

  </div>
</template>