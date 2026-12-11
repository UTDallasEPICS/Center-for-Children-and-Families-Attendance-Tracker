import type {
  AttendanceDay,
  RosterShift,
  RosterWorker,
  ShiftLogEntry,
  Worker,
} from '@app-types/attendance'

/**
 * Turning the roster API's response into the view model the roster
 * components render.
 *
 * The API returns domain data only — ISO timestamps, no labels — so every
 * date format, caption and avatar colour is decided here, in one place.
 */

/** Avatar backgrounds, picked by a stable hash of the worker's id. */
const AVATAR_CLASSES = [
  'bg-purple-500',
  'bg-emerald-600',
  'bg-pink-600',
  'bg-blue-600',
  'bg-indigo-600',
  'bg-orange-500',
  'bg-teal-600',
  'bg-rose-600',
  'bg-sky-700',
  'bg-amber-600',
]

/** Up to two initials, e.g. `Jane Doe` -> `JD`. */
export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('')
}

/** Same worker, same colour on every render and every machine. */
function avatarClassFor(id: string): string {
  let hash = 0
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  return AVATAR_CLASSES[hash % AVATAR_CLASSES.length]!
}

const TIME = { hour: 'numeric', minute: '2-digit' } as const
const LONG_DATE = { month: 'short', day: 'numeric', year: 'numeric' } as const

function formatTime(iso: string | null): string | null {
  return iso ? new Date(iso).toLocaleTimeString('en-US', TIME) : null
}

function formatLongDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', LONG_DATE)
}

/** `12/8` — the compact label on an attendance strip cell. */
function formatShortDate(iso: string): string {
  const date = new Date(iso)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

/** The line under a worker's name on the roster. */
function checkInLabel(shift: RosterShift | undefined): string {
  if (!shift) return 'No shifts yet this week'
  if (shift.status === 'calledOff') return 'Called off'
  if (shift.status === 'absent') return 'Absent'

  const time = formatTime(shift.clockIn)
  return time ? `${time} check-in` : 'Checked in'
}

function toAttendanceDay(shift: RosterShift): AttendanceDay {
  return {
    date: formatShortDate(shift.start),
    weekday: new Date(shift.start).toLocaleDateString('en-US', { weekday: 'short' }),
    status: shift.status,
  }
}

function toShiftLogEntry(shift: RosterShift): ShiftLogEntry {
  return {
    date: formatLongDate(shift.start),
    status: shift.status,
    checkIn: formatTime(shift.clockIn),
    checkOut: formatTime(shift.clockOut),
    hours: shift.hours,
    note: shift.note,
  }
}

/** Map one API worker to the row the components render. */
export function toWorker(worker: RosterWorker): Worker {
  const latest = worker.shifts[worker.shifts.length - 1]

  return {
    id: worker.id,
    name: worker.name,
    initials: initialsOf(worker.name),
    avatarClass: avatarClassFor(worker.id),
    role: worker.role,
    email: worker.email,
    phone: worker.phone,
    siteId: worker.siteId,
    location: worker.location,
    attendancePercent: worker.attendancePercent,
    lastAttended: worker.lastAttended ? formatLongDate(worker.lastAttended) : '—',
    checkInLabel: checkInLabel(latest),
    status: worker.status,
    hoursWorked: worker.hoursWorked,
    days: worker.shifts.map(toAttendanceDay),
    // Newest first, so `shifts[0]` is the most recent shift.
    shifts: [...worker.shifts].reverse().map(toShiftLogEntry),
  }
}
