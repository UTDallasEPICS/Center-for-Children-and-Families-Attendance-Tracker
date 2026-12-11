//import {toPublicId} from '~/utils/publicId'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const semester = Number(query.semester)
  const location = Number(query.location)
  const week = Number(query.week)
  if (!Number.isInteger(semester) || !Number.isInteger(location) || !Number.isInteger(week)) {
    throw createError({ statusCode: 400, statusMessage: 'semester, location, and week are required' })
  }

  // Gets participants for location + semester and also the ones that have checked in for the week. Then combines them.
  const [participants, checkedInIds] = await Promise.all([
    getCheckInParticipants(semester, location),
    getWeekCheckIns(week),
  ])

  return participants.map(p => ({
    id: toPublicId(p.recordId, semester, location),
    name: p.name,
    dob: p.dob,
    phone: p.phone,
    email: p.email,
    checkedIn: checkedInIds.has(String(p.recordId)),
    semester: p.sem,
    location,
    week,
  }))
})