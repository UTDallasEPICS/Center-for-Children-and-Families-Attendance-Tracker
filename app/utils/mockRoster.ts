import type {
  AttendanceDay,
  AttendanceStatus,
  ShiftLogEntry,
  Site,
  Worker,
} from '@app-types/attendance'

/**
 * Mock roster fixtures for the Site Manager views.
 *
 * The Prisma/Nitro backend is still in development (see README), so both
 * `/siteManager` and `/siteManager/[id]` read from these fixtures. When the
 * API lands, replace the exports below with `useFetch` calls — the component
 * props are already shaped like the eventual API response.
 */

export const SITES: Site[] = [
  { id: 1, label: 'Site 1', code: '3660' },
  { id: 2, label: 'Prairie Creek Branch Library', code: '1427' },
  { id: 3, label: 'Bachman Lake Library', code: '8053' },
  { id: 4, label: 'Hampton-Illinois Branch Library', code: '6219' },
]

/** Roster filter options shown next to the search field. */
export const WORKER_FILTERS = [
  { id: 'all', label: 'All Workers' },
  { id: 'present', label: 'Present' },
  { id: 'late', label: 'Late' },
  { id: 'calledOff', label: 'Called Off' },
  { id: 'absent', label: 'Absent' },
]

/** Sort options shown in the intern detail sidebar. */
export const SORT_OPTIONS = [
  { id: 'lowest', label: 'Lowest attendance' },
  { id: 'highest', label: 'Highest attendance' },
  { id: 'name', label: 'Name (A–Z)' },
]

/** Reporting window covered by the fixtures. */
export const REPORTING_RANGE = 'Jan 26 – Feb 9'

/**
 * The reporting window: the eleven weekdays from Mon Jan 26 to Mon Feb 9, 2026.
 * Weekends are excluded because the program does not run on them.
 */
const SHIFT_DATES: { date: string, weekday: string, longDate: string }[] = (() => {
  const dates: { date: string, weekday: string, longDate: string }[] = []
  const cursor = new Date(2026, 0, 26)

  while (dates.length < 11) {
    const weekday = cursor.getDay()
    // 0 = Sunday, 6 = Saturday.
    if (weekday !== 0 && weekday !== 6) {
      dates.push({
        date: `${cursor.getMonth() + 1}/${cursor.getDate()}`,
        weekday: cursor.toLocaleDateString('en-US', { weekday: 'short' }),
        longDate: cursor.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
      })
    }
    cursor.setDate(cursor.getDate() + 1)
  }

  return dates
})()

/** Pattern letters, matching the badge glyphs in the attendance strip. */
const PATTERN_STATUS: Record<string, AttendanceStatus> = {
  P: 'present',
  L: 'late',
  C: 'calledOff',
  A: 'absent',
}

/**
 * Expand an eleven-character pattern (one letter per shift, oldest first)
 * into dated attendance days.
 */
function buildDays(pattern: string): AttendanceDay[] {
  return SHIFT_DATES.map((shiftDate, index) => ({
    date: shiftDate.date,
    weekday: shiftDate.weekday,
    status: PATTERN_STATUS[pattern[index] ?? 'P'] ?? 'present',
  }))
}

/**
 * Attendance rate across the range. A late arrival still counts as attended,
 * so the rate is (present + late) / total shifts.
 */
function attendanceRate(days: AttendanceDay[]): number {
  const attended = days.filter(
    day => day.status === 'present' || day.status === 'late',
  ).length
  return Math.round((attended / days.length) * 100)
}

/** Build the shift log from a worker's days, newest first. */
function buildShifts(days: AttendanceDay[]): ShiftLogEntry[] {
  return days
    .map((day, index): ShiftLogEntry => {
      const base = { date: SHIFT_DATES[index]!.longDate, status: day.status }

      if (day.status === 'present') {
        return { ...base, checkIn: '8:58 AM', checkOut: '12:30 PM', hours: 3.5 }
      }
      if (day.status === 'late') {
        return {
          ...base,
          checkIn: '9:14 AM',
          checkOut: '12:50 PM',
          hours: 3.5,
          note: 'Checked in 14 min late',
        }
      }
      if (day.status === 'calledOff') {
        return {
          ...base,
          checkIn: null,
          checkOut: null,
          hours: 0,
          note: 'Called off 6:40 AM · sick',
        }
      }
      return {
        ...base,
        checkIn: null,
        checkOut: null,
        hours: 0,
        note: 'No check-in, no call',
      }
    })
    .reverse()
}

