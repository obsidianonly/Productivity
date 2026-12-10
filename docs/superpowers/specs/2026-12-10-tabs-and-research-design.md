# Round 6: tabs, a shorter Tab, research at the right moment (0.8.0)

Approved by the user on 2026-12-10 ("อนุมัติ"), with one addition: the research list in Back office should be grouped, readable on tap, and illustrated.

## Global constraints

- English UI. No AI, no AccessibilityService, no internet permission, no new libraries.
- Illustrations are drawn in code (Compose Canvas) in the app's palette. No photos, no downloaded images.
- Trust rules, gate flow and stored data stay compatible: new `DoorState` fields have defaults.
- Version 8 / "0.8.0".

## 1. Card: no crack

`StatusCard` stops drawing the crack when the card is at risk. The nervous shake and the "N pts to drop" text stay.

## 2. Four tabs with a bottom bar

| Tab | Label | Content |
|---|---|---|
| Door | Door | Unstaffed warning (if any), bouncer + greeting, card, today's 3 tiles, lockdown card, today's log (folded to 3) |
| The Tab | The Tab | The compact receipt (section 3) |
| Wrapped | Wrapped | Poster, SHARE, What the bouncer noticed |
| Back office | Back office | Grouped settings (below) |

**Bar.** Custom, not Material: night surface, brass hairline on top, four icons drawn in code (door, receipt, star poster, key). Selected item: brass icon and label with a soft glow pill behind it; others faint. A light haptic tick on switch (respects the haptics setting). Tabs crossfade (no slide).

**Back office groups.**
- THE DOOR: three tiles (Door hours with on/off duty, Guest list with icons and how many have a daily limit, Excuse Book n/3), each opening its screen
- YOUR BOUNCER: persona picker · Sounds & haptics toggles
- WHAT THE BOUNCER NEEDS: the permission checklist
- ABOUT: The research › (three of its pictures fanned out) · House rules (folded, Show/Hide) · Privacy · version

**Sub-screens.** Guest list, Door hours, Excuse Book and The research open full screen with a back arrow; the bar is hidden there. Back returns to the tab they came from.

**Back button.** On a sub-screen: back to its tab. On The Tab, Wrapped or Back office: to Door. On Door: leaves the app.

**Removed from Door:** the time-back card, the Wrapped teaser and the three shortcut tiles (their homes are now tabs). The card-to-screen morph (D6) goes with them; `Morph.kt` is deleted.

**Widget.** Tapping it opens the app on The Tab.

**Goal party and tier ceremony** still show over Door when due. If the app opens on another tab (widget), they wait until Door is shown.

## 3. The Tab: compact receipt

Inside the receipt, top to bottom:
1. One header line: `THE TAB · WEEK OF DEC 7`.
2. Hero: `≈ 37m` with `BACK` under it, inside a ring. With a goal the ring fills to the goal share; without one it is a thin plain ring. Under the ring: `≈ 5 days a year` (hidden when there is no pace yet).
3. Chart: bars and day initials only. The legend is two dots (`● Used ● Back`) on one line. Tapping a day still shows its readout line; nothing shows until a tap.
4. One row per app: icon, name, a thin two-tone bar (used vs back), `+23m` on the right (`0m` when nothing).
5. Two totals: `USED` and `BACK`.

Under the receipt, one row of two small pills:
- `Goal: 4h ✎` (or `Set a goal`): tap to open the goal chips (Off / 2h / 4h / 6h / 10h).
- `ⓘ How it's counted`: tap to open the one-paragraph method note.

Then the research slip for this tab (section 5). Removed: per-app mono detail lines, `USED TODAY`, `AT THIS PACE`, `THANK YOU FOR LEAVING`, the always-open goal card text.

## 4. Share button

`Share to your story` becomes `SHARE`.

## 5. Research at the right moment

A **research slip**: small brass label `FROM THE RESEARCH`, one line of text, a faint short cite under it (`Grüning et al. · PNAS · 2023`). On The Tab and Wrapped, tapping the slip opens The research screen with that study open. On the gate the slip is not tappable (the gate must stay quick).

