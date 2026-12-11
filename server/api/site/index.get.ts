import { SITES } from '#shared/sites'

/**
 * The sites a manager can switch between.
 *
 * Sites are the one exception to reading from the database: their source of
 * truth is REDCap and syncing it is unsolved, so this serves the same
 * hardcoded branch list the participant check-in page uses. Keeping it behind
 * an endpoint means the page does not change when the sync lands.
 */
export default defineEventHandler(() =>
  SITES.map(site => ({ id: site.id, label: site.label })),
)
