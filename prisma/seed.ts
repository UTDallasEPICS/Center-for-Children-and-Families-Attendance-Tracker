
// seed.ts
//   npx prisma db seed              upsert local rows, then wipe and reseed REDCap
//   npx prisma db seed -- --reset   wipe every local table first, then seed local + REDCap
//   pnpm db:seed / pnpm db:reset    the same two, as package scripts
//
// REDCap seed needs REDCAP_API_URL and REDCAP_API_TOKEN. It deletes every
// record in that project, then imports the family fixtures from
// scripts/seed-redcap.ts. Attendance fields stay empty.
//
// Everything here is anchored to the CURRENT week (Sunday-Saturday), so the
// Site Manager page always has this week's shifts to report on no matter when
// the seed is run. Nothing is hardcoded to a fixed calendar range.
// Weekday shifts are 9 AM–12 PM local. The shift on today's date runs from
// one hour ago until one hour from now. Saturday and Sunday get that same
// window as an extra shift, so a seed always has one shift in progress.

import { PrismaClient, Attendance_status } from '../prisma/generated/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { applyRedcapSeed } from '../scripts/seed-redcap'
import { SITES } from '../shared/sites'
import { currentWeek, weekDays } from '../shared/week'

const adapter = new PrismaBetterSqlite3({
  url: process.env['DATABASE_URL'] ?? 'file:./prisma/dev.db',
})

const prisma = new PrismaClient({ adapter })

const RESET = process.argv.includes('--reset')

/** Weekday shifts other than today run 9 AM–12 PM local time. */
const SHIFT_START_HOUR = 9
const SHIFT_END_HOUR = 12
const LIVE_SHIFT_MS = 60 * 60 * 1000

/**
 * One character per weekday, Monday first:
 *   P on time   L late   C called off   A absent   V covering someone's shift
 *
 * Patterns are what give the roster a spread of attendance rates and statuses
 * to render; they are not tied to any particular date.
 */
interface InternSeed {
  id: string
  name: string
  email: string
  phone: string
  siteId: string
  pattern: string
}

const INTERNS: InternSeed[] = [
  // Site 1 — a full roster, every status represented today (the last elapsed day)
  { id: 'intern-seed-001', name: 'Jane Doe', email: 'jane.doe@utdallas.edu', phone: '555-100-0001', siteId: '1', pattern: 'PPCPP' },
  { id: 'intern-seed-002', name: 'John Smith', email: 'john.smith@utdallas.edu', phone: '555-100-0002', siteId: '1', pattern: 'PVPPP' },
  { id: 'intern-seed-003', name: 'Marcus Lee', email: 'marcus.lee@utdallas.edu', phone: '555-100-0003', siteId: '1', pattern: 'ALPAA' },
  { id: 'intern-seed-004', name: 'Caleb Beeson', email: 'caleb.beeson@utdallas.edu', phone: '555-100-0004', siteId: '1', pattern: 'PLPLL' },
  { id: 'intern-seed-005', name: 'Chase Gibson', email: 'chase.gibson@utdallas.edu', phone: '555-100-0005', siteId: '1', pattern: 'PPACC' },
  { id: 'intern-seed-006', name: 'Hannah Kim', email: 'hannah.kim@utdallas.edu', phone: '555-100-0006', siteId: '1', pattern: 'PPPLP' },
  { id: 'intern-seed-007', name: 'Omar Haddad', email: 'omar.haddad@utdallas.edu', phone: '555-100-0007', siteId: '1', pattern: 'PPPPL' },
  { id: 'intern-seed-008', name: 'Sam Ma', email: 'sam.ma@utdallas.edu', phone: '555-100-0008', siteId: '1', pattern: 'PPPPP' },
  { id: 'intern-seed-009', name: 'Priya Shah', email: 'priya.shah@utdallas.edu', phone: '555-100-0009', siteId: '1', pattern: 'PPPPP' },
  { id: 'intern-seed-010', name: 'Diego Alvarez', email: 'diego.alvarez@utdallas.edu', phone: '555-100-0010', siteId: '1', pattern: 'PPPPP' },

  // Site 2 — smaller roster, so switching the dropdown visibly changes the page
  { id: 'intern-seed-011', name: 'Ava Nguyen', email: 'ava.nguyen@utdallas.edu', phone: '555-100-0011', siteId: '2', pattern: 'PPPLP' },
  { id: 'intern-seed-012', name: 'Noah Patel', email: 'noah.patel@utdallas.edu', phone: '555-100-0012', siteId: '2', pattern: 'CPPPA' },
  { id: 'intern-seed-013', name: 'Maya Brooks', email: 'maya.brooks@utdallas.edu', phone: '555-100-0013', siteId: '2', pattern: 'PPPPP' },
  { id: 'intern-seed-014', name: 'Eli Carter', email: 'eli.carter@utdallas.edu', phone: '555-100-0014', siteId: '2', pattern: 'LLPPA' },

  // Site 3 — three interns
  { id: 'intern-seed-015', name: 'Zoe Martin', email: 'zoe.martin@utdallas.edu', phone: '555-100-0015', siteId: '3', pattern: 'PPPPP' },
  { id: 'intern-seed-016', name: 'Liam Osei', email: 'liam.osei@utdallas.edu', phone: '555-100-0016', siteId: '3', pattern: 'PAPLP' },
  { id: 'intern-seed-017', name: 'Ruby Flores', email: 'ruby.flores@utdallas.edu', phone: '555-100-0017', siteId: '3', pattern: 'PPCPP' },
]

