import type { Attendance, Scheduled_day } from '../../prisma/generated/client'
import type { AttendanceStatus, AttendanceTotals, RosterShift } from '#shared/attendanceStatus'

/**
 * Turning Prisma rows into the Site Manager roster contract.
 *
 * The database has no LATE status (see `prisma/models/enums.prisma`), so
 * lateness is derived here from the clock-in against the scheduled start.
 */

/** Empty counts, in legend order. */
export function emptyTotals(): AttendanceTotals {
  return { present: 0, late: 0, calledOff: 0, absent: 0 }
}

/**
 * The UI status for one attendance row.
 *
 * `COVERING_SHIFT` counts as attending. A PRESENT row with no clock-in never
 * actually happened, so it reads as absent rather than silently inflating the
 * attendance rate.
 */
export function deriveStatus(
  attendance: Pick<Attendance, 'status' | 'clock_in_time'> | null | undefined,
  scheduledStart: Date,
): AttendanceStatus {
  if (!attendance) return 'absent'
  if (attendance.status === 'CALLED_OFF') return 'calledOff'
  if (attendance.status === 'ABSENT') return 'absent'
  if (attendance.status === 'FUTURE_SHIFT') return 'absent'
  if (!attendance.clock_in_time) return 'absent'

  return attendance.clock_in_time > scheduledStart ? 'late' : 'present'
}

/** Whether a status means the worker turned up. Late still counts. */
export function attended(status: AttendanceStatus): boolean {
  return status === 'present' || status === 'late'
}

/** Hours between clock-in and clock-out, to one decimal place. `0` if either is missing. */
export function hoursBetween(clockIn: Date | null, clockOut: Date | null): number {
  if (!clockIn || !clockOut) return 0
  return Math.round(((clockOut.getTime() - clockIn.getTime()) / 3_600_000) * 10) / 10
}

/** Build the API shape for one elapsed shift. */
export function toRosterShift(
  day: Pick<Scheduled_day, 'start_time' | 'end_time'>,
  attendance: Attendance | null | undefined,
): RosterShift {
  const status = deriveStatus(attendance, day.start_time)
  const clockIn = attendance?.clock_in_time ?? null
  const clockOut = attendance?.clock_out_time ?? null

  return {
    start: day.start_time.toISOString(),
    end: day.end_time.toISOString(),
    status,
    clockIn: clockIn?.toISOString() ?? null,
    clockOut: clockOut?.toISOString() ?? null,
    hours: hoursBetween(clockIn, clockOut),
  }
}

/**
 * Attendance rate across the week, as a whole number.
 *
 * A worker with no elapsed shifts yet (Sunday, or a site that has not run
 * this week) has missed nothing, so they read as 100 rather than 0.
 */
export function attendanceRate(shifts: RosterShift[]): number {
  if (shifts.length === 0) return 100
  const present = shifts.filter(shift => attended(shift.status)).length
  return Math.round((present / shifts.length) * 100)
}
