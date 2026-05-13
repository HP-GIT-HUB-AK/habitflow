# HabitFlow

A habit tracker mobile app built with Expo (React Native) and TypeScript.

## Features

- **4-step onboarding** — pick habits from presets and start a 3-Day Kickstart challenge automatically
- **Today screen** — check off daily habits and increment count-based habits (e.g. water glasses); confetti + haptic celebration when all habits are done
- **History screen** — 13-week GitHub-style activity heatmap, current/best streak stats, per-habit 7-day and 30-day consistency bars
- **Manage screen** — add, edit, and delete habits with emoji picker, color picker, habit type (daily vs count), daily target, and per-habit reminder time
- **Challenges screen** — active challenge progress with day-dot tracker, create custom challenges with selectable habits and duration, claim rewards on completion

## Stack

| Layer | Tech |
|---|---|
| Framework | Expo SDK 54 / React Native 0.81.5 |
| Language | TypeScript 5.9 |
| Navigation | React Navigation v7 (bottom tabs) |
| State | React Context + useReducer |
| Persistence | AsyncStorage |
| Haptics | expo-haptics |
| Icons | @expo/vector-icons (Ionicons) |

## Getting Started

```bash
npm install
npm start                        # local dev server
npx expo start --tunnel          # scan QR with Expo Go from any network
```

Open the [Expo Go](https://expo.dev/go) app on your phone and scan the QR code shown in the terminal.

## Project Structure

```
App.tsx              # Navigation root (Onboarding or MainTabs)
src/
  types.ts           # Interfaces, THEME, PRESET_HABITS, utility functions
  context.tsx        # AppProvider, reducer, useApp hook
  storage.ts         # AsyncStorage load/save
  screens/
    Onboarding.tsx
    Today.tsx
    History.tsx
    Manage.tsx
    Challenges.tsx
```

## Architecture Notes

State is a single `AppState` object (`habits`, `completions`, `challenges`, `onboardingComplete`) managed by a reducer and persisted on every change. Completion counts are stored as `{ habitId, date: "YYYY-MM-DD", count }` records — a habit is "done" when its count meets its `target`. Challenge progress is computed dynamically from completions at render time.

## Developer Tools

In the Manage tab there's a Developer Tools section for testing:
- Simulate 7 or 30 days of past completions
- Force complete the active challenge
- Reset onboarding
- Clear all data
