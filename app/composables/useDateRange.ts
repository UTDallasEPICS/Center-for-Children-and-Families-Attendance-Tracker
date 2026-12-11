import { getLocalTimeZone, parseDate, today } from '@internationalized/date'
import type { DateValue } from '@internationalized/date'

const formatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })

/**
 * Shared date range for the whole dashboard.
 * Every component that calls this gets the same state, so changing the range
 * in the picker updates anything else that reads it.
 */
export function useDateRange() {
  const tz = getLocalTimeZone()

  // Stored as 'YYYY-MM-DD' strings so useState can serialize them between server and client.
  // Default: the last two weeks, ending today.
  const startISO = useState('date-range-start', () => today(tz).subtract({ weeks: 2 }).toString())
  const endISO = useState('date-range-end', () => today(tz).toString())

  // v-model-friendly range for calendars and pickers
  const range = computed<{ start: DateValue, end: DateValue }>({
    get: () => ({ start: parseDate(startISO.value), end: parseDate(endISO.value) }),
    set: (val: { start?: DateValue, end?: DateValue }) => {
      if (!val.start || !val.end) return
      startISO.value = val.start.toString()
      endISO.value = val.end.toString()
    }
  })

  // Plain JS Dates for filtering data
  const startDate = computed(() => parseDate(startISO.value).toDate(tz))

  // Last millisecond of the end day, so the end date itself is included
  const endDate = computed(
    () => new Date(parseDate(endISO.value).add({ days: 1 }).toDate(tz).getTime() - 1)
  )

  // e.g. "Nov 23, 2026 – Dec 7, 2026"
  const label = computed(() => `${formatter.format(startDate.value)} – ${formatter.format(endDate.value)}`)

  function isInRange(value?: string | Date | null): boolean {
    if (!value) return false
    const t = new Date(value).getTime()
    if (Number.isNaN(t)) return false
    return t >= startDate.value.getTime() && t <= endDate.value.getTime()
  }

  return { range, startDate, endDate, label, isInRange }
}