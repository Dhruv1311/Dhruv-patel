# TrailLink — Release & Store Submission Notes

A polished, offline-first daily number-path puzzle game. React Native + Expo Router (SDK 54).

## Replace these placeholders before publishing

| Placeholder | Where | Replace with |
|-------------|-------|--------------|
| `com.yourcompany.traillink` | `app.json` → `ios.bundleIdentifier`, `android.package` | Your real reverse-domain bundle ID |
| Support URL | App Store Connect / Play Console listing | Your live support URL |
| Privacy Policy URL | App Store Connect / Play Console listing | Hosted version of `app/privacy.tsx` text |
| Company name | App Store Connect / Play Console / `app.json.name` if you re-brand | Your publisher name |

The icon (`assets/images/icon.png`), adaptive icon (`assets/images/adaptive-icon.png`), and splash icon (`assets/images/splash-icon.png`) ship with starter art — replace each with final TrailLink artwork (1024×1024 source, transparent for adaptive foreground).

## Build for App Store / Play Store with EAS

```bash
# install once
npm i -g eas-cli
# inside /app/frontend
eas login
eas build:configure          # only if not yet configured
eas build -p ios --profile production
eas build -p android --profile production
```

`eas.json` already includes `production`, `preview`, and `development` profiles. The Android production profile produces an `.aab` (App Bundle) suitable for Play Store; preview produces a `.apk` for internal testing.

### Code signing

* iOS: run `eas credentials` and let EAS manage the distribution certificate + provisioning profile, OR upload your own `.p12`.
* Android: `eas credentials` will generate / manage an upload keystore. Save the keystore back-up safely.

### Targeting current Play Store API requirements

`expo-router ~6` + Expo SDK 54 already targets the Play Store's current required `targetSdkVersion`. Re-run `eas build` whenever Google bumps the requirement.

## Submitting

```bash
eas submit -p ios --latest
eas submit -p android --latest
```

## App Store metadata draft

* App name: **TrailLink**
* Subtitle: Daily number path puzzles
* Category: Games / Puzzle
* Age rating: 4+ (suitable for general audiences)
* Short description: Draw one perfect path through every cell while following the numbers.
* Long description:
  > TrailLink is a calm, satisfying logic puzzle game where every move matters. Start at 1, connect each number in order, avoid walls, and fill the entire board with one continuous path. Play a new daily puzzle, keep your streak alive, or practice across Easy, Medium, and Hard modes.
* Keywords: puzzle, logic, daily puzzle, path puzzle, brain game, number puzzle, grid puzzle
* Support URL: _placeholder_
* Marketing URL: _optional placeholder_
* Privacy Policy URL: _placeholder_
* App privacy answers: data not collected; tracking off.

## Google Play metadata draft

* App name: **TrailLink**
* Short description: A daily logic puzzle where you connect every cell in one perfect path.
* Full description:
  > TrailLink is a clean and relaxing number-path puzzle game. Start at 1, connect the numbers in order, avoid walls, and fill every cell exactly once. Play the Daily Puzzle to build your streak, or practice with unlimited Easy, Medium, and Hard puzzles.
* Category: Puzzle
* Tags: puzzle, logic, brain game, daily puzzle
* Contains ads: **No**
* In-app purchases: **No**
* Requires login: **No**
* Data safety: no data collected, no data shared.

## Screenshot guidance

Capture at minimum:
1. Home screen showing Daily Puzzle hero card + Practice difficulty cards.
2. Active puzzle with partial trail drawn.
3. Completion modal with stats + emoji grid.
4. Stats screen with best times.
5. (Dark mode) Active puzzle.

iOS sizes required by App Store Connect: 6.7", 6.1", 5.5". Generate via `eas device:create` simulator builds or Xcode simulator.
Play Console: 16:9 phone screenshots at 1080×1920 minimum.

## Privacy & data safety summary

* No personal data collected.
* No analytics / tracking SDKs.
* Local-only storage via `AsyncStorage`.
* No required permissions (haptics use on-device hardware only).
* No ads, no in-app purchases, no login required.

## Original IP statement

TrailLink is an original implementation of generic number-path / Hamiltonian-path puzzle mechanics. It does **not** copy LinkedIn's "Zip" branding, color scheme, layout, wording, puzzles, or assets.
