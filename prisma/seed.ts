
// seed.ts
// Run this with: npx prisma db seed
// It sets up some baseline data so we're not starting from a completely empty
// database every time we reset migrations during development.
// Also resets REDCap test records (same as scripts/seed-redcap.ts --apply).

import 'dotenv/config'
import { applyRedcapSeed } from '../scripts/seed-redcap'
import { PrismaClient, Attendance_status } from '../prisma/generated/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'

const adapter = new PrismaBetterSqlite3({
  url: process.env['DATABASE_URL'] ?? 'file:./prisma/dev.db',
})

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

  // --- Locations ---
  const locationsData = [
    {
      id: 'location-seed-001',
      location_name: 'UTD Play With Me - Site A',
      address: '800 W Campbell Rd, Richardson, TX 75080',
    },
    {
      id: 'location-seed-002',
      location_name: 'UTD Play With Me - Site B',
      address: '800 W Campbell Rd, Richardson, TX 75080',
    },
    {
      id: 'location-seed-003',
      location_name: 'UTD Play With Me - Site C',
      address: '800 W Campbell Rd, Richardson, TX 75080',
    },
    {
      id: 'location-seed-004',
      location_name: 'UTD Play With Me - Site D',
      address: '800 W Campbell Rd, Richardson, TX 75080',
    },
  ]

  const locations = await Promise.all(
    locationsData.map((loc) =>
      prisma.location.upsert({
        where: { id: loc.id },
        update: {},
        create: {
          ...loc,
          attendance_code: null,
          code_expires_at: null,
        },
      })
    )
  )

  console.log('created locations:', locations.length)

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

  // --- Site manager intern ---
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

  // --- Additional interns ---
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

  // --- Site managers ---
  // One site manager assigned to each location.
  const managerAssignments = [
    {
      managerId: 'manager-seed-001',
      internId: managerIntern.id,
      locationIndex: 0,
    },
    {
      managerId: 'manager-seed-002',
      internId: 'intern-seed-003',
      locationIndex: 1,
    },
    {
      managerId: 'manager-seed-003',
      internId: 'intern-seed-004',
      locationIndex: 2,
    },
    {
      managerId: 'manager-seed-004',
      internId: 'intern-seed-005',
      locationIndex: 3,
    },
  ]

  for (const assignment of managerAssignments) {
    await prisma.site_Manager.upsert({
      where: { id: assignment.managerId },
      update: {},
      create: {
        id: assignment.managerId,
        intern_ID: assignment.internId,
        locations: {
          connect: {
            id: locations[assignment.locationIndex].id,
          },
        },
      },
    })
  }

  console.log('created site managers:', managerAssignments.length)

  // --- Scheduled days ---
  // Shifts run 9 AM - 12 PM CDT (15:00-18:00 UTC).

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

  const shiftStart = (base: Date) => {
    const d = new Date(base)
    d.setUTCHours(15, 0, 0, 0)
    return d
  }

  const shiftEnd = (base: Date) => {
    const d = new Date(base)
    d.setUTCHours(18, 0, 0, 0)
    return d
  }

  // Ten distinct scheduled days distributed across all locations.
  const shiftDates = [
    daysAgo(63),
    daysAgo(56),
    daysAgo(49),
    daysAgo(42),
    daysAgo(35),
    daysAgo(28),
    daysAgo(21),
    daysAgo(14),
    daysAgo(7),
    daysAhead(7),
  ]

  const scheduledDays = await Promise.all(
    shiftDates.map((base, i) =>
      prisma.scheduled_day.upsert({
        where: { id: `shift-seed-${String(i + 1).padStart(3, '0')}` },
        update: {},
        create: {
          id: `shift-seed-${String(i + 1).padStart(3, '0')}`,
          start_time: shiftStart(base),
          end_time: shiftEnd(base),
          site_ID: locations[i % locations.length].id,
        },
      })
    )
  )

  console.log('created scheduled days:', scheduledDays.length)

  // --- Attendance history for ALL interns ---
  // 12 interns x 10 attendance events = 120 records.

  const allInterns = [
    intern,
    managerIntern,
    ...await Promise.all(
      additionalInterns.map((newIntern) =>
        prisma.intern.findUniqueOrThrow({
          where: { id: newIntern.id },
        })
      )
    ),
  ]

  // Ten events per intern.
  const attendanceStatuses = [
    Attendance_status.PRESENT,
    Attendance_status.PRESENT,
    Attendance_status.PRESENT,
    Attendance_status.ABSENT,
    Attendance_status.CALLED_OFF,
    Attendance_status.PRESENT,
    Attendance_status.PRESENT,
    Attendance_status.ABSENT,
    Attendance_status.PRESENT,
    Attendance_status.PRESENT,
  ]

  let totalAttendanceRecords = 0

  for (let internIndex = 0; internIndex < allInterns.length; internIndex++) {
    const currentIntern = allInterns[internIndex]

    for (let eventIndex = 0; eventIndex < 10; eventIndex++) {
      const status =
        attendanceStatuses[
          (eventIndex + internIndex) % attendanceStatuses.length
        ]

      const isPresent = status === Attendance_status.PRESENT

      const attendanceId =
        `att-seed-${String(internIndex + 1).padStart(3, '0')}-${String(eventIndex + 1).padStart(2, '0')}`

      await prisma.attendance.upsert({
        where: { id: attendanceId },
        update: {},
        create: {
          id: attendanceId,
          status,
          clock_in_time: isPresent
            ? shiftStart(shiftDates[eventIndex])
            : null,
          clock_out_time: isPresent
            ? shiftEnd(shiftDates[eventIndex])
            : null,
          internID: currentIntern.id,
          shift_ID: scheduledDays[eventIndex].id,
        },
      })

      totalAttendanceRecords++
    }
  }

  console.log(
    `created ${totalAttendanceRecords} attendance records for ${allInterns.length} interns`
  )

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

  // Attach the fulfilled request to the corresponding attendance records.
  await prisma.attendance.update({
    where: {
      id: 'att-seed-001-07',
    },
    data: {
      shift_request_ID: fulfilledRequest.id,
    },
  })

  await prisma.attendance.update({
    where: {
      id: 'att-seed-002-07',
    },
    data: {
      status: Attendance_status.COVERING_SHIFT,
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

  await prisma.attendance.update({
    where: {
      id: 'att-seed-001-08',
    },
    data: {
      shift_request_ID: pendingRequest.id,
    },
  })

  console.log('created pending shift request')

  // --- Next shift pointers ---
  await prisma.intern.update({
    where: { id: intern.id },
    data: { next_shift_ID: scheduledDays[9].id },
  })

  await prisma.intern.update({
    where: { id: managerIntern.id },
    data: { next_shift_ID: scheduledDays[9].id },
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