| Moment | Study | Line | How often |
|---|---|---|---|
| Gate: waiting behind the rope | Oulasvirta 2012 | Many phone checks are quick habits set off by a cue, not a decision. | Once a day |
| Gate: walked away | Grüning 2023 | A pause with an easy way out cut app opens by 57%. | Once a day |
| The Tab | Andrews 2015 | People's guesses about their own phone use miss the real count. So we count for you. | Always |
| Wrapped | DataReportal 2025 | The average person spends 2h 21m a day on social media. You: {X} a day on your guest list this week. | Always (second sentence only when this week has use; {X} = this week's used minutes ÷ days elapsed this week) |

**Once a day** is stored as `DoorState.factDays: Map<String, Long>` (moment key → local epoch day it was last shown). Core decides `ResearchMoments.due(state, moment, now, zone)` and `seen(state, moment, now, zone)`. Unit-tested.

## 6. The research screen (from Back office)

Title `The research`, one line under it: `Why a rope at the door works. Five studies, in plain words.`

Three groups, each with a small brass heading:

| Group | Studies |
|---|---|
| WHERE THE TIME GOES | DataReportal 2025 · Andrews 2015 |
| WHY WE KEEP OPENING | Oulasvirta 2012 · Lukoff 2018 |
| WHAT ACTUALLY HELPS | Grüning 2023 |

**Study card, closed:** a drawn illustration (about 72dp square) on the left, the headline (bold, 2 lines max) and a cite chip (`PNAS · 2023`) on the right, a chevron.

**Study card, open (tap):** the illustration grows to a banner across the top, then:
- *What they found*: 2–3 plain sentences.
- *At the door*: one sentence on how the Bouncer uses it.
- The full citation in small faint text.
Only one card is open at a time.

**Texts** (checked against the papers and their abstracts):

1. **2h 21m a day** (DataReportal / We Are Social, Digital 2025, via Statista)
   - Found: Across internet users worldwide, the average day includes 2 hours 21 minutes on social media. That adds up to about 36 days a year.
   - At the door: The time back on The Tab is measured against this kind of drain.
2. **Guesses don't match the phone** (Andrews et al., PLOS ONE, 2015)
   - Found: Researchers logged 23 young adults' phones for two weeks and compared the logs with what each person guessed. Their guesses of how often they used the phone did not line up with the real count.
   - At the door: That's why the Bouncer counts for you instead of asking.
3. **The checking habit** (Oulasvirta et al., Personal and Ubiquitous Computing, 2012)
   - Found: A lot of phone use is "checking": brief, repeated looks at content one tap away. Checks are set off by a few situations, like boredom or the commute, and may add up to more use overall. People found the habit more annoying than addictive.
   - At the door: Asking for a reason breaks the one-quick-look reflex.
4. **Habits feel empty** (Lukoff et al., Proc. ACM IMWUT, 2018)
   - Found: 45 people, 86,402 app sessions over two weeks. Use out of habit to pass the time, entertainment and passive social media felt the least meaningful, and habit-driven use left people feeling less in control.
   - At the door: Picking an excuse turns a habit back into a choice.
5. **A pause works** (Grüning et al., PNAS, 2023)
   - Found: 280 people, six weeks. A short pause before a chosen app opened, with an easy way out, cut how often they opened it by 57%. In 36% of attempts they closed the app during the pause. (The lead author works with the app one sec.)
   - At the door: That's the rope: a wait, and a big Walk away button.

**Illustrations** (Canvas, palette colours, no text inside except numbers):
1. A 24-hour dial with a neon-pink wedge for 2h 21m.
2. Two bars: a short dashed "guess" bar and a tall solid "real" bar, a small question mark over the guess.
3. A phone with a notification dot inside a circular arrow (the loop).
4. A stack of feed cards fading out downward, with a small hourglass.
5. A mini velvet rope with pause bars above it and a 57% down arrow.

## 7. Gate: minutes step

The subtitle `Reason on file: "…"` is removed. The prompt stays.

## 8. Tests

- Core: `ResearchMoments` (due when never seen; not due again the same local day; due the next day; codec keeps `factDays`).
- Screenshots: door tab with bar, the_tab (new), the_tab_goal_open, wrapped tab with SHARE and slip, back office, research (one card open), gate waiting with slip, gate walked away with slip, gate minutes without "Reason on file", card at risk without crack. Remove screenshots for screens that no longer exist (home_full keeps its name but shows the Door tab).
