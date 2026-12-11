// seed.ts
// Run this with: npx prisma db seed
// It sets up some baseline data so we're not starting from a completely empty
// database every time we reset migrations during development.
// Also resets REDCap test records (same as scripts/seed-redcap.ts --apply).

import 'dotenv/config'
import { applyRedcapSeed } from '../scripts/seed-redcap'
import { PrismaClient, Attendance_status } from '../prisma/generated/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'

const adapter = new PrismaBetterSqlite3({ url: process.env['DATABASE_URL'] ?? 'file:./prisma/dev.db' })
const prisma = new PrismaClient({ adapter })

async function main() {
  // --- Admin ---
  const admin = await prisma.admin.upsert({
    where: { id: 'admin-seed-001' },
    update: {},
    create: {
      id: 'admin-seed-001',
      name: 'Admin User',
      email: 'admin@utdallas.edu',
    },
  })
  console.log('created admin:', admin.email)

  // --- Location ---
  const location = await prisma.location.upsert({
    where: { id: 'location-seed-001' },
    update: {},
    create: {
      id: 'location-seed-001',
      location_name: 'UTD Play With Me - Site A',
      address: '800 W Campbell Rd, Richardson, TX 75080',
      attendance_code: null,
      code_expires_at: null,
    },
  })
  console.log('created location:', location.location_name)

  // --- Regular intern ---
  const intern = await prisma.intern.upsert({
    where: { id: 'intern-seed-001' },
    update: {},
    create: {
      id: 'intern-seed-001',
      user_name: 'Jane Doe',
      user_email: 'jane.doe@utdallas.edu',
      user_phone: '555-100-0001',
    },
  })
  console.log('created intern:', intern.user_name)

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
      intern_ID: managerIntern.id,
      locations: {
        connect: { id: location.id },
      },
    },
  })
  console.log('created site manager:', managerIntern.user_name)

  // --- Additional interns ---
  // 10 additional interns for testing the intern directory and other pages.
  const additionalInterns = [
    {
      id: 'intern-seed-003',
      user_name: 'Emily Johnson',
      user_email: 'emily.johnson@utdallas.edu',
      user_phone: '555-100-0003',
    },
    {
      id: 'intern-seed-004',
      user_name: 'Michael Brown',
      user_email: 'michael.brown@utdallas.edu',
      user_phone: '555-100-0004',
    },
    {
      id: 'intern-seed-005',
      user_name: 'Sarah Davis',
      user_email: 'sarah.davis@utdallas.edu',
      user_phone: '555-100-0005',
    },
    {
      id: 'intern-seed-006',
      user_name: 'David Wilson',
      user_email: 'david.wilson@utdallas.edu',
      user_phone: '555-100-0006',
    },
    {
      id: 'intern-seed-007',
      user_name: 'Jessica Martinez',
      user_email: 'jessica.martinez@utdallas.edu',
      user_phone: '555-100-0007',
    },
    {
      id: 'intern-seed-008',
      user_name: 'Daniel Anderson',
      user_email: 'daniel.anderson@utdallas.edu',
      user_phone: '555-100-0008',
    },
    {
      id: 'intern-seed-009',
      user_name: 'Ashley Taylor',
      user_email: 'ashley.taylor@utdallas.edu',
      user_phone: '555-100-0009',
    },
    {
      id: 'intern-seed-010',
      user_name: 'Matthew Thomas',
      user_email: 'matthew.thomas@utdallas.edu',
      user_phone: '555-100-0010',
    },
    {
      id: 'intern-seed-011',
      user_name: 'Olivia Garcia',
      user_email: 'olivia.garcia@utdallas.edu',
      user_phone: '555-100-0011',
    },
    {
      id: 'intern-seed-012',
      user_name: 'James Martinez',
      user_email: 'james.martinez@utdallas.edu',
      user_phone: '555-100-0012',
    },
  ]

  for (const newIntern of additionalInterns) {
    await prisma.intern.upsert({
      where: { id: newIntern.id },
      update: {},
      create: newIntern,
    })
  }

  console.log('created additional interns:', additionalInterns.length)

  // --- Scheduled days ---
  // Standard shifts run 9 AM - 12 PM CST (15:00-18:00 UTC).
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
          id: `shift-seed-00${i + 1}`,
          start_time: shiftStart(base),
          end_time: shiftEnd(base),
          site_ID: location.id,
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