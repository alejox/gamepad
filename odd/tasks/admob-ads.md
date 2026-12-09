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

- [x] A1 Placement domain + ads adapter + consent + wiring in the app,
      test-first for the placement rule. Commit `980a1c2`.
- [x] A2 Android config: plugin install, manifest, gradle ids, version bump,
      env example, gitignore. Commit `a19818a` (committed before A1 so every
      commit builds: the adapter imports the plugin).
- [x] A3 Docs: privacy policy, Play listing and data safety, README.
      Commit `192c9a1`.
- [x] A4 Checks and signed AAB. Checks done (below); the signed
      `bundleRelease` is built by the parent and is still pending.

Route: delegated writer (multi-file, non-trivial). Forecast ~350 authored
lines; delivery strategy ask-on-risk. Actual: about 660 authored changed
lines over the three commits (lockfile excluded), above the ~400 heuristic
because the docs rewrite (privacy policy, data safety, AdMob setup) alone is
about 180 lines; nothing was trimmed to fit.

## Acceptance criteria

- `npm test`, `npm run typecheck`, `npm run build` pass.
- Placement: banner on connect/settings, none on gamepad/editor.
- App starts and pairs with no `.env.local` and with no network.
- Signed `bundleRelease` builds.

## Progress / Evidence

### Decisions taken while implementing

- Plugin `@capacitor-community/admob@8.5.1`. It declares `@capacitor/core
  ^8.0.0` under `dependencies` (it has no `peerDependencies`); 9.0.0 declares
  the peer `@capacitor/core >=9.0.0`. The API was read from the installed
  type definitions and `docs/*.md` of the package.
