# Velvet Rope — design spec

Date: 2026-12-08 · Status: approved by delegation (owner asked Claude to decide and build end to end)

## 1. What it is

An Android app that puts a **bouncer** in front of distracting apps (TikTok, Instagram, YouTube…).
When the user opens one, the bouncer asks why, remembers every excuse, bargains over minutes,
makes repeat visitors wait longer, and holds them to their word. Behaviour changes a
**Guest Status** (trust score) that makes the bouncer friendlier or stricter.

English only, sold worldwide. Working title "Velvet Rope" (a nightclub's queue rope); rename before store release if needed.

### Why it beats one sec

one sec shows the same calm breathing pause every time, so people learn to tap through it.
Velvet Rope never feels the same twice and has consequences:

| | one sec | Velvet Rope |
|---|---|---|
| Pause before the app | Same breathing screen | A character with lines that react to you |
| Memory | Counts opens | Remembers *excuses* ("4th 'just 5 min' today") |
| Time limits | Optional | Negotiated pass, then the bouncer checks you left on time |
| Consequences | None | Trust score → VIP lane or a stricter door |
| Repeat opens | Same pause | Sticky door: 0 → 5 → 15 → 30 → 45 → 60 s |
| Sharing | — | Weekly "Excuse Wrapped" poster |
| Android permission | AccessibilityService (breaks Thai banking apps) | No AccessibilityService at all |

## 2. Decisions

| Topic | Decision | Why |
|---|---|---|
| Platform | Android 8.0+ (minSdk 26, target 35), Kotlin + Jetpack Compose | Owner chose Android first |
| AI | None. Scripted persona lines with slot templates | Most phones lack usable on-device LLMs; zero cost, instant |
| App-open detection | `UsageStatsManager` polled every 700 ms by a foreground service; paused while the screen is off | Avoids AccessibilityService (bank apps + Play policy) |
| Showing the gate | **Main door**: "Display over other apps" permission lets the service start the Gate activity on top of the app. **Bank-safe door**: no overlay; home-screen "door" shortcuts open the Gate first; opening the app any other way is a "back door" entry, caught by usage stats and answered with a notification and a trust penalty | Some Thai banks also block overlay apps; users get a one-tap fallback |
| Storage | One JSON state file in app storage, written atomically; events kept 35 days | Small data, no database needed |
| Accounts / cloud | None | Privacy, zero running cost |

## 3. Features (all in v1)

1. **Excuse memory.** Gate asks "What's the occasion?" with excuse chips (Just 5 minutes, Bored, Replying to someone, Work thing, Checking one thing) plus "Something else…" free text. Each excuse is counted per day; the bouncer quotes the count back.
2. **Promise keeping / Guest Status.** Every entry is a pass with a promised length. When it expires the bouncer checks whether the user left. Results move the trust score.
3. **Personas.** Four bouncers, all free in v1: **Big Mo** (club bouncer, default), **Nana** (disappointed grandma), **Sarge** (drill sergeant), **Ambrose** (sarcastic butler). Same rules, different lines.
4. **Negotiation.** User asks for 2/5/10/20 minutes; the bouncer counters based on status and visits today. User can take the deal, push (gets what they asked, costs trust, longer wait), or walk away.
5. **Sticky door.** Wait before the rope opens grows with entries today.
6. **Excuse Wrapped.** Weekly poster: visits, walk-aways, promises kept %, top excuse, status, persona verdict. Shareable as an image.

## 4. Rules (pure Kotlin, unit tested)

**Trust score** 0–100, starts at 60.

| Event | Δ |
|---|---|
| Walked away at the door | +4 |
| Promise kept (left before pass expired) | +3 |
| Left within 60 s grace after expiry | +1 |
| Pushed for more than the offer | −2 |
| Asked for extra time at "time's up" | −3 |
| Back-door entry (bank-safe mode) | −5 |
| Promise broken (still inside 60 s after expiry) | −8 |

**Tiers:** Blacklisted < 20 ≤ On Thin Ice < 40 ≤ Regular < 70 ≤ VIP < 90 ≤ Legend.

**Sticky door wait** by entries already granted today: 0, 5, 15, 30, 45, 60 s (cap 60).
VIP and Legend use one step lower; On Thin Ice and Blacklisted one step higher.

**Negotiation** (requested `r` minutes, entries today `n`):
- Legend / VIP: `r`
- Regular: `r` if `n < 3`, else `min(r, 5)`
- On Thin Ice: `max(2, r / 2)`
- Blacklisted: `2`
Push always grants `r`, adds −2 trust and one extra sticky step.

**Passes.** One active pass per guarded app. Re-entering the same app before the pass expires needs no gate.

## 5. Architecture

```
core/  (pure Kotlin JVM library — all rules, no Android)
  model: Persona, Excuse, DoorEvent, DoorState, Pass, Tier, DoorMode
  Trust, StickyDoor, Negotiator, DoorEngine (state transitions)
  LineBook + Scripts (persona lines, templates, no-repeat picker)
  WeeklyWrap (stats for the poster)
app/   (Android)
  data/DoorRepository      StateFlow<DoorState>, JSON persistence, mutex
  guard/GuardService       foreground service, polling, pass expiry, back-door detection
  guard/ForegroundDetector UsageStatsManager events → current package
  guard/Permissions, DoorShortcuts, Notifier, BootReceiver
  ui/theme                 colours, fonts, shapes
  ui/components            NeonSign, VelvetRope (animated), AdmitTicket, StatusCard, PersonaAvatar
  ui/onboarding, ui/home, ui/gate (GateActivity), ui/wrapped, ui/settings
```

UI screens are stateless composables (state in, callbacks out) so they render in screenshot tests.

## 6. Screens

1. **Onboarding:** "Your phone just hired a bouncer" → pick a bouncer → pick the guest list (launcher apps, common distractions preselected) → permissions (Usage access; Main door or Bank-safe; notifications).
2. **Home ("The Door"):** neon sign, persona greeting, Guest Status membership card with meter, tonight's numbers (let in / walked away / promises kept), today's excuse tally, guest list, door mode, Excuse Wrapped button.
3. **Gate (over the app):** spotlight + velvet background, persona avatar in a brass ring, typewriter speech bubble, excuse chips → minute chips → counter-offer → sticky countdown ring → rope unhooks → "ADMIT ONE" ticket. "I'll pass" always visible. Variant: **Time's up** ("I'm out" / "2 more minutes").
4. **Excuse Wrapped:** 9:16 poster + Share.
5. **Settings:** persona, guest list, door mode, permission health, battery-optimisation tip, reset stats.

## 7. Visual identity

Nightclub door at night, not a wellness app.

- Colours: night `#0B0710`, surfaces `#17101F` / `#221830`, velvet `#8E1238 → #C2185B`, brass `#E9B872`, neon pink `#FF3D8B`, neon cyan `#3DF2FF`, text `#F5EFF7` / `#B9A9C6`. Tier colours: Legend iridescent, VIP brass, Regular cyan, Thin Ice amber `#FFB547`, Blacklisted red `#FF4D4D`.
- Type: **Anton** (condensed poster caps) for headings and numbers, **DM Sans** for body. Both SIL OFL, bundled.
- Signature elements: glowing neon sign with subtle flicker; brass stanchions with a drooping velvet rope drawn on Canvas that unhooks and swings when entry is granted; ticket-stub chips; an "ADMIT ONE" pass; a metallic membership card for Guest Status.

## 8. Error handling

- Missing Usage access → Home shows a red "The door is unguarded" banner with a fix button; service does not start.
- Overlay permission missing in Main mode → banner offering to grant it or switch to Bank-safe.
- Service killed (OEM battery savers) → restarts on app open and on boot; Settings links to battery-optimisation settings.
- Corrupt state file → keep a `.bak`, fall back to defaults rather than crash.
- Detector glitches (empty query windows, future timestamps) → ignore empty windows, keep last known app, drop future-stamped events.

## 9. Testing and delivery

- `core` unit tests (JUnit) run locally and in CI.
- Paparazzi screenshot tests render every screen in CI; images are reviewed.
- GitHub Actions builds the debug APK (signed with a committed debug key so updates install over each other) and publishes it, with screenshots, to a `latest-build` pre-release.
- The owner installs the APK on a Galaxy S25 Ultra and checks Thai banking apps with both door modes.

## 10. Out of scope for v1

iOS, any AI, accounts or sync, paid persona store (structure only), Play Store release signing and listing, localisation, tablets-specific layouts.
