import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  SafeAreaView, Animated, Modal, Dimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context';
import {
  THEME, todayStr, friendlyDate, getCompletionCount, isHabitDone,
  challengeDaysComplete, Habit,
} from '../types';

const { width, height } = Dimensions.get('window');
const PARTICLE_COUNT = 30;

function Confetti({ visible, onDone }: { visible: boolean; onDone: () => void }) {
  const particles = useRef(
    Array.from({ length: PARTICLE_COUNT }, () => ({
      x: new Animated.Value(Math.random() * width),
      y: new Animated.Value(-30),
      opacity: new Animated.Value(1),
      rotate: new Animated.Value(0),
      color: ['#818cf8','#34d399','#fb923c','#f472b6','#fbbf24','#60a5fa'][
        Math.floor(Math.random() * 6)
      ],
    }))
  ).current;

  useEffect(() => {
    if (!visible) return;
    const animations = particles.map((p, i) => {
      p.x.setValue(Math.random() * width);
      p.y.setValue(-30);
      p.opacity.setValue(1);
      p.rotate.setValue(0);
      return Animated.parallel([
        Animated.timing(p.y, { toValue: height + 20, duration: 2000 + Math.random() * 1000, delay: i * 50, useNativeDriver: true }),
        Animated.timing(p.opacity, { toValue: 0, duration: 2800, delay: i * 50, useNativeDriver: true }),
        Animated.timing(p.rotate, { toValue: Math.random() > 0.5 ? 360 : -360, duration: 2000, delay: i * 50, useNativeDriver: true }),
      ]);
    });
    Animated.stagger(40, animations).start(() => onDone());
  }, [visible]);

  if (!visible) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {particles.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            width: 10, height: 10,
            borderRadius: 2,
            backgroundColor: p.color,
            transform: [
              { translateX: p.x },
              { translateY: p.y },
              { rotate: p.rotate.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] }) },
            ],
            opacity: p.opacity,
          }}
        />
      ))}
    </View>
  );
}

