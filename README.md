# Bouncer — the app with a bouncer

An Android app that puts a club bouncer in front of TikTok, Instagram and friends.
Before a guarded app opens, the bouncer asks for a reason and how long you need,
negotiates, makes you wait in line, and remembers whether you kept your word.

- **No AI, no account, no internet permission.** Everything stays on the phone.
- **No Accessibility service.** App opens are detected with usage access, so banking
  apps that block Accessibility-based blockers keep working.
- **Two doors.** *Main door* steps in front of the app (needs “Display over other apps”).
  *Bank-safe door* uses home-screen door icons and no overlay at all, for banking apps
  that also block overlays.
- **Door hours.** The bouncer can work around the clock or only on the shifts you set.
- **Excuse Book.** Your own excuses, three at most; the one you used longest ago gets torn out.
- **Excuse Wrapped.** A weekly story poster: which apps you knocked on and how often.

The code still uses the `com.velvetrope` package (the app's first name), so new builds
install over old ones and keep your data. For a store listing use a longer name such as
“Bouncer: Screen Time Doorman”: an unrelated older app was also called Bouncer.

## Get the app

Every push builds a debug APK and screenshots in GitHub Actions and publishes them to the
[`latest-build`](../../releases/tag/latest-build) pre-release.

## Project layout

- `core/` — pure Kotlin rules: trust, tiers, sticky wait, negotiation, persona scripts,
  door hours, excuse book, weekly wrap. Run `./gradlew -p core test`.
- `app/` — Jetpack Compose app, guard service and door shortcuts.
- `docs/superpowers/specs/` — the design spec.
