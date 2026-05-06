# TrailLink — PRD

## Overview
TrailLink is a polished, offline-first daily number-path puzzle game for iOS and Android. The player draws one continuous path that starts at the cell numbered 1, visits every numbered checkpoint in ascending order, fills every cell exactly once, and never crosses walls or revisits a cell. The game is original — it does not use LinkedIn / Zip branding, layout, or copyrighted assets.

## Stack
- React Native (0.81) + Expo SDK 54 + Expo Router (file-based routes)
- TypeScript
- AsyncStorage for local persistence (no backend, no login)
- react-native-svg for path rendering
- expo-haptics for tactile feedback

## Modes
- Daily Puzzle — deterministic per UTC date (same puzzle for everyone on the same day). Streak tracked locally.
- Practice — Easy 5×5, Medium 6×6, Hard 7×7. Unlimited fresh puzzles.

## Screens / Routes
- `/` Splash → auto-redirect to `/home`
- `/home` Hero card (Daily Puzzle), practice difficulty cards, quick stats, How-to-Play & Stats links
- `/game` Puzzle play screen (HUD: Time, Moves, Hints; dock: Undo, Clear, Reset, Hint; pause modal; completion modal)
- `/how-to-play` 6 illustrated rule cards
- `/stats` Total solved, streak, best times by difficulty, perfect solves, hints used, average time
- `/settings` Theme (System/Light/Dark), Haptics toggle, Tap-to-Move toggle, Reset Stats, Privacy/Terms/How-to-Play links, version
- `/privacy` Privacy policy text
- `/terms` Terms of use text

## Game Logic
- `src/game/types.ts` Domain types (Cell, Wall, Puzzle, Difficulty)
- `src/game/rng.ts` Seeded mulberry32 RNG; `todaySeed()` returns YYYY-MM-DD UTC for daily puzzle
- `src/game/generator.ts` Random Hamiltonian path via backtracking (with corner-start fallback for reliability on 7×7); checkpoints distributed along path; walls placed only on non-solution edges (guarantees solvability by construction)
- `src/game/validator.ts` `validateNextMove` (reject diagonals, walls, revisits, out-of-order checkpoints) and `isWin` (full coverage + correct ordering + ends on final checkpoint)

## Storage (`src/storage/storage.ts`)
- `Stats` — total solved, daily streak, best streak, last daily date, best times by difficulty, hints used, perfect solves, total time, practice solved
- `Settings` — haptics, themeMode, tapToMove
- `DailyRecord` — per-date completion record (time, moves, hints, emoji grid)
- `recordSolve()` updates stats and applies streak rules (consecutive days +1, gap resets to 1)

## Theme (`src/theme/theme.ts`, `ThemeContext.tsx`)
- Light: earthy/organic — terracotta `#C8644A`, sand `#F5F2EB`, forest `#4A7055`, cream surfaces, charcoal walls
- Dark: deep espresso `#1A1918` background, amber `#FFB042` accent, sage success
- 8pt spacing, 8/16/24/9999 radii, calm shadows, no LinkedIn-blue

## Components (`src/components`)
- `GridView.tsx` — Renders cells, walls, numbered checkpoints, drawn path (SVG); PanResponder gesture; refs ensure responder closures always read latest state (fixes stale-closure bug)
- `Buttons.tsx` — `PrimaryButton`, `IconButton` (haptic on press)
- `HUDChip.tsx` — Time / Moves / Hints chip
- `CompletionModal.tsx` — Time, moves, hints, streak, best, emoji grid, Share, Next, Back to Home
- `PauseModal.tsx` — Resume / Restart / Home

## Interaction Rules
- Drag-to-draw and Tap-to-Move both supported (toggle in Settings)
- Diagonals blocked
- Walls block movement (visual dark blocks between cells)
- Backtracking: drag back to penultimate cell to retract last step, or use Undo
- Hints (max 3 per puzzle) reveal next correct cell from solution and snap path to that prefix; using hints disqualifies from "perfect solve"

## Win Condition
- Path covers every cell exactly once
- Visits checkpoints in ascending order
- Ends on the highest-numbered checkpoint
- No walls crossed, no revisits

## Privacy & Compliance
- 100% offline, no network calls, no analytics, no ads, no IAP, no login
- Zero permissions requested (haptics use device hardware only)
- All data on-device via AsyncStorage; clearable via Settings → Reset Stats
- Privacy & Terms screens included; suitable for general audience

## App Store / Play Store Readiness
- `app.json` configured: `name=TrailLink`, `bundleIdentifier=com.yourcompany.traillink`, `package=com.yourcompany.traillink`, version 1.0.0 / build 1, no permissions, light + dark splash background
- `eas.json` with development / preview / production profiles
- `RELEASE.md` contains full App Store + Play Store metadata, screenshot guidance, signing instructions, placeholder replacement table
- Icons / splash use starter art — replace before submission

## Test IDs (selected)
- Home: `home-daily-play-button`, `home-daily-card`, `home-practice-easy/-medium/-hard`, `home-stat-solved`, `home-stat-perfect`, `home-settings-btn`, `home-stats`, `home-how-to-play`
- Game: `game-grid`, `cell-{r}-{c}` (one per cell), `hud-time`, `hud-moves`, `hud-hints`, `btn-undo`, `btn-clear`, `btn-reset`, `btn-hint`, `game-pause`, `game-back`
- Modals: `pause-modal`, `pause-resume`, `pause-restart`, `pause-home`, `completion-modal`, `completion-time`, `completion-moves`, `completion-hints`, `completion-emoji`, `completion-share`, `completion-next`, `completion-home`
- Settings: `settings-haptics`, `settings-tap`, `settings-theme-system/-light/-dark`, `settings-reset-stats`, `settings-privacy`, `settings-terms`
- Stats: `stat-total-solved`, `stat-perfect`, `stat-streak`, `stat-best-streak`, `stat-best-easy/-medium/-hard`, `stat-avg`, `stat-hints`

## Known Limitations / Future
- No leaderboards or social (offline-first by design for v1)
- No SFX (haptics-only by user choice)
- Icon/splash assets are starter — replace with final TrailLink artwork before release
