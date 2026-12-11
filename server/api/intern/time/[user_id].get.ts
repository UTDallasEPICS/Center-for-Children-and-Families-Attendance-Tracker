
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
      next_shift: {
        include: {
          location: true,
          attendance: {
            where: {
              internID: userID
            },
            orderBy: {
              clock_in_time: "desc"
            }
          }
        }
      }
    }
  })

  if (!intern) {
    throw createError({
      statusCode: 404,
      statusMessage: "Intern not found"
    })
  }

  const shift = intern.next_shift

  console.log("Shift found:", !!shift)
  console.log("Shift ID:", shift?.id)
  console.log("Attendance records:", shift?.attendance.length ?? 0)

  const shifts = shift ? [shift] : []

  console.log("====================================")

  return {
    shifts
  }
})