- Test ids, verified on Google's pages on 2026-12-03:
  - app id `ca-app-pub-3940256099942544~3347511713`
    (https://developers.google.com/admob/android/quick-start)
  - adaptive banner `ca-app-pub-3940256099942544/9214589741`
    (https://developers.google.com/admob/android/test-ads#demo_ad_units)
- Test ads are requested when the banner id is unset or is the test id, in
  Vite dev mode, or when `VITE_ADMOB_TEST_ADS=true`. The web bundle cannot
  see the Gradle build type, so a debug APK built from a production web
  bundle with real ids serves real ads unless that variable is set.
- The consent form is only shown while a banner screen is visible; if the pad
  opened meanwhile, startup is retried on the next banner screen. A failed
  start (offline) is retried the same way, never in a loop.
- The banner is hidden (not destroyed) on the pad and editor and resumed
  afterwards; if hiding fails it is removed.
- `resolveAdConfig`, `bannerInset` and the adapter's off-device no-op were
  added to the tested surface in addition to the placement rule.

### Test-first evidence (A1)

RED, `npm test -w @gamepad/mobile` before `src/domain/ads.ts` existed:

```
 FAIL  test/ads.test.ts [ test/ads.test.ts ]
Error: Cannot find module '../src/domain/ads.js' imported from .../apps/mobile/test/ads.test.ts
 Test Files  1 failed | 9 passed (10)
      Tests  115 passed (115)
```

GREEN after implementing the domain module, then with the adapter test:

```
 Test Files  10 passed (10)
      Tests  128 passed (128)
 Test Files  10 passed (10)
      Tests  129 passed (129)
```

Exceptions: the composable (`useAds.ts`), the CSS inset, the Settings button
and the Gradle/manifest wiring have no runnable RED in this repo (no DOM or
device test harness); they were checked by typecheck, build and the native
build only.

### Checks (A4), run from the repo root after the last source commit

- `npm run typecheck`: exit 0.
- `npm test`: exit 0; 58 + 129 + 267 tests passed in the three workspaces.
- `npm run build`: exit 0.
- `cd apps/mobile && npx cap sync android`: finished, 4 plugins found
  including `@capacitor-community/admob@8.5.1`.
- `./gradlew assembleDebug` (JDK 21): BUILD SUCCESSFUL. The merged debug
  manifest contains `com.google.android.gms.ads.APPLICATION_ID` =
  the test app id and the `AD_ID` permission.
- `./gradlew :app:processReleaseMainManifest --dry-run` printed the
  "release build uses the AdMob TEST app id" warning.

### Not verified

- Nothing was run on a device or emulator: app launch, test banner display,
  the reserved bottom space, the banner next to the soft keyboard on the
  Connect screen, the consent form and the Privacy options form.
- Real ads and real ids (no `.env.local` exists); the `.env.local` parsing
  in Gradle was only exercised through its fallback path.
- Signed `bundleRelease` (parent).
- The AdMob console menu names in `docs/store/play-listing.md` section 6 and
  the Play data safety answers are written from Google's public guidance and
  must be confirmed by the owner in the consoles.

### Next step

Parent builds the signed bundle; the owner creates the AdMob account, fills
`apps/mobile/.env.local`, publishes a GDPR message and tests on a device.

- Engram mirror `odd/admob-ads/tasks`: PENDING (Engram writes fail in this
  session: host session already ended).

## Parent check (2026-12-03)

- `npm test -w @gamepad/mobile` re-run: 10 files, 129 tests passed.
- Risk tier (`gentle-ai review assess --base-ref main --committed-only`): high.
  RDD is off, so no native review; an independent read-only verifier checked
  the diff against the installed plugin 8.5.1 types and Android source.
  Verdict: pass with follow-ups, no blocking defect.
- Signed bundle: `bundleRelease` built, `jarsigner -verify` → "jar verified",
  9.8 MB. It carries the AdMob TEST app id (Gradle warning printed), so it is
  not an upload candidate and was not copied to `dist-apk/`.
- Debug APK copied to `dist-apk/gamepad-1.1.0-debug.apk` for a device check.

Open follow-ups from the verifier (low severity, not fixed):
- After a failed banner load the native view is destroyed while `visible`
  stays true; the banner is only recreated after a pad round trip.
- A failed `requestConsentInfo` means no ads for that session.
- A consent form already loading can appear over the pad after an
  auto-reconnect (the banner itself is re-checked).
- `build.gradle` reads only `.env.local` and no inline comments; Vite also
  reads `.env*`, so the two ids can diverge.
- Only the exact string `true` forces test ads.

Not verified (needs a phone): app launch with the SDK, banner display, the
reserved bottom space with a gesture bar (no `env(safe-area-inset-bottom)` is
added), consent and privacy-options forms, behaviour with no network. With no
consent message published in AdMob, UMP may error and no ad would show.

## Next step

Owner: create the AdMob account, register the app, put both ids in
`apps/mobile/.env.local`, publish a consent message. Then device check, rebuild
the signed bundle and upload version 1.1.0 (versionCode 2).

## Device check (2026-12-03, SM-G780G, Android 13, USB adb)

- First runs showed no banner. Logs: consent returned `NOT_REQUIRED`,
  `canRequestAds: true`; `initialize` and `showBanner` resolved; the request
  never reached Google because the owner's Wi-Fi DNS blocks ad hosts
  (`googleads.g.doubleclick.net` resolves to 127.0.0.1 on the phone and
  0.0.0.0 on the Mac). Not an app defect. A consent workaround tried on a
  wrong hypothesis was reverted.
- On mobile data the test banner loaded (`banner size 722x54`,
  `bannerAdLoaded`). Screenshots: on Connect the Connect button stays above
  the banner after scrolling; on Settings the last button ("Reset to
  defaults") stays above it. The verifier's safe-area doubt did not show on
  this phone (3-button navigation bar, not a gesture bar).
- Added an "Ads status (test build)" log in Settings (test builds only) to
  explain a missing banner without adb.
- App display name changed to "Stream Gamepad" at the owner's request
  (launcher label, web title, Connect heading, store documents). The package
  id `com.alejox.gamepad` and the host program name are unchanged.
- Layout editor (driven over adb, renamed build 1.1.0): opening Settings →
  Edit layout called `hideBanner` and the pad drew full screen with no banner;
  Done called `resumeBanner` and the banner returned on Settings.
- Still not verified on device: banner hidden on the paired pad (same
  placement rule as the editor, covered by unit tests), consent and
  privacy-options forms, a gesture-bar phone.

## Icon and paired-pad check (2026-12-09, SM-G780G over USB)

- Launcher icon built from the app's own emblem (`docs/design/app-icon*.svg`,
  commit `e2664cc`, branch `feat/app-icon`): adaptive foreground + dark
  background, legacy square and round PNGs, 512 px store icon in
  `docs/store/graphics/icon-512.png`. Seen in the Samsung app drawer.
- Debug build installed with `VITE_ADMOB_TEST_ADS=true` (confirmed inside the
  APK), because `.env.local` now holds the owner's real ids.
- Paired pad, against a dry-run host on port 7540 reached through
  `adb reverse` (phone and Mac were on different subnets, so Wi-Fi pairing
  was not possible): the pad drew full screen with no banner; touches on
  cross, D-pad right, left stick up, right stick and triangle logged
  `space`, `right`, `w`, mouse moves and `f`; disconnect released all keys.
- Signed bundle rebuilt with the icon and the real ids (`jar verified`,
  no test-ads flag): `dist-apk/stream-gamepad-1.1.0-release.aab`.
- Still not verified: consent and privacy-options forms, a gesture-bar phone,
  pairing over Wi-Fi with this build, real ads.
