/**
 * Re-export of the attendance contract so both `app/` and `server/` can import
 * it through `#shared`. The definitions live in `types/attendance.ts`.
 */
export type {
  AttendanceStatus,
  AttendanceTotals,
  RosterResponse,
  RosterShift,
  RosterWorker,
} from '../types/attendance'
