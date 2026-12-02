/**
 * Shared attendance domain types for the Site Manager views.
 *
 * These mirror the vocabulary used by the semantic colour tokens in
 * `app/assets/css/main.css` (--color-success / --color-warning /
 * --color-callOff / --color-error), so a status value can be mapped
 * straight to a token without a second lookup table.
 */

/** A worker's attendance outcome for a single day. */
export type AttendanceStatus = 'present' | 'late' | 'calledOff' | 'absent'

/** Colour treatment for a StatTile. `neutral` renders an uncoloured numeral. */
export type StatTone = AttendanceStatus | 'neutral'

/** One cell in an AttendanceStrip. */
export interface AttendanceDay {
  /** Short numeric date, e.g. `1/26`. Shown only in the `detailed` variant. */
  date: string
  /** Short weekday name, e.g. `Mon`. Shown only in the `detailed` variant. */
  weekday: string
  status: AttendanceStatus
}

/** One row of the intern detail shift log. */
export interface ShiftLogEntry {
  /** Long-form date, e.g. `Feb 9, 2026`. */
  date: string
  status: AttendanceStatus
  /** `null` when the worker never checked in (absent / called off). */
  checkIn: string | null
  checkOut: string | null
  hours: number
  note?: string
}

/** A site to filter the roster by. */
export interface Site {
  id: number
  label: string
  /** The site's four-digit daily check-in code. */
  code: string
}

/** An intern or student worker on a site roster. */
export interface Worker {
  id: number
  name: string
  /** Two-letter fallback shown when no avatar image is available. */
  initials: string
  /** Tailwind background utility for the avatar, e.g. `bg-purple-500`. */
  avatarClass: string
  role: string
  email: string
  phone: string
  siteId: number
  /** Human-readable site name, shown on the mobile attendance sheet. */
  location: string
  /** Whole-number attendance rate across the reporting range. */
  attendancePercent: number
  /** Long-form date of the last attended shift, e.g. `Jan 15, 2025`. */
  lastAttended: string
  /** Secondary line under the name, e.g. `9:02 AM check-in` or `Absent today`. */
  checkInLabel: string
  /** Today's status, driving the roster STATUS column. */
  status: AttendanceStatus
  hoursWorked: number
  /** Most recent shifts, oldest first, for the attendance strip. */
  days: AttendanceDay[]
  /** Shift log rows, newest first. */
  shifts: ShiftLogEntry[]
}
