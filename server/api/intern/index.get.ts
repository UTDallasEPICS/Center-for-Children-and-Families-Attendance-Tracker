export default defineEventHandler(async (event) => {
  const query = getQuery(event)

  const where: any = {}

  if (query.ID) {
    where.id = query.ID as string
  }

  if (query.user_name) {
    where.user_name = {
      startsWith: query.user_name as string,
    }
  }

  try {
    const interns = await prisma.intern.findMany({
      where: Object.keys(where).length ? where : undefined,
      include: {
        attendance_history: {
          include: {
            scheduled_day: true,
          },
        },
      },
    })

    return interns
  } catch (error) {
    console.error('Intern API error:', error)

    throw createError({
      statusCode: 500,
      statusMessage: 'Unable to fetch interns',
    })
  }
})