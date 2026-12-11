import { findSite } from '#shared/sites'
import { currentWeek } from '#shared/week'
import type { RosterResponse, RosterWorker } from '#shared/attendanceStatus'

/**
 * The Site Manager roster for one site, covering the current week.
 *
 * The week is always derived from "now" (Sunday-Saturday) rather than a
 * hardcoded range, so the page reports on this week whenever it is opened.
 * A worker appears if they have attendance against any of the site's shifts
 * this week.
 */
export default defineEventHandler(async (event): Promise<RosterResponse> => {
  const siteId = event.context.params?.site_id as string

  if (!siteId) {
    throw createError({ statusCode: 400, statusMessage: 'Site ID is required' })
  }

  // Sites come from the hardcoded REDCap branch list; everything else is read
  // from the database.
  const site = findSite(siteId)

  if (!site) {
    throw createError({ statusCode: 404, statusMessage: 'Unknown site' })
  }

  const week = currentWeek()
  const now = new Date()

  const scheduledDays = await prisma.scheduled_day.findMany({
    where: {
      site_ID: siteId,
      start_time: { gte: week.start, lte: week.end },
    },
    orderBy: { start_time: 'asc' },
    include: {
      attendance: {
        include: { intern: true },
      },
    },
  })

  // Only shifts that have already started can be reported on.
  const elapsed = scheduledDays.filter(day => day.start_time <= now)

  const workers = new Map<string, RosterWorker>()

  for (const day of elapsed) {
    for (const record of day.attendance) {
      const existing = workers.get(record.internID)

      const worker: RosterWorker = existing ?? {
        id: record.intern.id,
        name: record.intern.user_name,
        email: record.intern.user_email,
        phone: record.intern.user_phone,
        role: 'Intern',
        siteId,
        location: site.label,
        attendancePercent: 0,
        lastAttended: null,
        status: 'absent',
        hoursWorked: 0,
        shifts: [],
      }

      worker.shifts.push(toRosterShift(day, record))

      if (!existing) workers.set(worker.id, worker)
    }
  }

  const totals = emptyTotals()

  const roster = [...workers.values()].map((worker) => {
    // `elapsed` is ascending, so the last shift is the most recent one.
    const latest = worker.shifts[worker.shifts.length - 1]
    const lastAttendedShift = [...worker.shifts].reverse().find(shift => attended(shift.status))

    worker.status = latest?.status ?? 'absent'
    worker.lastAttended = lastAttendedShift?.start ?? null
    worker.attendancePercent = attendanceRate(worker.shifts)
    worker.hoursWorked = Math.round(worker.shifts.reduce((sum, shift) => sum + shift.hours, 0) * 10) / 10

    totals[worker.status] += 1

    return worker
  })

  roster.sort((a, b) => a.attendancePercent - b.attendancePercent || a.name.localeCompare(b.name))

  return {
    site: { id: site.id, label: site.label },
    week: { start: week.start.toISOString(), end: week.end.toISOString() },
    totals,
    workers: roster,
  }
})
