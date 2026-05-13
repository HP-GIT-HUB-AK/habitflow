import React, {
  createContext, useContext, useReducer, useEffect, useState,
} from 'react';
import {
  AppState, Action, Habit, Completion, Challenge,
  uid, todayStr, addDays, subtractDays,
} from './types';
import { loadState, saveState } from './storage';

const EMPTY: AppState = {
  habits: [], completions: [], challenges: [], onboardingComplete: false,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOAD':
      return action.payload;

    case 'COMPLETE_ONBOARDING':
      return {
        ...state,
        habits: action.habits,
        challenges: [...state.challenges, action.challenge],
        onboardingComplete: true,
      };

    case 'ADD_HABIT':
      return { ...state, habits: [...state.habits, action.habit] };

    case 'UPDATE_HABIT':
      return {
        ...state,
        habits: state.habits.map(h => h.id === action.habit.id ? action.habit : h),
      };

    case 'DELETE_HABIT':
      return {
        ...state,
        habits: state.habits.filter(h => h.id !== action.habitId),
        completions: state.completions.filter(c => c.habitId !== action.habitId),
        challenges: state.challenges.map(ch => ({
          ...ch,
          habitIds: ch.habitIds.filter(id => id !== action.habitId),
        })),
      };

    case 'SET_COMPLETION': {
      const filtered = state.completions.filter(
        c => !(c.habitId === action.habitId && c.date === action.date)
      );
      if (action.count <= 0) return { ...state, completions: filtered };
      return {
        ...state,
        completions: [...filtered, { id: uid(), habitId: action.habitId, date: action.date, count: action.count }],
      };
    }

    case 'CREATE_CHALLENGE':
      return { ...state, challenges: [...state.challenges, action.challenge] };

    case 'COMPLETE_CHALLENGE':
      return {
        ...state,
        challenges: state.challenges.map(ch =>
          ch.id === action.challengeId ? { ...ch, isComplete: true, rewardClaimed: true } : ch
        ),
      };

    case 'SIMULATE_DAYS': {
      // Add completions for all habits for last N days
      const today = todayStr();
      const newCompletions: Completion[] = [];
      for (let i = action.days; i >= 1; i--) {
        const d = addDays(today, -i);
        state.habits.forEach(h => {
          const alreadyExists = state.completions.some(c => c.habitId === h.id && c.date === d);
          if (!alreadyExists) {
            newCompletions.push({ id: uid(), habitId: h.id, date: d, count: h.target });
          }
        });
      }
      // Also mark active challenge complete
      const updatedChallenges = state.challenges.map(ch =>
        !ch.isComplete ? { ...ch, isComplete: true, rewardClaimed: false } : ch
      );
      return {
        ...state,
        completions: [...state.completions, ...newCompletions],
        challenges: updatedChallenges,
      };
    }

    case 'RESET_ONBOARDING':
      return { ...state, onboardingComplete: false };

    case 'CLEAR_ALL':
      return EMPTY;

    default:
      return state;
  }
}

interface CtxType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

const Ctx = createContext<CtxType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadState().then(saved => {
      dispatch({ type: 'LOAD', payload: saved });
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (ready) saveState(state);
  }, [state, ready]);

  if (!ready) return null;

  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp must be inside AppProvider');
  return ctx;
}
