# Component Documentation

---

## Checkbox

Native `<input type="checkbox">` with custom circular UI.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `boolean` | yes | Checked state (`v-model`) |
| `label` | `string` | no | Label text |
| `disabled` | `boolean` | no | Disables interaction |
| `id` | `string` | no | Defaults to auto-generated |
| `name` | `string` | no | For form submission |
| `value` | `string` | no | For form submission |

### Example

```vue
<Checkbox v-model="agreed" label="I agree to the terms" />

<!-- Disabled states -->
<Checkbox :model-value="false" :disabled="true" label="Unavailable" />
<Checkbox :model-value="true" :disabled="true" label="Pre-selected" />
```

---

## CheckboxGroup

Layout wrapper for `Checkbox` components. Fixes vertical gap between items at 8px. Does not manage selection state.

### Example

```vue
<CheckboxGroup>
  <Checkbox v-model="notifications" label="Email notifications" />
  <Checkbox v-model="marketing" label="Marketing emails" />
</CheckboxGroup>
```

---

## RadioGroup + Radio

Radio buttons must always be used together. `RadioGroup` manages selected state and passes it down to `Radio` children via provide/inject. Only one option can be selected at a time.

Do not use `Radio` outside of `RadioGroup` — it will always appear unchecked.

### RadioGroup Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `string \| number` | yes | Selected value (`v-model`) |
| `name` | `string` | yes | Shared `name` for all radio inputs |
| `disabled` | `boolean` | no | Disables all items in the group |
| `ariaLabel` | `string` | no | Accessible group label |
| `ariaLabelledby` | `string` | no | ID of element that labels the group |

### Radio Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `string \| number` | yes | Value matched against `RadioGroup`'s `modelValue` |
| `label` | `string` | no | Label text |
| `disabled` | `boolean` | no | Disables this item only |
| `id` | `string` | no | Defaults to auto-generated |

### Example

```vue
<RadioGroup v-model="guardian" name="guardian">
  <Radio value="mother" label="Mother" />
  <Radio value="father" label="Father" />
  <Radio value="grandparent" label="Grandparent" />
</RadioGroup>
```

### Disabled

```vue
<!-- Disable entire group -->
<RadioGroup v-model="guardian" name="guardian" :disabled="true">
  <Radio value="mother" label="Mother" />
  <Radio value="father" label="Father" />
</RadioGroup>

<!-- Disable individual items -->
<RadioGroup v-model="guardian" name="guardian">
  <Radio value="mother" label="Mother" />
  <Radio value="nanny" label="Nanny" :disabled="true" />
</RadioGroup>
```

---

## StatTile

White stat card with a large coloured numeral over a muted label. Sibling to `AttendanceBox`, which renders the same figures as a tinted box for the mobile layout. `StatTile` sizes itself from its container.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `count` | `number` | yes | The figure to display |
| `label` | `string` | yes | Caption beneath the figure |
| `tone` | `'present' \| 'late' \| 'calledOff' \| 'absent' \| 'neutral'` | no | Numeral colour. Defaults to `neutral` (body text) |
| `centered` | `boolean` | no | Centre the contents. Defaults to `false` |

### Example

```vue
<!-- Site Overview right rail -->
<div class="grid grid-cols-2 gap-4">
  <StatTile :count="6" label="Present" tone="present" centered />
  <StatTile :count="2" label="Late" tone="late" centered />
</div>

<!-- Intern detail stat row -->
<StatTile :count="28" label="Hours worked" />
```

---

## WorkerTable

The desktop Site Overview roster: one row per worker across six columns (name, contact, email, attendance, last attended, status). Use `ListComponent` instead for avatar card rows on mobile.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `workers` | `Worker[]` | yes | Rows to render. See `types/attendance.ts` |
| `emptyMessage` | `string` | no | Shown when `workers` is empty |
| `attendanceHistoryOpen` | `boolean` | no | `v-model`. Set to `true` when a row is activated. The attendance view is not rendered here — the table only declares that it should open |

### Events

