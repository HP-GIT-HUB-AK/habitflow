import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, SafeAreaView, Dimensions,
} from 'react-native';
import { useApp } from '../context';
import {
  THEME, todayStr, addDays, isHabitDone, getCompletionCount,
} from '../types';

const { width } = Dimensions.get('window');
const WEEKS = 13;
const DAYS = 7;
const CELL = Math.floor((width - 40 - (WEEKS - 1) * 3) / WEEKS);

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function heatColor(ratio: number): string {
  if (ratio === 0) return THEME.border;
  if (ratio < 0.34) return '#3b4f7c';
  if (ratio < 0.67) return '#5b6fd8';
  return THEME.accent;
}

function HeatMap() {
  const { state } = useApp();
  const today = todayStr();

  const cells = useMemo(() => {
    const result: { date: string; ratio: number }[] = [];
    const total = WEEKS * DAYS;
    const startOffset = (total - 1);

    for (let i = startOffset; i >= 0; i--) {
      const date = addDays(today, -i);
      const habitCount = state.habits.length;
      if (habitCount === 0) {
        result.push({ date, ratio: 0 });
      } else {
        const done = state.habits.filter(h => isHabitDone(h, state.completions, date)).length;
        result.push({ date, ratio: done / habitCount });
      }
    }
    return result;
  }, [state.habits, state.completions, today]);

  const columns: typeof cells[] = [];
  for (let w = 0; w < WEEKS; w++) {
    columns.push(cells.slice(w * DAYS, w * DAYS + DAYS));
  }

  return (
    <View>
      <View style={{ flexDirection: 'row', marginBottom: 4, paddingLeft: 2 }}>
        {DAY_LABELS.map((d, i) => (
          <Text key={i} style={styles.dayLabel}>{d}</Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {columns.map((col, wi) => (
          <View key={wi} style={{ gap: 3 }}>
            {col.map((cell, di) => (
              <View
                key={di}
                style={[
                  styles.cell,
                  { backgroundColor: heatColor(cell.ratio) },
                ]}
              />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <Text style={styles.legendLabel}>Less</Text>
        {[0, 0.25, 0.6, 1].map((r, i) => (
          <View key={i} style={[styles.legendCell, { backgroundColor: heatColor(r) }]} />
        ))}
        <Text style={styles.legendLabel}>More</Text>
      </View>
    </View>
  );
}

function currentStreak(habits: ReturnType<typeof useApp>['state']['habits'], completions: ReturnType<typeof useApp>['state']['completions']): number {
  const today = todayStr();
  let streak = 0;
  let i = 0;
  while (true) {
    const date = addDays(today, -i);
    const allDone = habits.length > 0 && habits.every(h => isHabitDone(h, completions, date));
    if (!allDone) break;
    streak++;
    i++;
  }
  return streak;
}

function bestStreak(habits: ReturnType<typeof useApp>['state']['habits'], completions: ReturnType<typeof useApp>['state']['completions']): number {
  const today = todayStr();
  let best = 0;
  let current = 0;
  for (let i = 90; i >= 0; i--) {
    const date = addDays(today, -i);
    const allDone = habits.length > 0 && habits.every(h => isHabitDone(h, completions, date));
    if (allDone) {
      current++;
      if (current > best) best = current;
    } else {
      current = 0;
    }
  }
  return best;
}

function avgLast7(habits: ReturnType<typeof useApp>['state']['habits'], completions: ReturnType<typeof useApp>['state']['completions']): number {
  const today = todayStr();
  if (habits.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const date = addDays(today, -i);
    const done = habits.filter(h => isHabitDone(h, completions, date)).length;
    total += done;
  }
  return Math.round((total / 7) * 10) / 10;
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {sub && <Text style={styles.statSub}>{sub}</Text>}
    </View>
  );
}

function ConsistencyBar({ label, emoji, pct7, pct30 }: { label: string; emoji: string; pct7: number; pct30: number }) {
  return (
    <View style={styles.consistencyRow}>
      <Text style={styles.consistencyEmoji}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.consistencyName}>{label}</Text>
        <View style={styles.barRow}>
          <Text style={styles.barLabel}>7d</Text>
          <View style={styles.barBg}>
            <View style={[styles.barFill, { width: `${pct7}%` }]} />
          </View>
          <Text style={styles.barPct}>{pct7}%</Text>
        </View>
        <View style={styles.barRow}>
          <Text style={styles.barLabel}>30d</Text>
          <View style={styles.barBg}>
            <View style={[styles.barFill, { width: `${pct30}%` }]} />
          </View>
          <Text style={styles.barPct}>{pct30}%</Text>
        </View>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const { state } = useApp();
  const today = todayStr();

  const cur = currentStreak(state.habits, state.completions);
  const best = bestStreak(state.habits, state.completions);
  const avg = avgLast7(state.habits, state.completions);

  const consistency = useMemo(() => {
    return state.habits.map(h => {
      let done7 = 0, done30 = 0;
      for (let i = 0; i < 7; i++) {
        if (isHabitDone(h, state.completions, addDays(today, -i))) done7++;
      }
      for (let i = 0; i < 30; i++) {
        if (isHabitDone(h, state.completions, addDays(today, -i))) done30++;
      }
      return {
        id: h.id,
        name: h.name,
        emoji: h.emoji,
        pct7: Math.round((done7 / 7) * 100),
        pct30: Math.round((done30 / 30) * 100),
      };
    });
  }, [state.habits, state.completions, today]);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>History</Text>

        {/* Heatmap */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Activity — Last 13 Weeks</Text>
          <HeatMap />
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard label="Current Streak" value={`${cur}d`} />
          <StatCard label="Best Streak" value={`${best}d`} />
          <StatCard label="Avg / Day" value={`${avg}`} sub="last 7 days" />
        </View>

        {/* Consistency */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Habit Consistency</Text>
          {state.habits.length === 0 && (
            <Text style={styles.empty}>No habits yet.</Text>
          )}
          {consistency.map(h => (
            <ConsistencyBar
              key={h.id}
              label={h.name}
              emoji={h.emoji}
              pct7={h.pct7}
              pct30={h.pct30}
            />
          ))}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { padding: 20 },
  title: { fontSize: 26, fontWeight: '800', color: THEME.text, marginBottom: 16, marginTop: 8 },
  card: { backgroundColor: THEME.card, borderRadius: 16, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: THEME.border },
  sectionTitle: { color: THEME.text, fontSize: 15, fontWeight: '700', marginBottom: 14 },
  dayLabel: { color: THEME.muted, fontSize: 9, width: CELL, textAlign: 'center', marginBottom: 0 },
  cell: { width: CELL, height: CELL, borderRadius: 3 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10, justifyContent: 'flex-end' },
  legendLabel: { color: THEME.muted, fontSize: 10 },
  legendCell: { width: 12, height: 12, borderRadius: 2 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1, backgroundColor: THEME.card, borderRadius: 14, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: THEME.border,
  },
  statValue: { color: THEME.accent, fontSize: 22, fontWeight: '800' },
  statLabel: { color: THEME.muted, fontSize: 11, fontWeight: '600', marginTop: 2, textAlign: 'center' },
  statSub: { color: THEME.muted, fontSize: 10, textAlign: 'center' },
  empty: { color: THEME.muted, fontSize: 14, textAlign: 'center', padding: 12 },
  consistencyRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 12 },
  consistencyEmoji: { fontSize: 22, width: 32, textAlign: 'center' },
  consistencyName: { color: THEME.text, fontSize: 13, fontWeight: '600', marginBottom: 4 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  barLabel: { color: THEME.muted, fontSize: 10, width: 20 },
  barBg: { flex: 1, height: 6, backgroundColor: THEME.border, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: THEME.accent, borderRadius: 3 },
  barPct: { color: THEME.muted, fontSize: 10, width: 28, textAlign: 'right' },
});
