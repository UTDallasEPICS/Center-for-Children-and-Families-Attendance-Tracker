import 'dotenv/config'
import { pathToFileURL } from 'node:url'

const ATTENDANCE_FIELDS = [
  'week_checkin',
  'childatt_checkin',
  'absence_checkin',
  'parent_checkin___1',
  'parent_checkin___2',
  'parent_checkin___3',
  'parent_checkin___4',
  'parent_checkin___5',
  'parent_checkin___6',
  'parent_checkin___7',
  'parent_checkin___8',
  'parent_other_checkin',
  'otherchild_checkin',
  'otherkidrel_checkin',
  'agency_checkin',
  'notes_checkin',
  'weekly_attendance_complete',
] as const

/** REDCap export uses "0" for unchecked / incomplete; seed expects no check-in submitted. */
function isUnsetAttendanceValue(
  field: (typeof ATTENDANCE_FIELDS)[number],
  value: string,
): boolean {
  const v = value.trim()
  if (v === '') return true
  if (field === 'weekly_attendance_complete' && v === '0') return true
  if (field === 'otherchild_checkin' && v === '0') return true
  if (field.startsWith('parent_checkin___') && v === '0') return true
  return false
}

const FIXTURE_FAMILY_KEYS = [
  'sem',
  'reg_site',
  'chname_reg',
  'chlname_reg',
  'chdob_reg',
  'mfname_reg',
  'mlname_reg',
  'mphone_reg',
  'memail_reg',
  'note_family_info',
  'family_information_complete',
] as const

function fixtureRows(): Record<string, string>[] {
  return [
    {
      record_id: '1',
      redcap_event_name: 'week_1_arm_1',
      sem: '4',
      reg_site: '1',
      chname_reg: 'Alex',
      chlname_reg: 'Test',
      chdob_reg: '2019-03-15',
      mfname_reg: 'Morgan',
      mlname_reg: 'Test',
      mphone_reg: '555-010-0001',
      memail_reg: 'morgan.test@example.com',
      note_family_info: 'seed fixture',
      family_information_complete: '2',
    },
    {
      record_id: '2',
      redcap_event_name: 'week_1_arm_1',
      sem: '4',
      reg_site: '5',
      chname_reg: 'Blake',
      chlname_reg: 'Test',
      chdob_reg: '2020-11-02',
      mfname_reg: 'Jordan',
      mlname_reg: 'Test',
      mphone_reg: '555-010-0002',
      memail_reg: 'jordan.test@example.com',
      note_family_info: 'seed fixture',
      family_information_complete: '2',
    },
    {
      record_id: '3',
      redcap_event_name: 'week_1_arm_1',
      sem: '4',
      reg_site: '3',
      chname_reg: 'Casey',
      chlname_reg: 'Test',
      chdob_reg: '2021-07-20',
      mfname_reg: 'Riley',
      mlname_reg: 'Test',
      mphone_reg: '555-010-0003',
      memail_reg: 'riley.test@example.com',
      note_family_info: 'seed fixture',
      family_information_complete: '2',
    },
  ]
}

function requireEnv(name: 'REDCAP_API_URL' | 'REDCAP_API_TOKEN'): string {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`missing ${name}`)
  }
  return value
}

function encodeFormBody(fields: Record<string, string | string[]>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) {
      value.forEach((entry, index) => {
        params.append(`${key}[${index}]`, entry)
      })
    } else {
      params.append(key, value)
    }
  }
  return params.toString()
}

async function redcapPost(fields: Record<string, string | string[]>): Promise<string> {
  const url = requireEnv('REDCAP_API_URL')
  const token = requireEnv('REDCAP_API_TOKEN')

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: encodeFormBody({ token, returnFormat: 'json', ...fields }),
  })

  const bodyText = await response.text()

  if (!response.ok) {
    throw new Error(`${response.status} ${bodyText}`)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(bodyText)
  } catch {
    return bodyText
  }

  if (
    parsed &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    'error' in parsed &&
    typeof (parsed as { error: unknown }).error === 'string'
  ) {
    throw new Error(`${response.status} ${bodyText}`)
  }

  return bodyText
}

async function listRecordIds(): Promise<string[]> {
  const bodyText = await redcapPost({
    content: 'record',
    action: 'export',
    format: 'json',
    type: 'flat',
    fields: ['record_id'],
  })

  const rows = JSON.parse(bodyText) as Array<{ record_id?: string }>
  if (!Array.isArray(rows)) {
    throw new Error(`unexpected export body: ${bodyText}`)
  }

  const ids = new Set<string>()
  for (const row of rows) {
    const id = row.record_id?.trim()
    if (id) ids.add(id)
  }

  return [...ids].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}

