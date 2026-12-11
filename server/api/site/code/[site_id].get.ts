export default defineEventHandler(async (event) => {
  const site_id = event.context.params?.site_id as string

  if (!site_id) {
    throw createError({
      statusCode: 400,
      statusMessage: "Site ID is required"
    })
  }

  const site = await prisma.location.findUnique({
    where: {
      id: site_id
    }
  })

  if (!site) {
    throw createError({
      statusCode: 404,
      statusMessage: "Site not found"
    })
  }

  const now = new Date()

  // In progress: already started, not yet ended. A later shift does not count.
  const activeShift = await prisma.scheduled_day.findFirst({
    where: {
      site_ID: site_id,
      start_time: { lte: now },
      end_time: { gt: now },
    },
    orderBy: {
      start_time: "asc"
    }
  })

  if (!activeShift) {
    throw createError({
      statusCode: 404,
      statusMessage: "No active scheduled shift found for this site"
    })
  }

  // A code belongs to this shift only. A code minted for another window is replaced.
  const sameShift = site.code_expires_at?.getTime() === activeShift.end_time.getTime()
  const expired = !site.code_expires_at || now >= site.code_expires_at

  let code = site.attendance_code

  if (!code || expired || !sameShift) {
    const chars = "0123456789"

    code = Array.from({ length: 4 }, () =>
      chars[Math.floor(Math.random() * chars.length)]
    ).join("")

    await prisma.location.update({
      where: {
        id: site_id
      },
      data: {
        attendance_code: code,
        code_expires_at: activeShift.end_time
      }
    })
  }

  setHeader(event, "Content-Type", "text/plain")

  return code
})