| Event | Payload | Description |
|-------|---------|-------------|
| `row-click` | `Worker` | A row was clicked or activated by keyboard |

### Example

```vue
<WorkerTable
  v-model:attendance-history-open="attendanceHistoryOpen"
  :workers="visibleWorkers"
  @row-click="attendanceWorker = $event"
/>
```

---

## AttendanceStrip

> Not mounted anywhere yet — kept for whoever builds the attendance check-in view.

A run of per-day attendance outcomes, in two renderings.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `days` | `AttendanceDay[]` | yes | Days to render, oldest first |
| `variant` | `'compact' \| 'detailed'` | no | `compact` (default) is a dense swatch strip; `detailed` is a lettered badge per day with weekday and date |
| `highlightLast` | `boolean` | no | Ring the final day as the most recent shift |

### Example

```vue
<!-- Dense strip under a name in a roster list -->
<AttendanceStrip :days="worker.days" />

<!-- "Last 11 shifts" card -->
<AttendanceLegend />
<AttendanceStrip :days="recentDays" variant="detailed" highlight-last />
```

---

## AttendanceLegend

Colour key for `AttendanceStrip`'s detailed variant. Takes no props — it reads `ATTENDANCE_STATUSES` from `app/utils/attendance.ts`. Kept separate so the strip can be embedded without a legend where space is tight.

### Example

```vue
<AttendanceLegend />
```

---

## CheckInCodeCard

Button that fetches the site's daily check-in code from `GET /api/site/code/[site_id]` and reveals it as a row of tiles. The code is generated and stored server-side and reused until it expires at the end of the current shift. It is fetched only when a manager asks for it, so it is not left on screen for passers-by. Changing site clears it.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `siteId` | `string` | yes | The site to fetch a code for |
| `label` | `string` | no | Button caption. Default `Show Daily Check-In Code` |

### Example

```vue
<CheckInCodeCard :site-id="selectedSiteId" />
```

---

## WorkerFilter

The roster's status filter: All Workers / Present / Late / Called Off / Absent. The options are a fixed property of the control, so they live in the component rather than in a data module. Wraps `Dropdown`.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `WorkerFilterOption` | no | Selected option (`v-model`). Defaults to All Workers |
| `widthClass` | `string` | no | Passed through to `Dropdown` |

### Example

```vue
<WorkerFilter v-model="selectedFilter" width-class="w-48" />
```

---

## Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `code` | `string` | yes | The site's daily code. Each character renders as its own tile |
| `label` | `string` | no | Button caption. Defaults to `Show Daily Check-In Code` |

### Example

```vue
<CheckInCodeCard :code="DAILY_CHECK_IN_CODE" />
```

---

## AvatarComponent

Circular avatar with initials or an image, plus an optional status dot.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `avatarUrl` | `string` | no | Image source. Falls back to `initials` |
| `initials` | `string` | no | Up to two letters |
| `status` | `'green' \| 'yellow' \| 'red'` | no | Status dot colour. Omit for no dot |
| `checkedIn` | `boolean` | no | When `false` (the default), draws an orange "needs check-in" ring. Pass `true` to suppress it |
| `bgClass` | `string` | no | Background utility for the initials circle. Defaults to a neutral grey |
| `sizeClass` | `string` | no | Sizing utilities. Defaults to the 48–80px card avatar; compact rows pass e.g. `w-8 h-8` |
| `textClass` | `string` | no | Font size for the initials. Defaults to `text-base` |

### Example

```vue
<!-- Compact table row -->
<AvatarComponent
  :initials="worker.initials"
  :bg-class="worker.avatarClass"
  size-class="w-8 h-8"
  text-class="text-xs"
  :checked-in="true"
/>
```

---

## AttendanceBox

Tinted attendance stat box used by the mobile Site Overview. Sibling to `StatTile` (the white desktop card). It fills the width it is given, so a row of four fits any phone.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `count` | `number` | no | The figure to display. Defaults to `0` |
| `attType` | `'Present' \| 'Late' \| 'CalledOff' \| 'Absent'` | no | Which status to tint and label. Defaults to `Present` |

