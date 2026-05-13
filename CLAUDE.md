# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Start dev server (local)
npm start

# Start with tunnel (for phone on different network)
CI=1 npx expo start --tunnel

# Platform-specific
npm run android   # opens Android emulator
npm run ios       # opens iOS simulator
npm run web       # opens browser

# Type check
node_modules/.bin/tsc --noEmit
```

After starting with tunnel, get the Expo Go URL with:
```bash
curl -s --noproxy '*' "http://localhost:8081" | grep -o '"hostUri":"[^"]*"'
```
Then open `exp://<hostUri>` in Expo Go. Use `--noproxy '*'` because Zscaler intercepts localhost requests.

## Architecture

**Entry point:** `index.ts` → `App.tsx`

**State management:** React Context + `useReducer` in `src/context.tsx`. A single `AppState` (habits, completions, challenges, onboardingComplete) flows through the entire app. State is persisted to AsyncStorage on every change via `src/storage.ts` (key: `@habitflow_v3`).

**Navigation flow:**
```
AppProvider
  └── RootNavigator
        ├── OnboardingScreen  (if !state.onboardingComplete)
        └── MainTabs          (Today | History | Manage | Challenges)
```
`OnboardingScreen` dispatches `COMPLETE_ONBOARDING` which sets `onboardingComplete: true`, causing `RootNavigator` to switch to `MainTabs` automatically.

**Data model** (`src/types.ts`):
- `Habit` — has `type: 'daily' | 'count'` and `target: number`. Daily habits have `target: 1`; count habits (e.g. water glasses) have `target: N`.
- `Completion` — records `{ habitId, date: "YYYY-MM-DD", count }`. A habit is "done" when its completion count ≥ target for that date.
- `Challenge` — tracks a named multi-day streak goal over a subset of habits. Progress is computed dynamically from completions via `challengeDaysComplete()`.

**Key utility functions** (`src/types.ts`): `isHabitDone`, `getCompletionCount`, `challengeDaysComplete`, `addDays`. Date strings always use `YYYY-MM-DD` format; date parsing uses `+T12:00:00` to avoid timezone offset bugs.

**Reducer actions** (`src/context.tsx`): `LOAD`, `COMPLETE_ONBOARDING`, `ADD_HABIT`, `UPDATE_HABIT`, `DELETE_HABIT`, `SET_COMPLETION`, `CREATE_CHALLENGE`, `COMPLETE_CHALLENGE`, `SIMULATE_DAYS`, `RESET_ONBOARDING`, `CLEAR_ALL`.

**Theme:** All colors are in `THEME` constant (`src/types.ts`) — dark background (`#0f172a`), card (`#1e293b`), accent (`#818cf8`). Use `THEME.*` everywhere; no hardcoded colors in screens.

## Expo Go / Tunnel notes

- The app uses **Expo Go** (not a custom dev client) — no native modules beyond what Expo SDK 54 includes.
- `expo-notifications` is installed but reminder scheduling is not yet wired up (the reminder fields on `Habit` are stored but no `scheduleNotificationAsync` calls exist).
- New Architecture (`newArchEnabled: true`) is on in `app.json`.
