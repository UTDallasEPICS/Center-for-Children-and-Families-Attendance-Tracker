/**
 * The program's sites (REDCap "branches").
 *
 * The source of truth for sites is a separate REDCap database and syncing it
 * into our own is unsolved, so this list is hardcoded — the same ten values
 * and ids used by the participant check-in page on branch
 * `164-Implement-Participant-checkin-page`. The ids double as `Location.id`
 * in our database, so a seeded location and a future synced one are the same
 * row to every query.
 *
 * This is the one piece of Site Manager data that is not read from the
 * database; everything else comes from Prisma.
 */
export interface SiteOption {
  /** Matches `Location.id`. */
  id: string
  /** Shown in the site dropdown. */
  label: string
  address: string
}

export const SITES: SiteOption[] = [
  { id: '1', label: 'Tue 10am Prairie Creek Branch Library (Pleasant Grove)', address: '9609 Lake June Rd, Dallas, TX 75217' },
  { id: '2', label: 'Wed 10am St. Mark Smyth Pastoral Center in Plano', address: '1800 E Spring Creek Pkwy, Plano, TX 75074' },
  { id: '3', label: 'Wed 6pm For Oak Cliff', address: '1808 S Good Latimer Expy, Dallas, TX 75226' },
  { id: '4', label: 'Thu Vickery Meadow Success Center', address: '5550 Ridgecrest Rd, Dallas, TX 75231' },
  { id: '5', label: 'Sat 10am UT Dallas Callier Center Richardson', address: '811 Synergy Park Blvd, Richardson, TX 75080' },
  { id: '6', label: 'Sat 10am For Oak Cliff', address: '1808 S Good Latimer Expy, Dallas, TX 75226' },
  { id: '7', label: 'Sat 10am UT Dallas Callier Center Richardson Mandarin', address: '811 Synergy Park Blvd, Richardson, TX 75080' },
  { id: '8', label: 'Wed 10am Hampton Illinois Branch Library', address: '2951 S Hampton Rd, Dallas, TX 75224' },
  { id: '9', label: 'Fri 10am Bachman Lake Branch Library', address: '9480 Webb Chapel Rd, Dallas, TX 75220' },
  { id: '10', label: 'Thu Vickery Meadow Success Center - Refugee Program - Sat 10am', address: '5550 Ridgecrest Rd, Dallas, TX 75231' },
]

/** Look up a site by its id. */
export function findSite(id: string): SiteOption | undefined {
  return SITES.find(site => site.id === id)
}
