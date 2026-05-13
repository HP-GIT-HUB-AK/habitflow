import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  SafeAreaView, Dimensions,
} from 'react-native';
import { useApp } from '../context';
import { THEME, PRESET_HABITS, COLORS, uid, todayStr, Habit, Challenge } from '../types';

const { width } = Dimensions.get('window');

const HOW_IT_WORKS = [
  { emoji: '✅', title: 'Track Daily Habits', desc: 'Check off habits each day. Build streaks and stay consistent.' },
  { emoji: '🏆', title: 'Take Challenges', desc: 'Push yourself with 3, 7, or 30-day streaks to earn achievements.' },
  { emoji: '📊', title: 'See Your Progress', desc: 'View streaks, consistency charts, and your activity history.' },
  { emoji: '🔔', title: 'Stay on Track', desc: 'Set personalized reminders for each habit at the time that works for you.' },
];

export default function OnboardingScreen() {
  const { dispatch } = useApp();
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);

  function toggleHabit(i: number) {
    setSelected(prev =>
      prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]
    );
  }

  function startChallenge() {
    if (selected.length === 0) return;
    const habits: Habit[] = selected.map((i, idx) => ({
      ...PRESET_HABITS[i],
      id: uid(),
      reminderEnabled: false,
      reminderHour: 9,
      reminderMinute: 0,
    }));
    const challenge: Challenge = {
      id: uid(),
      name: '3-Day Kickstart',
      habitIds: habits.map(h => h.id),
      duration: 3,
      startDate: todayStr(),
      isComplete: false,
      rewardClaimed: false,
    };
    dispatch({ type: 'COMPLETE_ONBOARDING', habits, challenge });
  }

  if (step === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.bigEmoji}>🌱</Text>
          <Text style={styles.title}>Build Better{'\n'}Habits</Text>
          <Text style={styles.subtitle}>
            Small daily actions compound into extraordinary results.
          </Text>
          <TouchableOpacity style={styles.btn} onPress={() => setStep(1)}>
            <Text style={styles.btnText}>Get Started</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (step === 1) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.title}>How It Works</Text>
          <Text style={styles.subtitle}>Everything you need to build lasting habits.</Text>
          <View style={{ marginTop: 24 }}>
            {HOW_IT_WORKS.map((item, i) => (
              <View key={i} style={styles.howRow}>
                <Text style={styles.howEmoji}>{item.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.howTitle}>{item.title}</Text>
                  <Text style={styles.howDesc}>{item.desc}</Text>
                </View>
              </View>
            ))}
          </View>
          <TouchableOpacity style={[styles.btn, { marginTop: 32 }]} onPress={() => setStep(2)}>
            <Text style={styles.btnText}>Continue</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (step === 2) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.title}>Choose Your Habits</Text>
          <Text style={styles.subtitle}>Pick at least 1 habit to start with.</Text>
          <View style={styles.grid}>
            {PRESET_HABITS.map((h, i) => {
              const on = selected.includes(i);
              return (
                <TouchableOpacity
                  key={i}
                  style={[styles.habitChip, on && { borderColor: h.color, backgroundColor: h.color + '22' }]}
                  onPress={() => toggleHabit(i)}
                >
                  <Text style={{ fontSize: 28 }}>{h.emoji}</Text>
                  <Text style={[styles.chipLabel, on && { color: h.color }]}>{h.name}</Text>
                  {h.type === 'count' && (
                    <Text style={styles.chipSub}>×{h.target}/day</Text>
                  )}
                  {on && <View style={[styles.chipCheck, { backgroundColor: h.color }]}>
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>✓</Text>
                  </View>}
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity
            style={[styles.btn, { marginTop: 24, opacity: selected.length === 0 ? 0.4 : 1 }]}
            onPress={() => selected.length > 0 && setStep(3)}
          >
            <Text style={styles.btnText}>Continue ({selected.length} selected)</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Step 3: Start challenge
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.bigEmoji}>🏆</Text>
        <Text style={styles.title}>3-Day Kickstart</Text>
        <Text style={styles.subtitle}>
          Complete all your habits for 3 days to earn your first achievement.
        </Text>
        <View style={styles.challengeCard}>
          <Text style={styles.challengeLabel}>Your habits</Text>
          {selected.map(i => (
            <Text key={i} style={styles.challengeHabit}>
              {PRESET_HABITS[i].emoji}  {PRESET_HABITS[i].name}
            </Text>
          ))}
          <Text style={[styles.challengeLabel, { marginTop: 12 }]}>Duration: 3 days</Text>
        </View>
        <TouchableOpacity style={styles.btn} onPress={startChallenge}>
          <Text style={styles.btnText}>Start Challenge 🚀</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { padding: 24, paddingBottom: 48 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  bigEmoji: { fontSize: 72, marginBottom: 16 },
  title: { fontSize: 32, fontWeight: '800', color: THEME.text, textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 16, color: THEME.muted, textAlign: 'center', lineHeight: 24, marginBottom: 8 },
  btn: {
    backgroundColor: THEME.accent, borderRadius: 16,
    paddingVertical: 16, paddingHorizontal: 32, alignSelf: 'stretch', alignItems: 'center', marginTop: 16,
  },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  howRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20, gap: 16 },
  howEmoji: { fontSize: 28, width: 40 },
  howTitle: { color: THEME.text, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  howDesc: { color: THEME.muted, fontSize: 14, lineHeight: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 },
  habitChip: {
    width: (width - 48 - 10) / 2, borderRadius: 14,
    borderWidth: 1.5, borderColor: THEME.border,
    backgroundColor: THEME.card, padding: 14, alignItems: 'center', gap: 6,
    position: 'relative',
  },
  chipLabel: { color: THEME.text, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  chipSub: { color: THEME.muted, fontSize: 11 },
  chipCheck: {
    position: 'absolute', top: 8, right: 8,
    width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
  },
  challengeCard: {
    backgroundColor: THEME.card, borderRadius: 16, padding: 20, alignSelf: 'stretch', marginVertical: 20,
    borderWidth: 1, borderColor: THEME.border,
  },
  challengeLabel: { color: THEME.muted, fontSize: 13, fontWeight: '600', marginBottom: 8 },
  challengeHabit: { color: THEME.text, fontSize: 16, marginBottom: 6 },
});