/** Long-form date of the most recent shift the worker actually attended. */
function lastAttendedDate(days: AttendanceDay[]): string {
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i]!.status === 'present' || days[i]!.status === 'late') {
      return SHIFT_DATES[i]!.longDate
    }
  }
  return '—'
}

interface WorkerSeed {
  id: number
  name: string
  avatarClass: string
  email: string
  phone: string
  /**
   * One letter per shift in `SHIFT_DATES`, oldest first:
   * P present, L late, C called off, A absent.
   * The attendance rate, hours worked and shift log all derive from this.
   */
  pattern: string
  /** Today's status, which is outside the Jan 26 - Feb 9 reporting range. */
  status: AttendanceStatus
  /** Secondary line under the name on the roster. */
  checkInLabel: string
  siteId?: number
}

const WORKER_SEEDS: WorkerSeed[] = [
  { id: 1, name: 'Marcus Lee', avatarClass: 'bg-purple-500', email: 'marcus.lee@university.edu', phone: '555-010-2016', pattern: 'PAPPLACPPLL', status: 'absent', checkInLabel: 'Absent today' },
  { id: 2, name: 'Caleb Beeson', avatarClass: 'bg-emerald-600', email: 'caleb.beeson@university.edu', phone: '555-010-2017', pattern: 'PPLPPAPLPCP', status: 'late', checkInLabel: '9:12 AM check-in' },
  { id: 3, name: 'Chase Gibson', avatarClass: 'bg-pink-600', email: 'chase.gibson@university.edu', phone: '555-010-2018', pattern: 'PPPLPCPPAPL', status: 'calledOff', checkInLabel: 'Called off' },
  { id: 4, name: 'Jane Smith', avatarClass: 'bg-blue-600', email: 'jane.smith@university.edu', phone: '987-654-3210', pattern: 'PPPLPPPPCPP', status: 'present', checkInLabel: '8:55 AM check-in' },
  { id: 5, name: 'Hannah Kim', avatarClass: 'bg-indigo-600', email: 'hannah.kim@university.edu', phone: '555-010-2019', pattern: 'PPPPPLPPPAP', status: 'present', checkInLabel: '8:57 AM check-in' },
  { id: 6, name: 'Omar Haddad', avatarClass: 'bg-amber-600', email: 'omar.haddad@university.edu', phone: '555-010-2020', pattern: 'PPLPPPPPPPA', status: 'late', checkInLabel: '9:20 AM check-in' },
  { id: 7, name: 'John Doe', avatarClass: 'bg-brand-orange', email: 'john.doe@universityemail.com', phone: '123-456-7890', pattern: 'PPPPPPPPPPP', status: 'present', checkInLabel: '9:02 AM check-in' },
  { id: 8, name: 'Sam Ma', avatarClass: 'bg-teal-600', email: 'sam.ma@university.edu', phone: '555-010-2021', pattern: 'PPPPPPPPPPP', status: 'present', checkInLabel: '8:50 AM check-in' },
  { id: 9, name: 'Priya Shah', avatarClass: 'bg-rose-600', email: 'priya.shah@university.edu', phone: '555-010-2022', pattern: 'PPPPPPPPPPP', status: 'present', checkInLabel: '8:52 AM check-in' },
  { id: 10, name: 'Diego Alvarez', avatarClass: 'bg-sky-700', email: 'diego.alvarez@university.edu', phone: '555-010-2023', pattern: 'PPPPPPPPPPP', status: 'present', checkInLabel: '8:49 AM check-in' },

  // Prairie Creek Branch Library
  { id: 11, name: 'Nina Okafor', avatarClass: 'bg-violet-600', email: 'nina.okafor@university.edu', phone: '555-010-3001', pattern: 'PPLPPPPCPPP', status: 'present', checkInLabel: '8:54 AM check-in', siteId: 2 },
  { id: 12, name: 'Tyler Brooks', avatarClass: 'bg-orange-600', email: 'tyler.brooks@university.edu', phone: '555-010-3002', pattern: 'PAPLPPAPPLP', status: 'late', checkInLabel: '9:17 AM check-in', siteId: 2 },
  { id: 13, name: 'Rosa Delgado', avatarClass: 'bg-fuchsia-600', email: 'rosa.delgado@university.edu', phone: '555-010-3003', pattern: 'PPPPPPPPPPP', status: 'present', checkInLabel: '8:47 AM check-in', siteId: 2 },

  // Bachman Lake Library
  { id: 14, name: 'Isaac Nguyen', avatarClass: 'bg-cyan-700', email: 'isaac.nguyen@university.edu', phone: '555-010-4001', pattern: 'PPPCPPPPLPP', status: 'calledOff', checkInLabel: 'Called off', siteId: 3 },
  { id: 15, name: 'Grace Boateng', avatarClass: 'bg-lime-700', email: 'grace.boateng@university.edu', phone: '555-010-4002', pattern: 'PPPPLPPPPPP', status: 'present', checkInLabel: '8:58 AM check-in', siteId: 3 },

  // Hampton-Illinois Branch Library
  { id: 16, name: 'Leo Fitzgerald', avatarClass: 'bg-red-600', email: 'leo.fitzgerald@university.edu', phone: '555-010-5001', pattern: 'PALPPAPPLPA', status: 'absent', checkInLabel: 'Absent today', siteId: 4 },
  { id: 17, name: 'Mei Tanaka', avatarClass: 'bg-blue-700', email: 'mei.tanaka@university.edu', phone: '555-010-5002', pattern: 'PPPPPPLPPPP', status: 'present', checkInLabel: '8:51 AM check-in', siteId: 4 },
]