async function assertSeedState(): Promise<string[]> {
  const exportFields = [
    'record_id',
    ...FIXTURE_FAMILY_KEYS,
    ...ATTENDANCE_FIELDS,
  ]

  const bodyText = await redcapPost({
    content: 'record',
    action: 'export',
    format: 'json',
    type: 'flat',
    fields: exportFields,
  })

  const rows = JSON.parse(bodyText) as Array<Record<string, string | undefined>>
  if (!Array.isArray(rows)) {
    throw new Error(`unexpected export body: ${bodyText}`)
  }

  const fixtureById = new Map(
    fixtureRows().map((row) => [row.record_id, row] as const),
  )

  const trim = (v: string | undefined) => (v ?? '').trim()

  for (const row of rows) {
    for (const field of ATTENDANCE_FIELDS) {
      if (!isUnsetAttendanceValue(field, trim(row[field]))) {
        throw new Error('attendance not empty')
      }
    }

    const recordId = trim(row.record_id)
    if (recordId && !['1', '2', '3'].includes(recordId)) {
      throw new Error('family fixture mismatch')
    }
  }

  for (const expectedId of ['1', '2', '3'] as const) {
    const expected = fixtureById.get(expectedId)!
    const week1Rows = rows.filter(
      (r) => trim(r.record_id) === expectedId && trim(r.redcap_event_name) === 'week_1_arm_1',
    )

    if (week1Rows.length !== 1) {
      throw new Error('family fixture mismatch')
    }

    const actual = week1Rows[0]!
    for (const key of FIXTURE_FAMILY_KEYS) {
      if (trim(actual[key]) !== expected[key]) {
        throw new Error('family fixture mismatch')
      }
    }
  }

  for (const row of rows) {
    const recordId = trim(row.record_id)
    const eventName = trim(row.redcap_event_name)

    if (!recordId || !['1', '2', '3'].includes(recordId)) continue

    const isWeek1Fixture =
      eventName === 'week_1_arm_1' && trim(row.record_id) === recordId

    if (isWeek1Fixture) continue

    for (const key of FIXTURE_FAMILY_KEYS) {
      if (trim(row[key])) {
        throw new Error('unexpected event row')
      }
    }
  }

  return ['1', '2', '3']
}

function printUsage(): never {
  console.error('usage: tsx scripts/seed-redcap.ts [--apply]')
  process.exit(1)
}

export async function applyRedcapSeed(): Promise<void> {
  requireEnv('REDCAP_API_URL')
  requireEnv('REDCAP_API_TOKEN')

  const ids = await listRecordIds()
  let deleted = 0

  if (ids.length > 0) {
    const deleteBody = await redcapPost({
      content: 'record',
      action: 'delete',
      records: ids,
    })
    const deleteCount = JSON.parse(deleteBody) as unknown
    if (typeof deleteCount !== 'number' || deleteCount !== ids.length) {
      throw new Error(`delete failed: expected ${ids.length}, got ${deleteBody}`)
    }
    deleted = deleteCount
  }

  await redcapPost({
    content: 'record',
    action: 'import',
    format: 'json',
    type: 'flat',
    overwriteBehavior: 'overwrite',
    forceAutoNumber: 'false',
    dateFormat: 'YMD',
    returnContent: 'ids',
    data: JSON.stringify(fixtureRows()),
  })

  const seedIds = await assertSeedState()

  console.log(`deleted: ${deleted}`)
  console.log(`record_ids: ${seedIds.join(' ')}`)
  console.log('apply: family seeded, attendance empty')
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2)
  if (args.length === 0) {
    const ids = await listRecordIds()
    console.log(`record_ids: ${ids.join(' ')}`.replace(/: $/, ':'))
    console.log('dry-run: no records changed')
    return
  }

  if (args.length !== 1 || args[0] !== '--apply') {
    printUsage()
  }

  await applyRedcapSeed()
}

function isCliEntry(): boolean {
  const entry = process.argv[1]
  if (!entry) return false
  return import.meta.url === pathToFileURL(entry).href
}

if (isCliEntry()) {
  runCli().catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err)
    console.error(message)
    process.exit(1)
  })
}