import type { AttendanceStatus, StatTone } from '@app-types/attendance'

/**
 * Single source of truth for how an attendance status is presented.
 *
 * `color` / `bg` reference the semantic tokens declared in the `@theme`
 * block of `app/assets/css/main.css`, so changing a brand colour there
 * updates every strip, pill, tile and badge at once.
 */
interface StatusPresentation {
  /** Human-readable name, used for legends and pills. */
  label: string
  /** Single-letter badge glyph used by the detailed attendance strip. */
  letter: string
  /** Foreground colour token. */
  color: string
  /** Tinted background colour token. */
  bg: string
}

const STATUS_PRESENTATION: Record<AttendanceStatus, StatusPresentation> = {
  present: {
    label: 'Present',
    letter: 'P',
    color: 'var(--color-success)',
    bg: 'var(--color-success-bg)',
  },
  late: {
    label: 'Late',
    letter: 'L',
    color: 'var(--color-warning)',
    bg: 'var(--color-warning-bg)',
  },
  calledOff: {
    label: 'Called off',
    letter: 'C',
    color: 'var(--color-callOff)',
    bg: 'var(--color-callOff-bg)',
  },
  absent: {
    label: 'Absent',
    letter: 'A',
    color: 'var(--color-error)',
    bg: 'var(--color-error-bg)',
  },
}

/** Every status in legend / filter display order. */
export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'present',
  'late',
  'calledOff',
  'absent',
]

/** Look up the presentation for a status. */
export function statusPresentation(status: AttendanceStatus): StatusPresentation {
  return STATUS_PRESENTATION[status]
}

/** Human-readable name for a status, e.g. `Called off`. */
export function statusLabel(status: AttendanceStatus): string {
  return STATUS_PRESENTATION[status].label
}

/** Inline style for a tinted pill or badge (background + foreground). */
export function statusPillStyle(status: AttendanceStatus): string {
  const { color, bg } = STATUS_PRESENTATION[status]
  return `background: ${bg}; color: ${color};`
}

/** Inline style for a solid swatch, e.g. a legend dot or heat-strip cell. */
export function statusSwatchStyle(status: AttendanceStatus): string {
  return `background: ${STATUS_PRESENTATION[status].color};`
}

/**
 * Foreground colour for a stat tile numeral. `neutral` falls back to the
 * primary text token so tiles like "Hours worked" read as plain figures.
 */
export function toneColor(tone: StatTone): string {
  if (tone === 'neutral') return 'var(--color-text-main)'
  return STATUS_PRESENTATION[tone].color
}

/**
 * Tint for an attendance-rate pill. High rates read as healthy, low rates
 * as a problem the site manager should look at.
 */
export function attendanceRateStyle(percent: number): string {
  if (percent >= 95) return statusPillStyle('present')
  if (percent >= 85) return statusPillStyle('late')
  return statusPillStyle('absent')
}