function initialsOf(name: string): string {
  return name
    .split(' ')
    .map(part => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

/** The full mock roster, ordered lowest attendance first (the design's default sort). */
export const WORKERS: Worker[] = WORKER_SEEDS.map((seed) => {
  const days = buildDays(seed.pattern)
  const shifts = buildShifts(days)

  const siteId = seed.siteId ?? 1

  return {
    id: seed.id,
    name: seed.name,
    initials: initialsOf(seed.name),
    avatarClass: seed.avatarClass,
    role: 'Intern',
    email: seed.email,
    phone: seed.phone,
    siteId,
    location: SITES.find(site => site.id === siteId)?.label ?? 'Unassigned',
    attendancePercent: attendanceRate(days),
    lastAttended: lastAttendedDate(days),
    checkInLabel: seed.checkInLabel,
    status: seed.status,
    hoursWorked: shifts.reduce((total, shift) => total + shift.hours, 0),
    days,
    shifts,
  }
})

/** Find one worker by route param. Returns `undefined` for an unknown id. */
export function findWorker(id: string | number): Worker | undefined {
  return WORKERS.find(worker => String(worker.id) === String(id))
}

/** Count today's workers in each attendance state, for the stat tiles. */
export function rosterTotals(workers: Worker[]): Record<AttendanceStatus, number> {
  return workers.reduce(
    (totals, worker) => {
      totals[worker.status] += 1
      return totals
    },
    { present: 0, late: 0, calledOff: 0, absent: 0 } as Record<AttendanceStatus, number>,
  )
}

/** Count a single worker's days in each attendance state. */
export function workerTotals(worker: Worker): Record<AttendanceStatus, number> {
  return worker.days.reduce(
    (totals, day) => {
      totals[day.status] += 1
      return totals
    },
    { present: 0, late: 0, calledOff: 0, absent: 0 } as Record<AttendanceStatus, number>,
  )
}
