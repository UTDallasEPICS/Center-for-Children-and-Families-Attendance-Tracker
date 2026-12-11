import { postToRedcap } from '../../utils/redcap'

// ── Settings ─────────────────────────────────────────────
// Each week is its own event: week_1_arm_1, week_2_arm_1, ...
const weekEvent = (week: number) => `week_${week}_arm_1`
const PARENT_CODES = ['1', '2', '3', '4', '5', '6', '7', '8']
// ─────────────────────────────────────────────────────────

interface WeeklyAnswers {
  attended: '1' | '2'    // childatt_checkin: 1 Yes, 2 No
  absenceReason?: string // absence_checkin
  parents?: string[]     // parent_checkin (checkbox codes)
  parentOther?: string   // parent_other_checkin
  otherChild?: '1' | '2' // otherchild_checkin: 1 Yes, 2 No
  otherChildRel?: string // otherkidrel_checkin
  agency?: string        // agency_checkin
  notes?: string         // notes_checkin
}

interface Body {
  id: string
  semester: number
  location: number
  week: number
  answers: WeeklyAnswers
}

/** POST /api/attendance/weeklyCheckInForm — saves the weekly check-in to REDCap. */
export default defineEventHandler(async (event) => {
  // Only signed-in staff can check children in
  
  /* const userId = event.context.auth?.user?.id
  if (!userId) {
    throw createError({ statusCode: 401, statusMessage: 'You must be signed in to check in' })
  }
f
  */

  const { id, semester, location, week, answers: a } = await readBody<Body>(event)

  // ── Validate ─────────────────────────────────────────────
  if (!id || !Number.isInteger(semester) || !Number.isInteger(location)   || !Number.isInteger(week) || week < 1 || week > 12 || !a) {
    throw createError({ statusCode: 400, statusMessage: 'id, semester, location, week (1–12) and answers are required' })
  }

  // Resolve the opaque public id to the real REDCap record id to be able to write back into RedCap
  const participants = await getCheckInParticipants(semester, location)
  const match = participants.find(
    (p) => toPublicId(p.recordId, semester, location) === id,
  )
  if (!match) {
    throw createError({ statusCode: 404, statusMessage: 'Participant not found' })
  }
  const recordId = String(match.recordId)
  
  if (a.attended !== '1' && a.attended !== '2') {
    throw createError({ statusCode: 400, statusMessage: 'Please check whether the family attended or not' })
  }

  const attended = a.attended === '1'
  const parents = (a.parents ?? []).filter(c => PARENT_CODES.includes(c))

  if (attended && parents.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Please select who brought the child' })
  }

  if (attended && a.otherChild !== '1' && a.otherChild !== '2') {
    throw createError({ statusCode: 400, statusMessage: 'Please check whether another child came' })
  }

  // clean answers so edits don't leave old data in REDCap
  const clean = (s?: string) => (s ?? '').trim()

  const row: Record<string, string> = {
    record_id: recordId,
    redcap_event_name: weekEvent(week),
    week_checkin: String(week),
    childatt_checkin: a.attended,
    absence_checkin: attended ? '' : clean(a.absenceReason),
    parent_other_checkin: attended && parents.includes('8') ? clean(a.parentOther) : '',
    otherchild_checkin: attended ? a.otherChild! : '',
    otherkidrel_checkin: attended && a.otherChild === '1' ? clean(a.otherChildRel) : '',
    agency_checkin: clean(a.agency),
    notes_checkin: clean(a.notes)
    }

  for (const code of PARENT_CODES) {
    row[`parent_checkin___${code}`] = attended && parents.includes(code) ? '1' : '0'
  }

  const result = (await postToRedcap({
    content: 'record',
    action: 'import',
    format: 'json',
    type: 'flat',
    overwriteBehavior: 'overwrite', // lets blanks clear old answers
    data: JSON.stringify([row]),
    returnContent: 'count',
    returnFormat: 'json',
  })) as { count?: number | string }

  if (Number(result?.count) !== 1) {
    throw createError({ statusCode: 502, statusMessage: 'REDCap did not save the check-in' })
  }
  

  return { ok: true, week }//, checkedInBy: userId }
})