
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const internID = event.context.params?.user_id as string
  const { check_in_type, check_in_code } = body
  const curr_date = new Date()

  console.log("\n========== ATTENDANCE REQUEST ==========")
  console.log("Intern ID:", internID)
  console.log("Action:", check_in_type ? "CHECK IN" : "CHECK OUT")
  console.log("Submitted code:", check_in_code)

  try {
    // 1. Find intern and next shift
    const intern = await prisma.intern.findUnique({
      where: { id: internID },
      include: {
        next_shift: {
          include: {
            location: true
          }
        }
      }
    })

    let activeShift = intern?.next_shift ?? null

    console.log("\n========== INTERN DEBUG ==========")
    console.log("Intern found:", !!intern)
    console.log("Active shift found:", !!activeShift)
    console.log("Active location found:", !!activeShift?.location)
    console.log("Shift ID:", activeShift?.id)
    console.log("==================================")

    if (!intern) {
      throw createError({
        statusCode: 404,
        statusMessage: "Intern not found"
      })
    }

    if (!activeShift) {
      throw createError({
        statusCode: 400,
        statusMessage: "No scheduled shift found"
      })
    }

    // 2. Check active shift time

    // Skip shift-time validation during development
if (!import.meta.dev) {
  if (
    curr_date < activeShift.start_time ||
    curr_date > activeShift.end_time
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: "No active shift at this time"
    })
  }
}

console.log(
  "Shift time validation:",
  import.meta.dev ? "SKIPPED (DEVELOPMENT)" : "ENFORCED (PRODUCTION)"
)

    // if (
    //   curr_date < activeShift.start_time ||
    //   curr_date > activeShift.end_time
    // ) {
    //   throw createError({
    //     statusCode: 400,
    //     statusMessage: "No active shift at this time"
    //   })
    // }

    // 3. Validate attendance code
    // 3. Validate attendance code
    const actualCode = activeShift.location.attendance_code
    const inputCode = check_in_code

    if (!import.meta.dev) {
      console.log("\n========== PIN DEBUG ==========")
      console.log("Submitted code:", inputCode)
      console.log("Database attendance code:", actualCode)
      console.log("PIN MATCH:", inputCode === actualCode)
      console.log("===============================")

      if (check_in_type) {
        if (!actualCode || actualCode !== inputCode) {
          throw createError({
            statusCode: 400,
            statusMessage: "Invalid attendance code"
          })
        }

        if (
          activeShift.location.code_expires_at &&
          curr_date > activeShift.location.code_expires_at
        ) {
          throw createError({
            statusCode: 400,
            statusMessage: "Attendance code has expired"
          })
        }
      }
    }

    console.log(
      "Attendance code validation:",
      import.meta.dev ? "SKIPPED (DEVELOPMENT)" : "ENFORCED (PRODUCTION)"
    )
    // 4. Find existing attendance
    let attendance = await prisma.attendance.findFirst({
      where: {
        internID,
        shift_ID: activeShift.id
      },
      orderBy: {
        clock_in_time: "desc"
      }
    })

    console.log("\n========== ATTENDANCE LOOKUP ==========")
    console.log("Existing attendance found:", !!attendance)
    console.log("Attendance ID:", attendance?.id)
    console.log("Clock-in time:", attendance?.clock_in_time)
    console.log("Clock-out time:", attendance?.clock_out_time)
    console.log("=======================================")

    // 5. CHECK IN
    if (check_in_type) {
      if (attendance) {
        console.log("Updating existing attendance record...")

        attendance = await prisma.attendance.update({
          where: { id: attendance.id },
          data: {
            clock_in_time: curr_date,
            clock_out_time: null,
            status: "PRESENT"
          }
        })
      } else {
        console.log("Creating new attendance record...")

        attendance = await prisma.attendance.create({
          data: {
            internID,
            shift_ID: activeShift.id,
            clock_in_time: curr_date,
            status: "PRESENT"
          }
        })
      }

      console.log("\n========== CHECK-IN SUCCESS ==========")
      console.log("Attendance ID:", attendance.id)
      console.log("Clock-in time:", attendance.clock_in_time)
      console.log("======================================")

    } else {
      // 6. CHECK OUT
      if (!attendance?.clock_in_time) {
        throw createError({
          statusCode: 400,
          statusMessage: "Cannot check out before checking in"
        })
      }

      if (attendance.clock_out_time) {
        throw createError({
          statusCode: 400,
          statusMessage: "Already checked out"
        })
      }

      console.log("Updating clock-out time...")

      attendance = await prisma.attendance.update({
        where: { id: attendance.id },
        data: {
          clock_out_time: curr_date
        }
      })

      console.log("\n========== CHECK-OUT SUCCESS ==========")
      console.log("Attendance ID:", attendance.id)
      console.log("Clock-out time:", attendance.clock_out_time)
      console.log("=======================================")
    }

    console.log("\n========== API SUCCESS ==========")
    console.log("Attendance successfully saved")
    console.log("Action:", check_in_type ? "CHECK IN" : "CHECK OUT")
    console.log("================================\n")

    return attendance

  } catch (error: any) {
    console.error("\n========== API FAILED ==========")
    console.error("Intern ID:", internID)
    console.error("Error:", error.statusMessage || error.message)
    console.error("================================\n")

    throw error
  }
})
