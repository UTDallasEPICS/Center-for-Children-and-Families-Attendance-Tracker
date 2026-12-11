// seed.ts
//   npx prisma db seed              add/update the seeded rows, leave everything else
//   npx prisma db seed -- --reset   wipe every table first, then seed from scratch
//   pnpm db:seed / pnpm db:reset    the same two, as package scripts
//
// Everything here is anchored to the CURRENT week (Sunday-Saturday), so the
// Site Manager page always has this week's shifts to report on no matter when
// the seed is run. Nothing is hardcoded to a fixed calendar range.
// Also resets REDCap test records (same as scripts/seed-redcap.ts --apply).

import 'dotenv/config'
import { applyRedcapSeed } from '../scripts/seed-redcap'
import { PrismaClient, Attendance_status } from '../prisma/generated/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { SITES } from '../shared/sites'
import { currentWeek, weekDays } from '../shared/week'

const adapter = new PrismaBetterSqlite3({ url: process.env['DATABASE_URL'] ?? 'file:./prisma/dev.db' })
const prisma = new PrismaClient({ adapter })

const RESET = process.argv.includes('--reset')

/** Shifts run 9 AM - 12 PM local time. */
const SHIFT_START_HOUR = 9
const SHIFT_END_HOUR = 12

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
  const admin = await prisma.admin.upsert({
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
  const managerIntern = await prisma.intern.upsert({
    where: { id: 'intern-seed-002' },
    update: {},
    create: {
      id: 'intern-seed-002',
      user_name: 'John Smith',
      user_email: 'john.smith@utdallas.edu',
      user_phone: '555-100-0002',
    },
  })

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
  const siteIds = [...new Set(INTERNS.map(intern => intern.siteId))]
  const weekdays = days.slice(1, 6) // Monday .. Friday

  /** `scheduledDays[siteId][weekdayIndex]` */
  const scheduledDays: Record<string, { id: string, start: Date, end: Date }[]> = {}

  for (const siteId of siteIds) {
    scheduledDays[siteId] = []

    for (const [index, day] of weekdays.entries()) {
      const id = `shift-seed-site${siteId}-day${index + 1}`
      const start = at(day, SHIFT_START_HOUR)
      const end = at(day, SHIFT_END_HOUR)

      await prisma.scheduled_day.upsert({
        where: { id },
        update: { start_time: start, end_time: end, site_ID: siteId },
        create: { id, start_time: start, end_time: end, site_ID: siteId },
      })

      scheduledDays[siteId]!.push({ id, start, end })
    }
  }
  console.log(`created ${siteIds.length * weekdays.length} scheduled days`)

  // --- Attendance for every shift that has already started ---
  const now = new Date()

  const daysAgo = (n: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() - n)
    return d
  }

  const daysAhead = (n: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() + n)
    return d
  }

  const shiftStart = (base: Date, utcHour = 15) => {
    const d = new Date(base)
    d.setUTCHours(utcHour, 0, 0, 0)
    return d
  }

  const shiftEnd = (base: Date, utcHour = 18) => {
    const d = new Date(base)
    d.setUTCHours(utcHour, 0, 0, 0)
    return d
  }

  const shiftDates = [
    daysAgo(28),
    daysAgo(21),
    daysAgo(14),
    daysAgo(7),
    daysAhead(7),
  ]

  const scheduledDays = await Promise.all(
    shiftDates.map((base, i) =>
      prisma.scheduled_day.upsert({
        where: { id: `shift-seed-00${i + 1}` },
        update: {},
        create: {
          id,
          status,
          clock_in_time: clockIn,
          clock_out_time: clockOut,
          internID: seed.id,
          shift_ID: shift.id,
        },
      })
    )
  )

  // Dedicated shift on December 20, 2026 from 9:00 AM - 11:00 AM CST (15:00-17:00 UTC).
  const dec20Base = new Date(Date.UTC(2026, 11, 20))
  const dec20Shift = await prisma.scheduled_day.upsert({
    where: { id: 'shift-seed-dec20-001' },
    update: {},
    create: {
      id: 'shift-seed-dec20-001',
      start_time: shiftStart(dec20Base, 15),
      end_time: shiftEnd(dec20Base, 17),
      site_ID: location.id,
    },
  })
  scheduledDays.push(dec20Shift)

  console.log('created scheduled days:', scheduledDays.length)

  // --- Intern attendance history ---
  const internAttendanceRecords = [
    {
      id: 'att-intern-001',
      shiftIdx: 0,
      status: Attendance_status.ABSENT,
      clock_in_time: null,
      clock_out_time: null,
    },
    {
      id: 'att-intern-002',
      shiftIdx: 1,
      status: Attendance_status.CALLED_OFF,
      clock_in_time: null,
      clock_out_time: null,
    },
    {
      id: 'att-intern-003',
      shiftIdx: 2,
      status: Attendance_status.PRESENT,
      clock_in_time: shiftStart(shiftDates[2]),
      clock_out_time: shiftEnd(shiftDates[2]),
    },
  ]

  for (const rec of internAttendanceRecords) {
    await prisma.attendance.upsert({
      where: { id: rec.id },
      update: {},
      create: {
        id: rec.id,
        status: rec.status,
        clock_in_time: rec.clock_in_time,
        clock_out_time: rec.clock_out_time,
        internID: intern.id,
        shift_ID: scheduledDays[rec.shiftIdx].id,
      },
    })
  }
  console.log('created intern attendance history')

  // --- Site manager attendance history ---
  const managerAttendanceRecords = [
    {
      id: 'att-mgr-001',
      shiftIdx: 0,
      status: Attendance_status.ABSENT,
      clock_in_time: null,
      clock_out_time: null,
    },
    {
      id: 'att-mgr-002',
      shiftIdx: 1,
      status: Attendance_status.CALLED_OFF,
      clock_in_time: null,
      clock_out_time: null,
    },
    {
      id: 'att-mgr-003',
      shiftIdx: 2,
      status: Attendance_status.PRESENT,
      clock_in_time: shiftStart(shiftDates[2]),
      clock_out_time: shiftEnd(shiftDates[2]),
    },
  ]

  for (const rec of managerAttendanceRecords) {
    await prisma.attendance.upsert({
      where: { id: rec.id },
      update: {},
      create: {
        id: rec.id,
        status: rec.status,
        clock_in_time: rec.clock_in_time,
        clock_out_time: rec.clock_out_time,
        internID: managerIntern.id,
        shift_ID: scheduledDays[rec.shiftIdx].id,
      },
    })
  }
  console.log('created site manager attendance history')

  // --- Fulfilled shift request ---
  const fulfilledRequest = await prisma.shift_Request.upsert({
    where: { id: 'shift-req-fulfilled-001' },
    update: {},
    create: {
      id: 'shift-req-fulfilled-001',
      reason: "Doctor's appointment, can't make it",
      created_by_ID: intern.id,
      picked_up_by_ID: managerIntern.id,
    },
  })

  await prisma.attendance.upsert({
    where: { id: 'att-intern-004' },
    update: {},
    create: {
      id: 'att-intern-004',
      status: Attendance_status.CALLED_OFF,
      clock_in_time: null,
      clock_out_time: null,
      internID: intern.id,
      shift_ID: scheduledDays[3].id,
      shift_request_ID: fulfilledRequest.id,
    },
  })

  await prisma.attendance.upsert({
    where: { id: 'att-mgr-004' },
    update: {},
    create: {
      id: 'att-mgr-004',
      status: Attendance_status.COVERING_SHIFT,
      clock_in_time: shiftStart(shiftDates[3]),
      clock_out_time: shiftEnd(shiftDates[3]),
      internID: managerIntern.id,
      shift_ID: scheduledDays[3].id,
      shift_request_ID: fulfilledRequest.id,
    },
  })
  console.log('created fulfilled shift request')

  // --- Pending shift request ---
  const pendingRequest = await prisma.shift_Request.upsert({
    where: { id: 'shift-req-pending-001' },
    update: {},
    create: {
      id: 'shift-req-pending-001',
      reason: 'Family event conflict',
      created_by_ID: intern.id,
      picked_up_by_ID: null,
    },
  })

  await prisma.attendance.upsert({
    where: { id: 'att-intern-005' },
    update: {},
    create: {
      id: 'att-intern-005',
      status: Attendance_status.ABSENT,
      clock_in_time: null,
      clock_out_time: null,
      internID: intern.id,
      shift_ID: scheduledDays[4].id,
      shift_request_ID: pendingRequest.id,
    },
  })
  console.log('created pending shift request')

  // --- Next shift pointers ---
  const upcomingShifts = scheduledDays
    .filter((shift) => shift.start_time > now)
    .sort((a, b) => a.start_time.getTime() - b.start_time.getTime())

  const nextShift = upcomingShifts[0] ?? null

  await prisma.intern.update({
    where: { id: intern.id },
    data: { next_shift_ID: nextShift?.id ?? null },
  })

  await prisma.intern.update({
    where: { id: managerIntern.id },
    data: { next_shift_ID: nextShift?.id ?? null },
  })
  console.log('linked next shift for intern and site manager')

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
  //new text so i can recommit the changes