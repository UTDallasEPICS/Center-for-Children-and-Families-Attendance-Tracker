<script setup lang="ts">
type AttendanceStatus =
  | 'ABSENT'
  | 'PRESENT'
  | 'CALLED_OFF'
  | 'COVERING_SHIFT'
  | 'FUTURE_SHIFT'
  | 'LATE'

interface Attendance {
  id: string
  clock_in_time: string | null
  clock_out_time: string | null
  status: AttendanceStatus | null
  shift_ID: string
  scheduled_day: {
    date: string
  }
}

interface Intern {
  id: string
  user_name: string
  user_email: string
  user_phone: string
  attendance_history: Attendance[]
}

const props = defineProps<{
  user?: Intern
}>()

const user = computed(() => props.user ?? testUser)

const initials = computed(() => {
  return user.value.user_name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(name => name[0]?.toUpperCase())
    .join('')
})

const recentAttendance = computed(() => {
  return [...(user.value.attendance_history ?? [])]
    .sort((a, b) =>
      new Date(b.scheduled_day.date).getTime() -
      new Date(a.scheduled_day.date).getTime()
    )
    .slice(0, 10)
    .reverse()
})

const attendanceClass = (attendance?: Attendance) => {
  switch (attendance?.status) {
    case 'PRESENT':
      return 'bg-success'
    case 'ABSENT':
      return 'bg-error'
    case 'CALLED_OFF':
      return 'bg-callOff'
    case 'COVERING_SHIFT':
      return 'bg-gray-300'
    case 'FUTURE_SHIFT':
      return 'bg-[#a855f7]'
    case 'LATE':
      return 'bg-warning'
    default:
      return 'bg-[#d1d5db]'
  }
}
</script>

<template>
  <div
    class="flex w-full min-w-0 flex-col justify-center gap-1.5 rounded-sm border border-gray-200 bg-white px-2.5 py-1.5"
  >
    <!-- Top Row: Avatar + Name -->
    <div class="flex min-w-0 items-center gap-2">
      <div
        class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-200 text-xs font-medium text-gray-900"
      >
        {{ initials }}
      </div>

      <h3 class="truncate text-xs font-medium text-gray-900">
        {{ user.user_name }}
      </h3>
    </div>

    <!-- Bottom Row: Aligned with Name + Wider Square Spacing -->
    <div class="grid w-fit grid-cols-10 gap-1.5 pl-8">
      <div
        v-for="index in 10"
        :key="index"
        class="h-2 w-2 rounded-[2px] transition-all hover:scale-125"
        :class="attendanceClass(recentAttendance[index - 1])"
        :title="
          recentAttendance[index - 1]
            ? `${recentAttendance[index - 1].status} - ${recentAttendance[index - 1].scheduled_day.date}`
            : 'No attendance data'
        "
      />
    </div>
  </div>
</template>