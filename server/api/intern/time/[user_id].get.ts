
export default defineEventHandler(async (event) => {
  const userID = event.context.params?.user_id as string

  if (!userID) {
    throw createError({
      statusCode: 400,
      statusMessage: "Missing user_id parameter"
    })
  }

  console.log("========== GET ATTENDANCE ==========")
  console.log("Intern ID:", userID)

  const intern = await prisma.intern.findUnique({
    where: {
      id: userID
    },
    include: {
      next_shift: true
    }
  })

  if (!intern) {
    throw createError({
      statusCode: 404,
      statusMessage: "Intern not found"
    })
  }

  const now = new Date()
  const siteId = intern.next_shift?.site_ID

  // Unfinished shifts at this intern's site. The in-progress one sorts first
  // because it started earlier than anything still ahead.
  const shifts = siteId
    ? await prisma.scheduled_day.findMany({
        where: {
          site_ID: siteId,
          end_time: { gt: now },
        },
        orderBy: { start_time: "asc" },
        include: {
          location: true,
          attendance: {
            where: { internID: userID },
            orderBy: { clock_in_time: "desc" },
          },
        },
      })
    : []

  const active = shifts.find(shift => shift.start_time <= now)

  console.log("Shift found:", shifts.length > 0)
  console.log("Active shift ID:", active?.id ?? null)
  console.log("Attendance records:", active?.attendance.length ?? 0)
  console.log("====================================")

  return {
    shifts
  }
})
