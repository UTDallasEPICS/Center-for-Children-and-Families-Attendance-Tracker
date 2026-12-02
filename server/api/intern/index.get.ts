export default defineEventHandler(async (event) => {
    const query = getQuery(event)

    //filter object
    const where: any = {}

    if (query.ID) {
        where.id = query.ID as string
    }

    if (query.user_name) {
        where.user_name = {
            startsWith: query.user_name as string,
        }
    }

    // Fetch interns (all or filtered)
    const interns = await prisma.intern.findMany({
        where: Object.keys(where).length ? where : undefined,
    })

    return interns
})