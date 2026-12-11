export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  console.log('[GET /api/locations] Raw query:', query)

  const search = typeof query.name === 'string' ? query.name.trim() : ''
  console.log('[GET /api/locations] Parsed search filter:', search || '(none)')

  try {
    const locations = await prisma.location.findMany({
      where: search
        ? {
            location_name: {
              startsWith: search,
              mode: 'insensitive',
            },
          }
        : undefined,
      orderBy: { location_name: 'asc' },
    })

    console.log(`[GET /api/locations] Found ${locations.length} location(s):`, locations)

    return locations
  } catch (error) {
    console.error('[GET /api/locations] Error fetching locations:', error)

    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch locations',
      cause: error,
    })
  }
})