function ChallengeCard() {
  const { state } = useApp();
  const active = state.challenges.find(ch => !ch.isComplete);
  if (!active) return null;
  const done = challengeDaysComplete(active, state.habits, state.completions);
  const pct = done / active.duration;

  return (
    <View style={styles.challengeCard}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Text style={styles.challengeName}>{active.name}</Text>
          <Text style={styles.challengeSub}>{done} of {active.duration} days complete</Text>
        </View>
        <Text style={{ fontSize: 28 }}>🏆</Text>
      </View>
      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${pct * 100}%` }]} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {Array.from({ length: active.duration }).map((_, i) => (
          <View key={i} style={[styles.dayDot, i < done && styles.dayDotDone]} />
        ))}
      </View>
    </View>
  );
}

function HabitRow({ habit }: { habit: Habit }) {
  const { state, dispatch } = useApp();
  const today = todayStr();
  const count = getCompletionCount(state.completions, habit.id, today);
  const done = count >= habit.target;
  const scale = useRef(new Animated.Value(1)).current;

  function pulse() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.93, duration: 70, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 70, useNativeDriver: true }),
    ]).start();
  }

  function handleDaily() {
    pulse();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    dispatch({ type: 'SET_COMPLETION', habitId: habit.id, date: today, count: done ? 0 : 1 });
  }

  function handleIncrement() {
    pulse();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = Math.min(count + 1, habit.target);
    dispatch({ type: 'SET_COMPLETION', habitId: habit.id, date: today, count: next });
  }

  function handleDecrement() {
    if (count === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dispatch({ type: 'SET_COMPLETION', habitId: habit.id, date: today, count: count - 1 });
  }

  return (
    <Animated.View style={[styles.habitRow, { transform: [{ scale }] }]}>
      <View style={[styles.colorBar, { backgroundColor: habit.color }]} />
      <Text style={styles.habitEmoji}>{habit.emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[styles.habitName, done && styles.habitNameDone]}>{habit.name}</Text>
        {habit.type === 'count' && (
          <Text style={styles.habitCount}>{count}/{habit.target}</Text>
        )}
      </View>

      {habit.type === 'daily' ? (
        <TouchableOpacity
          style={[styles.checkbox, done && { backgroundColor: habit.color, borderColor: habit.color }]}
          onPress={handleDaily}
        >
          {done && <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>✓</Text>}
        </TouchableOpacity>
      ) : (
        <View style={styles.counter}>
          <TouchableOpacity style={styles.counterBtn} onPress={handleDecrement}>
            <Text style={styles.counterBtnText}>−</Text>
          </TouchableOpacity>
          <View style={[styles.counterFill, { backgroundColor: done ? habit.color : THEME.border }]}>
            <Text style={[styles.counterCount, done && { color: '#fff' }]}>{count}</Text>
          </View>
          <TouchableOpacity style={styles.counterBtn} onPress={handleIncrement} disabled={done}>
            <Text style={[styles.counterBtnText, done && { opacity: 0.3 }]}>+</Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
}

export default function TodayScreen() {
  const { state } = useApp();
  const [confetti, setConfetti] = useState(false);
  const [allDoneModal, setAllDoneModal] = useState(false);
  const prevAllDone = useRef(false);

  const today = todayStr();
  const habits = state.habits;
  const allDone = habits.length > 0 && habits.every(h => isHabitDone(h, state.completions, today));

  useEffect(() => {
    if (allDone && !prevAllDone.current && habits.length > 0) {
      prevAllDone.current = true;
      setTimeout(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setConfetti(true);
        setAllDoneModal(true);
      }, 200);
    }
    if (!allDone) prevAllDone.current = false;
  }, [allDone]);

  const doneCount = habits.filter(h => isHabitDone(h, state.completions, today)).length;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Good day 👋</Text>
          <Text style={styles.date}>{friendlyDate(today)}</Text>
        </View>

        {/* Progress */}
        <View style={styles.progressCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={styles.progressLabel}>Today's Progress</Text>
            <Text style={styles.progressCount}>{doneCount}/{habits.length}</Text>
          </View>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, {
              width: habits.length ? `${(doneCount / habits.length) * 100}%` : '0%',
            }]} />
          </View>
          <Text style={styles.progressMsg}>
            {allDone ? '🎉 All done — incredible!' :
              doneCount === 0 ? 'Tap a habit to start your day' :
                `${habits.length - doneCount} habit${habits.length - doneCount !== 1 ? 's' : ''} remaining`}
          </Text>
        </View>

        {/* Challenge */}
        <ChallengeCard />

        {/* Habits */}
        <Text style={styles.sectionTitle}>Habits</Text>
        {habits.length === 0 && (
          <Text style={styles.empty}>No habits yet. Go to Manage to add some.</Text>
        )}
        {habits.map(h => <HabitRow key={h.id} habit={h} />)}
        <View style={{ height: 32 }} />
      </ScrollView>

      {/* All done modal */}
      <Modal transparent visible={allDoneModal} animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={{ fontSize: 64 }}>🎉</Text>
            <Text style={styles.modalTitle}>All Done!</Text>
            <Text style={styles.modalSub}>You completed every habit today. Keep the streak going!</Text>
            <TouchableOpacity style={styles.modalBtn} onPress={() => setAllDoneModal(false)}>
              <Text style={styles.modalBtnText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Confetti visible={confetti} onDone={() => setConfetti(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { padding: 20 },
  header: { marginBottom: 20, marginTop: 8 },
  greeting: { fontSize: 14, color: THEME.muted, marginBottom: 2 },
  date: { fontSize: 26, fontWeight: '800', color: THEME.text },
  progressCard: { backgroundColor: THEME.card, borderRadius: 16, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: THEME.border },
  progressLabel: { color: THEME.muted, fontSize: 13, fontWeight: '600' },
  progressCount: { color: THEME.text, fontSize: 18, fontWeight: '800' },
  progressBg: { height: 8, backgroundColor: THEME.border, borderRadius: 4, overflow: 'hidden', marginVertical: 12 },
  progressFill: { height: '100%', backgroundColor: THEME.accent, borderRadius: 4 },
  progressMsg: { color: THEME.muted, fontSize: 13, textAlign: 'center' },
  challengeCard: { backgroundColor: THEME.card, borderRadius: 16, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: THEME.accent + '55', gap: 12 },
  challengeName: { color: THEME.text, fontSize: 16, fontWeight: '700' },
  challengeSub: { color: THEME.muted, fontSize: 13, marginTop: 2 },
  dayDot: { flex: 1, height: 6, borderRadius: 3, backgroundColor: THEME.border, marginHorizontal: 2 },
  dayDotDone: { backgroundColor: THEME.accent },
  sectionTitle: { color: THEME.text, fontSize: 18, fontWeight: '700', marginBottom: 12, marginTop: 4 },
  empty: { color: THEME.muted, fontSize: 14, textAlign: 'center', padding: 20 },
  habitRow: {
    backgroundColor: THEME.card, borderRadius: 16, flexDirection: 'row',
    alignItems: 'center', marginBottom: 10, overflow: 'hidden',
    borderWidth: 1, borderColor: THEME.border,
  },
  colorBar: { width: 4, alignSelf: 'stretch' },
  habitEmoji: { fontSize: 26, marginHorizontal: 14 },
  habitName: { color: THEME.text, fontSize: 16, fontWeight: '600' },
  habitNameDone: { textDecorationLine: 'line-through', color: THEME.muted },
  habitCount: { color: THEME.muted, fontSize: 12, marginTop: 2 },
  checkbox: {
    width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: THEME.border,
    marginRight: 16, alignItems: 'center', justifyContent: 'center',
  },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 14 },
  counterBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  counterBtnText: { color: THEME.text, fontSize: 20, fontWeight: '300' },
  counterFill: {
    width: 36, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: THEME.border,
  },
  counterCount: { color: THEME.muted, fontSize: 13, fontWeight: '700' },
  modalBg: { flex: 1, backgroundColor: '#000000aa', alignItems: 'center', justifyContent: 'center' },
  modalCard: {
    backgroundColor: THEME.card, borderRadius: 24, padding: 32,
    alignItems: 'center', width: width - 64, gap: 12,
    borderWidth: 1, borderColor: THEME.border,
  },
  modalTitle: { color: THEME.text, fontSize: 26, fontWeight: '800' },
  modalSub: { color: THEME.muted, fontSize: 15, textAlign: 'center', lineHeight: 22 },
  modalBtn: { backgroundColor: THEME.accent, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32, marginTop: 8 },
  modalBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
