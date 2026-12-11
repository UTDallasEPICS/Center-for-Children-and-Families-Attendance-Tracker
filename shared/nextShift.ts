/** Shift row shape needed to pick which scheduled day `next_shift_ID` should reference. */
export interface NextShiftCandidate {
  id: string
  start: Date
  end: Date
}

/**
 * The scheduled day an intern should treat as "next": in progress if any,
 * otherwise the next upcoming shift, otherwise the earliest in the list.
 */
export function pickNextShiftId(shifts: NextShiftCandidate[], now: Date): string | null {
  if (shifts.length === 0) return null

  const live = shifts.find(shift => shift.start <= now && shift.end > now)
  const next = live ?? shifts.find(shift => shift.start > now) ?? shifts[0]
  return next?.id ?? null
}