/**
 * Shared attendance domain types for the Site Manager views.
 *
 * `AttendanceStatus` mirrors the vocabulary used by the semantic colour
 * tokens in `app/assets/css/main.css` (--color-success / --color-warning /
 * --color-callOff / --color-error), so a status value can be mapped straight
 * to a token without a second lookup table.
 *
 * The `Roster*` types are the API contract served by
 * `GET /api/site/roster/[site_id]`: timestamps are ISO strings and nothing is
 * formatted for display. `app/utils/roster.ts` turns them into the `Worker`
 * view model the components render.
 */

/**
 * A worker's attendance outcome for one shift.
 *
 * `late` is not a database status — the API derives it by comparing the
 * clock-in against the scheduled start. `COVERING_SHIFT` reads as `present`,
 * since the worker was there.
 */
export type AttendanceStatus = 'present' | 'late' | 'calledOff' | 'absent'

/** Colour treatment for a StatTile. `neutral` renders an uncoloured numeral. */
export type StatTone = AttendanceStatus | 'neutral'

/** Counts of each status across a roster or a worker's week. */
export type AttendanceTotals = Record<AttendanceStatus, number>

// ---------------------------------------------------------------------------
// API contract
// ---------------------------------------------------------------------------

/** One of a worker's shifts in the reporting week, as the API returns it. */
export interface RosterShift {
  /** Scheduled start, ISO 8601. */
  start: string
  /** Scheduled end, ISO 8601. */
  end: string
  status: AttendanceStatus
  /** ISO 8601, or `null` when the worker never clocked in. */
  clockIn: string | null
  clockOut: string | null
  /** Hours between clock-in and clock-out, to one decimal place. */
  hours: number
  /** Set when the shift was swapped, e.g. the cover reason. */
  note?: string
}

/** One worker on a site roster, as the API returns it. */
export interface RosterWorker {
  id: string
  name: string
  email: string
  phone: string
  role: string
  siteId: string
  /** The site's name, for the mobile layout. */
  location: string
  /** Whole-number attendance rate across the reporting week. */
  attendancePercent: number
  /** ISO 8601 date of the last shift actually attended, or `null`. */
  lastAttended: string | null
  /** Status of the most recent elapsed shift. */
  status: AttendanceStatus
  /** Hours clocked across the reporting week. */
  hoursWorked: number
  /** Elapsed shifts this week, oldest first. */
  shifts: RosterShift[]
}

/** `GET /api/site/roster/[site_id]`. */
export interface RosterResponse {
  site: { id: string, label: string }
  /** The reporting window: this week, Sunday to Saturday. */
  week: { start: string, end: string }
  totals: AttendanceTotals
  workers: RosterWorker[]
}

// ---------------------------------------------------------------------------
// View model
// ---------------------------------------------------------------------------

/** One cell in an AttendanceStrip. */
export interface AttendanceDay {
  /** Short numeric date, e.g. `12/8`. */
  date: string
  /** Short weekday name, e.g. `Mon`. */
  weekday: string
  status: AttendanceStatus
}

/** One row of a shift log, formatted for display. */
export interface ShiftLogEntry {
  /** Long-form date, e.g. `Dec 8, 2026`. */
  date: string
  status: AttendanceStatus
  /** `null` when the worker never checked in. */
  checkIn: string | null
  checkOut: string | null
  hours: number
  note?: string
}

/** A site in the dropdown. */
export interface Site {
  id: string
  label: string
}

/** A roster row, formatted for display. */
export interface Worker {
  id: string
  name: string
  /** Two-letter fallback shown when no avatar image is available. */
  initials: string
  /** Tailwind background utility for the avatar, e.g. `bg-purple-500`. */
  avatarClass: string
  role: string
  email: string
  phone: string
  siteId: string
  location: string
  attendancePercent: number
  /** Long-form date of the last attended shift, or `—`. */
  lastAttended: string
  /** Secondary line under the name, e.g. `9:02 AM check-in` or `Absent`. */
  checkInLabel: string
  status: AttendanceStatus
  hoursWorked: number
  /** This week's elapsed shifts, oldest first. */
  days: AttendanceDay[]
  /** Shift log rows, newest first. */
  shifts: ShiftLogEntry[]
}
