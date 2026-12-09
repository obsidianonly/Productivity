# Bouncer update — design spec

Date: 2026-12-09 · Status: approved by the owner in chat ("ผ่าน", icon N)
Builds on `2026-12-08-velvet-rope-design.md`. Everything not mentioned here stays as it was.

## 1. Rename to BOUNCER, icon N

- Display name **Bouncer** everywhere the user can see it: launcher label, on-screen text, notifications,
  ticket, membership card, Wrapped poster, share text. The rope stays as the visual motif.
- `applicationId`, package and class names stay `com.velvetrope.app` so the new build installs as an
  update and keeps the user's data.
- Launcher icon = concept **N "Roped Phone"**: a dim phone outline with two brass stanchions and a
  pink velvet rope across it, on night background. Adaptive icon (background colour + vector
  foreground inside the 66 dp safe zone) plus a monochrome layer for Android 13 themed icons.
- Store note (not code): an older, unrelated Android app was also called "Bouncer"; a store listing
  should use a longer name such as "Bouncer: Screen Time Doorman".

## 2. Door hours (the bouncer's shifts)

- One schedule for all guarded apps (owner's choice).
- `Schedule(alwaysOn = true, shifts = [])`. When `alwaysOn` is false the bouncer is on duty only
  inside a shift. If `alwaysOn` is false and there are no shifts, the bouncer is never on duty (the
  screen warns about this).
- `Shift(days: Set<Int ISO 1=Mon..7=Sun>, start: minute of day, end: minute of day)`, max **4** shifts.
  - `start < end`: on duty that day from start to end.
  - `start > end`: overnight; belongs to the start day (Fri 21:00–01:00 covers Fri 21:00–24:00 and
    Sat 00:00–01:00).
  - `start == end`: all day on those days.
- `isOnDuty(LocalDateTime)` and `nextChange(LocalDateTime): LocalDateTime?` (next moment the answer
  flips, searched over the next 8 days; null if it never flips) live in `core` with unit tests.
- Off duty: the guard opens no gate, records no back doors and gives no penalties. Door shortcuts
  open the app straight away. Passes already granted run out normally (expiry, time's up and broken
  promises still apply, so a pass can't be used to dodge the rules).
- Shift starts while the user is already inside a guarded app without a pass:
  - Main door: the gate appears (the normal flow).
  - Bank-safe door: a quiet 5-minute window with **no penalty** and a "shift started, door's closing"
    notification; staying past it is a normal back-door entry.
- UI — "Door hours" screen, reached from Home (duty card) and Settings:
  - Two mode cards: "Always on duty" / "On a schedule".
  - Week chart: 7 rows (Mon–Sun) × 24 h, on-duty time drawn as glowing pink bars, a marker for "now".
  - Shift cards: day chips M T W T F S S, start → end (with "+1" when overnight), delete.
  - "Add a shift" plus quick presets: Work hours (Mon–Fri 9–17), Evenings (daily 20–24),
    Late night (daily 23–07), Weekends (Sat–Sun all day).
  - Times picked with the Material 3 time picker in a themed dialog.
- Home shows a duty card: "On duty · until 23:00" or "Off duty · back at 21:00", or "On duty 24/7".
- The guard notification says the same.

## 3. The Excuse Book

- Holds **3** custom excuses (owner's choice). The 5 house excuses are fixed and don't count.
- `SavedExcuse(key, label, addedAt, lastUsedAt, uses)`.
- Saying a custom excuse at the gate (or writing one in the book) saves it, or refreshes it if it's
  already there. When the book is full, the **least recently used** excuse is torn out to make room
  (owner's choice). The gate tells the user: "Big Mo tore out “Just one video” to make room."
- Book screen:
  - 3 ticket-shaped slots (filled or empty) and an "N / 3" counter.
  - Each saved excuse: label, "used N×", "last used <day>"; the least recently used one carries a
    "next to go" tag once the book is full.
  - Tear out (delete) with an Undo bar for a few seconds.
  - "Write one in advance" field that adds an excuse without going through the door.
  - The house excuses listed below as fixed.
- Gate: saved excuses are shown after the house ones, with a dashed brass border so they read as
  "yours". The old frequency-based custom list is removed.
- Migration: on first load of a state with no book, the book is seeded from history (custom excuses
  ordered by last use, newest 3).
- History keeps every excuse label even after it is torn out, so logs and Wrapped still read right.

## 4. Walk-away is the hero button

- On every gate step where leaving is possible (excuse, minutes, offer, waiting), the walk-away
  action is the biggest, brightest button: full width, mint "exit sign" gradient, Anton
  **WALK AWAY**, a subtitle with the reward ("+4 trust · Big Mo respects that"), an exit icon, a soft
  glow and a gentle breathing animation.
- Other actions step down: excuse/minute choices stay as tickets; "Deal" becomes an outlined brass
  button; "Push" becomes a text button.
- Time's up: **I'M OUT** uses the same hero style; "2 more minutes" stays secondary.

## 5. Excuse Wrapped, redesigned

- A 9:16 story poster built to be screenshotted and posted:
  - Header: BOUNCER wordmark, neon "EXCUSE WRAPPED", date range.
  - Hero: total **knocks** this week (knocks = door visits: let in + walked away + snuck in), with a
    one-line summary ("You walked away 12 times.").
  - **The door log**: top 4 apps by knocks — rank, app icon, name, knocks, a neon bar scaled to the
    busiest app, and "in · walked · snuck" split.
  - Top excuse on a brass ticket ("“I'm bored” ×7").
  - Bouncer portrait with the weekly verdict.
  - Footer: tier pill, promises-kept %, minutes granted, "bouncer" watermark.
- `WeeklyWrap` gains `knocks` and `doors: List<DoorTally(app, knocks, entered, walkedAway, backDoors, minutes)>`
  sorted by knocks, with unit tests. App labels and icons are resolved in the app layer.
- Share exports the poster at 1080×1920 for stories.

## 6. Testing

- `core` unit tests: schedule (same-day, overnight, all-day, empty schedule, `nextChange`), excuse
  book (save, refresh, LRU eviction with the evicted excuse reported, forget/restore, seeding),
  engine shift-start grace, wrap door tallies.
- Paparazzi screenshots: gate steps with the hero button, door hours, excuse book (full, with
  "next to go"), home duty card, new Wrapped poster, launcher icon.