The displayed caption comes from `statusLabel()` in `app/utils/attendance.ts`, so it stays in step with the legend and the desktop pills.

### Example

```vue
<div class="flex gap-2 px-4">
  <AttendanceBox :count="totals.present" att-type="Present" />
  <AttendanceBox :count="totals.late" att-type="Late" />
  <AttendanceBox :count="totals.calledOff" att-type="CalledOff" />
  <AttendanceBox :count="totals.absent" att-type="Absent" />
</div>
```

---

## WorkerAccordionList

The mobile Site Overview roster: one row per worker (name, check-in label, status icon, chevron), expanding in place to show that worker's most recent shift and a button to open the full attendance sheet.

Use `WorkerTable` for the desktop columns, and `ListComponent` where an avatar-led row is wanted.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `workers` | `Worker[]` | yes | Rows to render. See `types/attendance.ts` |
| `emptyMessage` | `string` | no | Shown when `workers` is empty |
| `attendanceHistoryOpen` | `boolean` | no | `v-model`. Set to `true` when "View full attendance" is tapped. The attendance view is not rendered here |

### Events

| Event | Payload | Description |
|-------|---------|-------------|
| `view-attendance` | `Worker` | "View full attendance" was tapped inside an expanded row |

Only one row is expanded at a time; tapping an open row collapses it.

### Example

```vue
<WorkerAccordionList
  v-model:attendance-history-open="attendanceHistoryOpen"
  :workers="visibleWorkers"
  empty-message="No workers match this filter."
  @view-attendance="attendanceWorker = $event"
/>
```

---

## AttendanceHistoryPlaceholder

Stand-in for the attendance check-in view, which is owned by another team member and is not implemented here. The roster components expose an `attendanceHistoryOpen` boolean saying the attendance view should open; this banner acknowledges that request until the real view exists. Swap it out when that lands — the flag it binds to does not change.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `boolean` | yes | Whether the banner is showing (`v-model`) |
| `workerName` | `string \| null` | no | Named in the banner's second line |

### Example

```vue
<AttendanceHistoryPlaceholder
  v-model="attendanceHistoryOpen"
  :worker-name="attendanceWorker?.name"
/>
```

---

## FullScreenPopup

Full-screen white overlay with a centred title and a dismiss control.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `modelValue` | `boolean` | yes | Open state (`v-model`) |
| `title` | `string` | yes | Centred header text |
| `closeIcon` | `'back' \| 'close'` | no | `back` (default) puts a chevron on the left; `close` puts an X on the right, for sheets that dismiss rather than navigate back |

Page scrolling is locked while open, and restored on close or unmount.

### Example

```vue
<FullScreenPopup v-model="isOpen" title="Attendance" close-icon="close">
  <!-- sheet contents -->
</FullScreenPopup>
```

## Data flow

The Site Manager page reads everything from the database:

| Source | What it serves |
|---|---|
| `GET /api/site` | The site dropdown. The one hardcoded list — sites come from REDCap and syncing them is unsolved, so this serves `shared/sites.ts`, the same branch list the participant check-in page uses. Its ids are also `Location.id`. |
| `GET /api/site/roster/[site_id]` | The roster, the four stat counts and the reporting week. Always the current week, Sunday–Saturday, derived from "now". |
| `GET /api/site/code/[site_id]` | The daily check-in code. |

`app/utils/roster.ts` maps the API response (`RosterWorker`, ISO timestamps, no labels) to the `Worker` view model the components render, which is where initials, avatar colours, date formats and captions are decided. `app/utils/attendance.ts` maps a status to its colour tokens.

`late` is not a database status: `server/utils/roster.ts` derives it by comparing a clock-in against the scheduled start, and `COVERING_SHIFT` reads as present.

Seed the database with `pnpm db:seed`, or `pnpm db:reset` to empty every table first. Both seed shifts for the current week, so the page always has data to show.
