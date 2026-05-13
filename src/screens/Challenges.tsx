import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  SafeAreaView, Modal, Dimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context';
import {
  THEME, uid, todayStr, challengeDaysComplete, Challenge,
} from '../types';

const { width } = Dimensions.get('window');

const DURATIONS = [3, 7, 14, 30];

function ActiveChallengeCard({ challenge }: { challenge: Challenge }) {
  const { state, dispatch } = useApp();
  const done = challengeDaysComplete(challenge, state.habits, state.completions);
  const pct = Math.min(done / challenge.duration, 1);
  const isComplete = done >= challenge.duration;

  function claim() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    dispatch({ type: 'COMPLETE_CHALLENGE', challengeId: challenge.id });
  }

  return (
    <View style={[styles.card, { borderColor: THEME.accent + '88' }]}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.cardTitle}>{challenge.name}</Text>
          <Text style={styles.cardSub}>{done} of {challenge.duration} days complete</Text>
        </View>
        <Text style={{ fontSize: 30 }}>🏆</Text>
      </View>

      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${pct * 100}%` }]} />
      </View>

      <View style={styles.dotRow}>
        {Array.from({ length: challenge.duration }).map((_, i) => (
          <View key={i} style={[styles.dot, i < done && styles.dotDone]} />
        ))}
      </View>

      <Text style={styles.cardNote}>
        {isComplete
          ? '🎉 Challenge complete!'
          : `${challenge.duration - done} day${challenge.duration - done !== 1 ? 's' : ''} remaining`}
      </Text>

      {isComplete && !challenge.rewardClaimed && (
        <TouchableOpacity style={styles.claimBtn} onPress={claim}>
          <Text style={styles.claimBtnText}>Claim Reward 🎁</Text>
        </TouchableOpacity>
      )}

      {/* Habit list */}
      <View style={{ marginTop: 12, gap: 6 }}>
        <Text style={styles.fieldLabel}>Habits in this challenge</Text>
        {challenge.habitIds.map(hid => {
          const h = state.habits.find(x => x.id === hid);
          if (!h) return null;
          const today = todayStr();
          const todayDone = state.completions.some(c => c.habitId === hid && c.date === today && c.count >= h.target);
          return (
            <View key={hid} style={styles.challengeHabitRow}>
              <Text style={{ fontSize: 16 }}>{h.emoji}</Text>
              <Text style={[styles.challengeHabitName, todayDone && styles.habitDone]}>{h.name}</Text>
              {todayDone && <Text style={styles.doneCheck}>✓</Text>}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function CompletedCard({ challenge }: { challenge: Challenge }) {
  return (
    <View style={[styles.card, { opacity: 0.7 }]}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.cardTitle}>{challenge.name}</Text>
          <Text style={styles.cardSub}>{challenge.duration}-day challenge</Text>
        </View>
        <Text style={{ fontSize: 28 }}>{challenge.rewardClaimed ? '🏅' : '✅'}</Text>
      </View>
      <View style={[styles.progressBg, { marginTop: 8 }]}>
        <View style={[styles.progressFill, { width: '100%' }]} />
      </View>
    </View>
  );
}

function CreateChallengeModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const [name, setName] = useState('');
  const [duration, setDuration] = useState(7);
  const [selectedHabits, setSelectedHabits] = useState<string[]>([]);

  React.useEffect(() => {
    if (visible) {
      setName('');
      setDuration(7);
      setSelectedHabits(state.habits.map(h => h.id));
    }
  }, [visible]);

  function toggle(id: string) {
    setSelectedHabits(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  function create() {
    const challengeName = name.trim() || `${duration}-Day Challenge`;
    const habitIds = selectedHabits.length > 0 ? selectedHabits : state.habits.map(h => h.id);
    const challenge: Challenge = {
      id: uid(),
      name: challengeName,
      habitIds,
      duration,
      startDate: todayStr(),
      isComplete: false,
      rewardClaimed: false,
    };
    dispatch({ type: 'CREATE_CHALLENGE', challenge });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.modalSafe}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>New Challenge</Text>
          <TouchableOpacity onPress={create} disabled={state.habits.length === 0}>
            <Text style={[styles.saveText, state.habits.length === 0 && { opacity: 0.4 }]}>Create</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
          {/* Name */}
          <View>
            <Text style={styles.fieldLabel}>Challenge Name (optional)</Text>
            <View style={styles.textInputWrapper}>
              <Text
                style={[styles.textInput, { color: name ? THEME.text : THEME.muted }]}
                onPress={() => {}}
              >
                {name || `${duration}-Day Challenge`}
              </Text>
            </View>
            <View style={styles.durationRow}>
              {DURATIONS.map(d => (
                <TouchableOpacity
                  key={d}
                  style={[styles.durationBtn, duration === d && { backgroundColor: THEME.accent, borderColor: THEME.accent }]}
                  onPress={() => { setDuration(d); if (!name) {} }}
                >
                  <Text style={[styles.durationBtnText, duration === d && { color: '#fff' }]}>{d}d</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Habits */}
          <View>
            <Text style={styles.fieldLabel}>Include Habits</Text>
            {state.habits.length === 0 && (
              <Text style={{ color: THEME.muted, fontSize: 14 }}>Add habits in Manage first.</Text>
            )}
            {state.habits.map(h => {
              const on = selectedHabits.includes(h.id);
              return (
                <TouchableOpacity
                  key={h.id}
                  style={[styles.habitToggleRow, on && { borderColor: h.color, backgroundColor: h.color + '18' }]}
                  onPress={() => toggle(h.id)}
                >
                  <Text style={{ fontSize: 20 }}>{h.emoji}</Text>
                  <Text style={[styles.habitToggleName, on && { color: h.color }]}>{h.name}</Text>
                  {on && <Text style={[styles.checkmark, { color: h.color }]}>✓</Text>}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

export default function ChallengesScreen() {
  const { state } = useApp();
  const [createVisible, setCreateVisible] = useState(false);

  const active = state.challenges.filter(ch => !ch.isComplete);
  const completed = state.challenges.filter(ch => ch.isComplete);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Challenges</Text>
          <TouchableOpacity style={styles.newBtn} onPress={() => setCreateVisible(true)}>
            <Text style={styles.newBtnText}>+ New</Text>
          </TouchableOpacity>
        </View>

        {/* Active */}
        {active.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={{ fontSize: 40 }}>🏆</Text>
            <Text style={styles.emptyTitle}>No Active Challenge</Text>
            <Text style={styles.emptyDesc}>Start a challenge to push your consistency.</Text>
            <TouchableOpacity style={styles.startBtn} onPress={() => setCreateVisible(true)}>
              <Text style={styles.startBtnText}>Start a Challenge</Text>
            </TouchableOpacity>
          </View>
        )}
        {active.map(ch => <ActiveChallengeCard key={ch.id} challenge={ch} />)}

        {/* Completed */}
        {completed.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Completed</Text>
            {completed.map(ch => <CompletedCard key={ch.id} challenge={ch} />)}
          </>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      <CreateChallengeModal visible={createVisible} onClose={() => setCreateVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { padding: 20 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, marginTop: 8 },
  title: { fontSize: 26, fontWeight: '800', color: THEME.text },
  newBtn: { backgroundColor: THEME.accent, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  newBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  card: { backgroundColor: THEME.card, borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: THEME.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  cardTitle: { color: THEME.text, fontSize: 17, fontWeight: '700' },
  cardSub: { color: THEME.muted, fontSize: 13, marginTop: 3 },
  cardNote: { color: THEME.muted, fontSize: 13, textAlign: 'center', marginTop: 8 },
  progressBg: { height: 8, backgroundColor: THEME.border, borderRadius: 4, overflow: 'hidden', marginBottom: 10 },
  progressFill: { height: '100%', backgroundColor: THEME.accent, borderRadius: 4 },
  dotRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dot: { flex: 1, height: 6, borderRadius: 3, backgroundColor: THEME.border, minWidth: 6, maxWidth: 20 },
  dotDone: { backgroundColor: THEME.accent },
  claimBtn: { backgroundColor: THEME.accent, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 12 },
  claimBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  challengeHabitRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  challengeHabitName: { flex: 1, color: THEME.text, fontSize: 14 },
  habitDone: { textDecorationLine: 'line-through', color: THEME.muted },
  doneCheck: { color: THEME.success, fontWeight: '700' },
  emptyCard: {
    backgroundColor: THEME.card, borderRadius: 16, padding: 32, alignItems: 'center',
    borderWidth: 1, borderColor: THEME.border, marginBottom: 16, gap: 8,
  },
  emptyTitle: { color: THEME.text, fontSize: 18, fontWeight: '700' },
  emptyDesc: { color: THEME.muted, fontSize: 14, textAlign: 'center' },
  startBtn: { backgroundColor: THEME.accent, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24, marginTop: 8 },
  startBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  sectionTitle: { color: THEME.text, fontSize: 16, fontWeight: '700', marginBottom: 10, marginTop: 4 },
  // Modal
  modalSafe: { flex: 1, backgroundColor: THEME.bg },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, borderBottomWidth: 1, borderBottomColor: THEME.border,
  },
  modalTitle: { color: THEME.text, fontSize: 17, fontWeight: '700' },
  cancelText: { color: THEME.muted, fontSize: 16 },
  saveText: { color: THEME.accent, fontSize: 16, fontWeight: '700' },
  fieldLabel: { color: THEME.muted, fontSize: 12, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  textInputWrapper: { backgroundColor: THEME.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: THEME.border, marginBottom: 12 },
  textInput: { fontSize: 16 },
  durationRow: { flexDirection: 'row', gap: 10 },
  durationBtn: { flex: 1, borderWidth: 1.5, borderColor: THEME.border, borderRadius: 10, padding: 10, alignItems: 'center' },
  durationBtnText: { color: THEME.muted, fontWeight: '700', fontSize: 14 },
  habitToggleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12,
    borderRadius: 12, borderWidth: 1.5, borderColor: THEME.border,
    marginBottom: 8, backgroundColor: THEME.card,
  },
  habitToggleName: { flex: 1, color: THEME.text, fontSize: 14, fontWeight: '600' },
  checkmark: { fontWeight: '800', fontSize: 14 },
});
