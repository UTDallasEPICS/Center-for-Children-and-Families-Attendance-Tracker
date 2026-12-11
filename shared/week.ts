/**
 * The reporting window for the Site Manager page: the current week, Sunday
 * through Saturday, in the server's local time. Never a hardcoded range —
 * seeding and querying both derive it from "now", so the page shows this
 * week's attendance whenever it is opened.
 */
export interface WeekRange {
  /** Sunday, 00:00:00.000. */
  start: Date
  /** Saturday, 23:59:59.999. */
  end: Date
}

/** The Sunday–Saturday week containing `reference` (default: now). */
export function currentWeek(reference: Date = new Date()): WeekRange {
  const start = new Date(reference)
  start.setDate(start.getDate() - start.getDay())
  start.setHours(0, 0, 0, 0)

  const end = new Date(start)
  end.setDate(end.getDate() + 6)
  end.setHours(23, 59, 59, 999)

  return { start, end }
}

/** Every day of the week range, Sunday first. */
export function weekDays(range: WeekRange = currentWeek()): Date[] {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(range.start)
    day.setDate(day.getDate() + index)
    return day
  })
}
