# Bouncer Update Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship spec `docs/superpowers/specs/2026-12-09-bouncer-update-design.md`: rename to Bouncer with icon N, door hours, a 3-slot Excuse Book, a hero WALK AWAY button and a shareable Excuse Wrapped with a per-app door log.

**Architecture:** Rules live in the pure-Kotlin `core` build (TDD, runs locally). The Android `app` only renders and wires them; it compiles in GitHub Actions only, so every app task ends with a Paparazzi screenshot that is reviewed from the CI release.

**Tech Stack:** Kotlin 2.1, kotlinx-serialization 1.7.3, JUnit (kotlin.test), Jetpack Compose + Material3 (BOM 2024.12.01), Paparazzi 1.3.5.

## Global Constraints

- applicationId, package and class names stay `com.velvetrope.app` / `com.velvetrope.core` (update installs over the old build, data kept).
- Visible name: **Bouncer**. Wordmark text: **BOUNCER**.
- Excuse Book capacity **3**; full book evicts the **least recently used** excuse.
- Max **4** shifts; one schedule for all guarded apps.
- New `DoorState` fields must have defaults so old saved JSON still decodes.
- Core tests: `./gradlew -p core test --max-workers=1` from the repo root. Android builds only in CI.
- Commit trailer: `Co-Authored-By` + `Claude-Session` lines.

---

### Task 1: Schedule (core)

**Files:** Create `core/src/main/kotlin/com/velvetrope/core/Schedule.kt`, `core/src/test/kotlin/com/velvetrope/core/ScheduleTest.kt`; modify `Model.kt` (`DoorState.schedule: Schedule = Schedule()`).

**Produces:**
- `@Serializable data class Shift(days: Set<Int>, start: Int, end: Int)` with `allDay`, `overnight`.
- `@Serializable data class Schedule(alwaysOn: Boolean = true, shifts: List<Shift> = emptyList())` with `isOnDuty(at: LocalDateTime): Boolean`, `nextChange(at: LocalDateTime): LocalDateTime?`, `companion MAX_SHIFTS = 4`.
- `object ShiftPresets { WORK_HOURS, EVENINGS, LATE_NIGHT, WEEKENDS; all: List<Pair<String, Shift>> }`.

- [ ] Tests: same-day shift (in/out/edges), overnight belongs to start day (Fri 21–01 covers Sat 00:30, not Sun 00:30), all-day, `alwaysOn`, empty scheduled = never on duty, `nextChange` for in/out/overnight/alwaysOn(null)/empty(null), JSON round trip with an old state lacking `schedule`.
- [ ] Run, see fail; implement (candidate instants = each shift's start/end and each midnight over the next 8 days, first one whose duty differs); run, see pass; commit.

### Task 2: Excuse Book (core)

**Files:** Create `core/.../ExcuseBook.kt`, `core/.../ExcuseBookTest.kt`; modify `Model.kt` (`excuseBook: List<SavedExcuse> = emptyList()`, `bookSeeded: Boolean = false`).

**Produces:** `@Serializable data class SavedExcuse(key, label, addedAt: Long, lastUsedAt: Long, uses: Int = 0)`;
`object ExcuseBook { CAPACITY = 3; data class Result(book, evicted: SavedExcuse?); use(book, excuse, now): Result; write(book, text, now): Result; forget(book, key); restore(book, saved): Result; nextToGo(book): SavedExcuse?; ordered(book); seed(events): List<SavedExcuse>; isCustom(key) }`.

- [ ] Tests: use adds/refreshes (uses+1, label updated), presets ignored, 4th excuse evicts LRU and reports it, write adds with uses 0, forget + restore round trip, nextToGo only when full, seed keeps newest 3 by last use with counts.
- [ ] Fail → implement → pass → commit.

### Task 3: Engine quiet window + wrap door log (core)

**Files:** modify `DoorEngine.kt` (`quietWindow(state, app, now)`: back-door pass, no event, no penalty), `WeeklyWrap.kt` (`knocks`, `doors: List<DoorTally>`, `busiestApp` by knocks); tests in `DoorEngineTest.kt`, `WeeklyWrapTest.kt`.

- [ ] Tests: quiet window keeps trust and events, expiry while inside becomes a normal back door (−5); wrap knocks = 7 for the sample week and doors = [tiktok 4 (in 2 / walked 1 / snuck 1), youtube 2 …] sorted by knocks.
- [ ] Fail → implement → pass → commit.

### Task 4: Rename + icon N (app)

- [ ] `strings.xml` app_name "Bouncer"; replace every visible "Velvet Rope"/"VELVET ROPE" (StatusCard, Ticket, Wrapped, Onboarding, Home, Settings, Permission, Notifier, share text, README).
- [ ] Icon N: `ic_launcher_foreground.xml` (phone outline, two brass posts, pink rope sag), background `#0B0710`, monochrome layer; Paparazzi `launcher_icon` snapshot.

### Task 5: Door hours (app)

- [ ] GuardService: `onDuty = schedule.isOnDuty(now)`; off duty → no gate, no back door; passes still expire. Off→on while inside a guarded app without a pass: main door shows gate, bank-safe calls `quietWindow` + "shift started" alert.
- [ ] GateActivity / door shortcuts: off duty opens the app directly.
- [ ] Notifier guard text: "On duty · until 23:00" / "Off duty · back at 21:00" / "On duty 24/7".
- [ ] `ui/hours/DoorHours.kt`: mode cards, week chart, shift cards with day chips, presets, add shift, M3 TimePicker dialog. Home duty card + Settings row. `Screen.HOURS`.
- [ ] Paparazzi: `door_hours`, `home` with duty card.

### Task 6: Excuse Book (app)

- [ ] `DoorRepository` seeds the book once (`bookSeeded`).
- [ ] Gate: choices = presets + `ExcuseBook.ordered(book)` (dashed brass border); custom excuse said → `ExcuseBook.use`; eviction note "Big Mo tore out “X” to make room."
- [ ] `ui/book/ExcuseBookScreen.kt`: 3 ticket slots, N/3, uses, last used, "next to go", tear out + Undo snackbar, write-ahead field, house excuses. `Screen.BOOK`, Settings + Home entry.
- [ ] Paparazzi: `excuse_book_full`, `gate_excuse` with saved chips.

### Task 7: Hero WALK AWAY (app)

- [ ] `HeroExitButton` (full width, mint gradient, Anton "WALK AWAY", reward subtitle, exit icon, glow, breathing scale unless `animate=false`).
- [ ] Excuse/minutes/offer/waiting use it; Deal → outlined brass; Push → text button; TimesUp "I'M OUT" hero.
- [ ] Paparazzi: existing gate snapshots re-reviewed.

### Task 8: Excuse Wrapped poster (app)

- [ ] `WrapPoster` 9:16: header wordmark + neon EXCUSE WRAPPED + dates; hero knocks + summary; door log top 4 (rank, icon, name, knocks, neon bar, in/walked/snuck); top excuse ticket; verdict with portrait; footer tier/kept%/minutes/watermark.
- [ ] Share renders the poster at 1080×1920.
- [ ] Paparazzi: `wrapped_poster`.

### Task 9: CI + review

- [ ] Push, wait for CI, download screenshots, review, fix, repeat until green and polished. Publish APK.