/** The site manager account, drawn from the interns above. */
const SITE_MANAGER_INTERN_ID = 'intern-seed-002'

function at(day: Date, hour: number, minute = 0): Date {
  const d = new Date(day)
  d.setHours(hour, minute, 0, 0)
  return d
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate()
}

/** A two-hour window centered on `now`: started one hour ago, ends in one hour. */
function liveWindow(now: Date): { start: Date, end: Date } {
  return {
    start: new Date(now.getTime() - LIVE_SHIFT_MS),
    end: new Date(now.getTime() + LIVE_SHIFT_MS),
  }
}

/** Delete every row, children first, so a reseed starts from nothing. */
async function reset() {
  await prisma.attendance.deleteMany()
  await prisma.intern.updateMany({ data: { next_shift_ID: null } })
  await prisma.shift_Request.deleteMany()
  await prisma.scheduled_day.deleteMany()
  await prisma.site_Manager.deleteMany()
  await prisma.intern.deleteMany()
  await prisma.location.deleteMany()
  await prisma.admin.deleteMany()
  console.log('reset: all tables emptied')
}

async function main() {
  if (RESET) await reset()

  const week = currentWeek()
  const days = weekDays(week)
  console.log(`seeding week ${week.start.toDateString()} - ${week.end.toDateString()}`)

  // --- Admin ---
  await prisma.admin.upsert({
    where: { id: 'admin-seed-001' },
    update: {},
    create: { id: 'admin-seed-001', name: 'Admin User', email: 'admin@utdallas.edu' },
  })

  // --- Locations ---
  // Ids come from shared/sites.ts, the hardcoded REDCap branch list, so a
  // seeded location and a future synced one are the same row.
  for (const site of SITES) {
    await prisma.location.upsert({
      where: { id: site.id },
      update: { location_name: site.label, address: site.address },
      create: {
        id: site.id,
        location_name: site.label,
        address: site.address,
        attendance_code: null,
        code_expires_at: null,
      },
    })
  }
  console.log(`created ${SITES.length} locations`)

  // --- Interns ---
  for (const seed of INTERNS) {
    await prisma.intern.upsert({
      where: { id: seed.id },
      update: { user_name: seed.name, user_email: seed.email, user_phone: seed.phone },
      create: {
        id: seed.id,
        user_name: seed.name,
        user_email: seed.email,
        user_phone: seed.phone,
      },
    })
  }
  console.log(`created ${INTERNS.length} interns`)

  // --- Site manager ---
  await prisma.site_Manager.upsert({
    where: { id: 'manager-seed-001' },
    update: {},
    create: {
      id: 'manager-seed-001',
      intern_ID: SITE_MANAGER_INTERN_ID,
      locations: { connect: SITES.slice(0, 3).map(site => ({ id: site.id })) },
    },
  })
  console.log('created site manager')

  // --- Scheduled days: Monday-Friday of this week, one shift per site ---
  // Today's shift (or an extra Saturday/Sunday shift) is in progress.
  const now = new Date()
  const siteIds = [...new Set(INTERNS.map(intern => intern.siteId))]
  const weekdays = days.slice(1, 6) // Monday .. Friday
  const weekend = now.getDay() === 0 || now.getDay() === 6

  /** `scheduledDays[siteId][weekdayIndex]` */
  const scheduledDays: Record<string, { id: string, start: Date, end: Date }[]> = {}
  let scheduledCount = 0

  for (const siteId of siteIds) {
    scheduledDays[siteId] = []

    for (const [index, day] of weekdays.entries()) {
      const id = `shift-seed-site${siteId}-day${index + 1}`
      const window = isSameDay(day, now) ? liveWindow(now) : null
      const start = window?.start ?? at(day, SHIFT_START_HOUR)
      const end = window?.end ?? at(day, SHIFT_END_HOUR)

      await prisma.scheduled_day.upsert({
        where: { id },
        update: { start_time: start, end_time: end, site_ID: siteId },
        create: { id, start_time: start, end_time: end, site_ID: siteId },
      })

      scheduledDays[siteId]!.push({ id, start, end })
      scheduledCount++
    }

    if (weekend) {
      const id = `shift-seed-site${siteId}-live`
      const { start, end } = liveWindow(now)

      await prisma.scheduled_day.upsert({
        where: { id },
        update: { start_time: start, end_time: end, site_ID: siteId },
        create: { id, start_time: start, end_time: end, site_ID: siteId },
      })

      scheduledDays[siteId]!.push({ id, start, end })
      scheduledCount++
    }
  }
  console.log(`created ${scheduledCount} scheduled days`)

  // --- Attendance for every shift that has already started ---
  let attendanceCount = 0

  for (const seed of INTERNS) {
    const shifts = scheduledDays[seed.siteId] ?? []

    for (const [index, shift] of shifts.entries()) {
      if (shift.start > now) continue // the shift has not happened yet

      const code = seed.pattern[index % seed.pattern.length] ?? 'P'
      const id = `att-${seed.id}-day${index + 1}`
      const ongoing = shift.start <= now && shift.end > now

      let status: Attendance_status = Attendance_status.PRESENT
      // Clock-in is relative to this shift's start. An in-progress shift has
      // no clock-out yet, so the intern still reads as checked in.
      let clockIn: Date | null = new Date(shift.start.getTime() - 2 * 60 * 1000)
      let clockOut: Date | null = ongoing ? null : shift.end

      if (code === 'L') {
        // Late is not a database status — it is a clock-in after the shift
        // started, and the API derives it from these two timestamps.
        clockIn = new Date(shift.start.getTime() + 14 * 60 * 1000)
      }
      else if (code === 'C') {
        status = Attendance_status.CALLED_OFF
        clockIn = null
        clockOut = null
      }
      else if (code === 'A') {
        status = Attendance_status.ABSENT
        clockIn = null
        clockOut = null
      }
      else if (code === 'V') {
        status = Attendance_status.COVERING_SHIFT
      }

      await prisma.attendance.upsert({
        where: { id },
        update: { status, clock_in_time: clockIn, clock_out_time: clockOut },
        create: {
          id,
          status,
          clock_in_time: clockIn,
          clock_out_time: clockOut,
          internID: seed.id,
          shift_ID: shift.id,
        },
      })
      attendanceCount++
    }
  }
  console.log(`created ${attendanceCount} attendance records`)

  // --- Shift requests ---
  // One fulfilled (Jane called off Tuesday, John covered it) and one pending,
  // so the swap flow has data on both sides.
  const site1 = scheduledDays['1'] ?? []
  const tuesday = site1[1]
  const upcoming = site1.find(shift => shift.start > now) ?? site1[site1.length - 1]

  if (tuesday) {
    const fulfilled = await prisma.shift_Request.upsert({
      where: { id: 'shift-req-fulfilled-001' },
      update: {},
      create: {
        id: 'shift-req-fulfilled-001',
        reason: "Doctor's appointment, can't make it",
        created_by_ID: 'intern-seed-001',
        picked_up_by_ID: 'intern-seed-002',
      },
    })

    await prisma.attendance.updateMany({
      where: { id: 'att-intern-seed-001-day2' },
      data: { shift_request_ID: fulfilled.id, status: Attendance_status.CALLED_OFF, clock_in_time: null, clock_out_time: null },
    })
    await prisma.attendance.updateMany({
      where: { id: 'att-intern-seed-002-day2' },
      data: { shift_request_ID: fulfilled.id, status: Attendance_status.COVERING_SHIFT },
    })
  }

  if (upcoming) {
    await prisma.shift_Request.upsert({
      where: { id: 'shift-req-pending-001' },
      update: {},
      create: {
        id: 'shift-req-pending-001',
        reason: 'Family event conflict',
        created_by_ID: 'intern-seed-001',
        picked_up_by_ID: null,
      },
    })
  }
  console.log('created shift requests')

  // --- Next shift pointers ---
  for (const seed of INTERNS) {
    const shifts = scheduledDays[seed.siteId] ?? []
    const live = shifts.find(shift => shift.start <= now && shift.end > now)
    const next = live ?? shifts.find(shift => shift.start > now) ?? shifts[0]
    if (!next) continue

    await prisma.intern.update({
      where: { id: seed.id },
      data: { next_shift_ID: next.id },
    })
  }
  console.log('linked next shifts')

  await applyRedcapSeed()

  console.log('done')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
