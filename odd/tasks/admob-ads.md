# AdMob ads (free app with ads)

## Objective

Monetise the Android app with Google AdMob so it can be published on Google
Play as a free app that contains ads.

## Problem / Why

The owner wants revenue from the app (decided 2026-12-03). Google Play has no
ad network of its own; in-app ads go through AdMob. The current listing and
privacy policy state "no ads, no tracking", which becomes false and would get
the app rejected if left as is.

## Scope

In:
- AdMob plugin for Capacitor 8 (`@capacitor-community/admob` 8.x line; 9.x
  needs Capacitor 9).
- Banner ad on the Connect and Settings screens only. No ad on the gamepad
  screen or in the layout editor (accidental taps break AdMob policy). No
  interstitials.
- Placement rule as a pure, tested domain function.
- Consent flow (Google UMP) before any ad loads; "Privacy options" entry in
  Settings.
- Ad ids from a git-ignored `apps/mobile/.env.local` (`VITE_ADMOB_APP_ID`,
  `VITE_ADMOB_BANNER_ID`) with a committed `.env.example`. Missing file falls
  back to Google's published test ids; a release build with test ids warns.
- Manifest: AdMob application id meta-data, `AD_ID` permission.
- Ads fail silently and never block pairing or input. Web build is a no-op.
- versionCode 2 / versionName 1.1.0.
- Docs: privacy policy, Play listing, data safety answers, README.

Out:
- Creating the AdMob account or entering payment data (owner does it).
- Interstitial / rewarded ads, in-app purchase to remove ads.
- iOS.

## Constraints

- Artifacts in English. Conventional Commits, no AI attribution lines.
- Branch `feat/admob-ads`; no push.
- Never read or print `keystore.properties` values.
- Screen content must not be covered by the banner.

## Tasks

- [ ] A1 Placement domain + ads adapter + consent + wiring in the app,
      test-first for the placement rule.
- [ ] A2 Android config: plugin install, manifest, gradle ids, version bump,
      env example, gitignore.
- [ ] A3 Docs: privacy policy, Play listing and data safety, README.
- [ ] A4 Checks and signed AAB.

Route: delegated writer (multi-file, non-trivial). Forecast ~350 authored
lines; delivery strategy ask-on-risk.

## Acceptance criteria

- `npm test`, `npm run typecheck`, `npm run build` pass.
- Placement: banner on connect/settings, none on gamepad/editor.
- App starts and pairs with no `.env.local` and with no network.
- Signed `bundleRelease` builds.

## Progress / Evidence

(updated per task)

- Engram mirror `odd/admob-ads/tasks`: PENDING (Engram writes fail in this
  session: host session already ended).
