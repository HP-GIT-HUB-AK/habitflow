import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  SafeAreaView, TextInput, Modal, Alert, Dimensions, Switch,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context';
import { THEME, COLORS, uid, todayStr, Habit, HabitType } from '../types';

const { width } = Dimensions.get('window');

const EMOJIS = ['🏃','📚','💧','🧘','📓','👟','📵','😴','🥗','🚿','💪','🎯','🎨','🎵','🍎','☕','🌿','🧠','❤️','⭐'];

interface HabitFormState {
  name: string;
  emoji: string;
  color: string;
  type: HabitType;
  target: number;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

const defaultForm = (): HabitFormState => ({
  name: '',
  emoji: '🏃',
  color: COLORS[0],
  type: 'daily',
  target: 1,
  reminderEnabled: false,
  reminderHour: 9,
  reminderMinute: 0,
});

function pad(n: number) { return String(n).padStart(2, '0'); }

function HabitFormModal({
  visible,
  initial,
  onSave,
  onCancel,
}: {
  visible: boolean;
  initial: HabitFormState | null;
  onSave: (f: HabitFormState) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<HabitFormState>(initial ?? defaultForm());

  React.useEffect(() => {
    setForm(initial ?? defaultForm());
  }, [visible]);

  function set<K extends keyof HabitFormState>(k: K, v: HabitFormState[K]) {
    setForm(prev => ({ ...prev, [k]: v }));
  }

  function save() {
    if (!form.name.trim()) { Alert.alert('Name required'); return; }
    onSave(form);
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.modalSafe}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onCancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>{initial ? 'Edit Habit' : 'New Habit'}</Text>
          <TouchableOpacity onPress={save}>
            <Text style={styles.saveText}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
          {/* Name */}
          <View>
            <Text style={styles.fieldLabel}>Name</Text>
            <TextInput
              style={styles.textInput}
              value={form.name}
              onChangeText={v => set('name', v)}
              placeholder="e.g. Morning Run"
              placeholderTextColor={THEME.muted}
              maxLength={40}
            />
          </View>

          {/* Emoji */}
          <View>
            <Text style={styles.fieldLabel}>Emoji</Text>
            <View style={styles.emojiGrid}>
              {EMOJIS.map(e => (
                <TouchableOpacity
                  key={e}
                  style={[styles.emojiChip, form.emoji === e && { backgroundColor: form.color + '44', borderColor: form.color }]}
                  onPress={() => set('emoji', e)}
                >
                  <Text style={{ fontSize: 22 }}>{e}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Color */}
          <View>
            <Text style={styles.fieldLabel}>Color</Text>
            <View style={styles.colorRow}>
              {COLORS.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.colorDot, { backgroundColor: c }, form.color === c && styles.colorDotSelected]}
                  onPress={() => set('color', c)}
                />
              ))}
            </View>
          </View>

          {/* Type */}
          <View>
            <Text style={styles.fieldLabel}>Type</Text>
            <View style={styles.typeRow}>
              {(['daily', 'count'] as HabitType[]).map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeBtn, form.type === t && { backgroundColor: THEME.accent, borderColor: THEME.accent }]}
                  onPress={() => { set('type', t); if (t === 'daily') set('target', 1); }}
                >
                  <Text style={[styles.typeBtnText, form.type === t && { color: '#fff' }]}>
                    {t === 'daily' ? 'Daily (once)' : 'Count (repeat)'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Target (count only) */}
          {form.type === 'count' && (
            <View>
              <Text style={styles.fieldLabel}>Daily Target</Text>
              <View style={styles.targetRow}>
                <TouchableOpacity
                  style={styles.targetBtn}
                  onPress={() => set('target', Math.max(1, form.target - 1))}
                >
                  <Text style={styles.targetBtnText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.targetValue}>{form.target}</Text>
                <TouchableOpacity
                  style={styles.targetBtn}
                  onPress={() => set('target', Math.min(100, form.target + 1))}
                >
                  <Text style={styles.targetBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Reminder */}
          <View style={styles.reminderRow}>
            <View>
              <Text style={styles.fieldLabel}>Daily Reminder</Text>
              <Text style={styles.fieldSub}>Notify me at {pad(form.reminderHour)}:{pad(form.reminderMinute)}</Text>
            </View>
            <Switch
              value={form.reminderEnabled}
              onValueChange={v => set('reminderEnabled', v)}
              trackColor={{ true: THEME.accent }}
            />
          </View>

          {form.reminderEnabled && (
            <View style={styles.timeRow}>
              <View style={styles.timeCol}>
                <Text style={styles.fieldLabel}>Hour</Text>
                <View style={styles.targetRow}>
                  <TouchableOpacity style={styles.targetBtn} onPress={() => set('reminderHour', (form.reminderHour + 23) % 24)}>
                    <Text style={styles.targetBtnText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.targetValue}>{pad(form.reminderHour)}</Text>
                  <TouchableOpacity style={styles.targetBtn} onPress={() => set('reminderHour', (form.reminderHour + 1) % 24)}>
                    <Text style={styles.targetBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={{ color: THEME.muted, fontSize: 24, fontWeight: '300', marginTop: 20 }}>:</Text>
              <View style={styles.timeCol}>
                <Text style={styles.fieldLabel}>Minute</Text>
                <View style={styles.targetRow}>
                  <TouchableOpacity style={styles.targetBtn} onPress={() => set('reminderMinute', (form.reminderMinute + 55) % 60)}>
                    <Text style={styles.targetBtnText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.targetValue}>{pad(form.reminderMinute)}</Text>
                  <TouchableOpacity style={styles.targetBtn} onPress={() => set('reminderMinute', (form.reminderMinute + 5) % 60)}>
                    <Text style={styles.targetBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function HabitItem({ habit, onEdit, onDelete }: { habit: Habit; onEdit: () => void; onDelete: () => void }) {
  return (
    <View style={styles.habitItem}>
      <View style={[styles.colorBar, { backgroundColor: habit.color }]} />
      <Text style={styles.habitEmoji}>{habit.emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.habitName}>{habit.name}</Text>
        <Text style={styles.habitSub}>
          {habit.type === 'count' ? `×${habit.target}/day` : 'Daily'}
          {habit.reminderEnabled ? `  ·  ⏰ ${pad(habit.reminderHour)}:${pad(habit.reminderMinute)}` : ''}
        </Text>
      </View>
      <TouchableOpacity style={styles.editBtn} onPress={onEdit}>
        <Text style={styles.editBtnText}>Edit</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.deleteBtn} onPress={onDelete}>
        <Text style={styles.deleteBtnText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function ManageScreen() {
  const { state, dispatch } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);

  function openAdd() { setEditing(null); setModalVisible(true); }
  function openEdit(h: Habit) { setEditing(h); setModalVisible(true); }

  function handleSave(form: HabitFormState) {
    if (editing) {
      dispatch({ type: 'UPDATE_HABIT', habit: { ...editing, ...form } });
    } else {
      dispatch({ type: 'ADD_HABIT', habit: { id: uid(), ...form } });
    }
    setModalVisible(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleDelete(habitId: string) {
    Alert.alert('Delete Habit', 'This will remove all completion history for this habit.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: () => dispatch({ type: 'DELETE_HABIT', habitId }),
      },
    ]);
  }

  function formFromHabit(h: Habit): HabitFormState {
    return {
      name: h.name, emoji: h.emoji, color: h.color, type: h.type, target: h.target,
      reminderEnabled: h.reminderEnabled, reminderHour: h.reminderHour, reminderMinute: h.reminderMinute,
    };
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Manage</Text>

        {/* Add */}
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Text style={styles.addBtnText}>+ Add Habit</Text>
        </TouchableOpacity>

        {/* List */}
        {state.habits.length === 0 && (
          <Text style={styles.empty}>No habits yet. Tap "+ Add Habit" to create one.</Text>
        )}
        {state.habits.map(h => (
          <HabitItem
            key={h.id}
            habit={h}
            onEdit={() => openEdit(h)}
            onDelete={() => handleDelete(h.id)}
          />
        ))}

        {/* Dev Tools */}
        <View style={styles.devSection}>
          <Text style={styles.devTitle}>Developer Tools</Text>
          <TouchableOpacity style={styles.devBtn} onPress={() => dispatch({ type: 'SIMULATE_DAYS', days: 7 })}>
            <Text style={styles.devBtnText}>Simulate 7 Days</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.devBtn} onPress={() => dispatch({ type: 'SIMULATE_DAYS', days: 30 })}>
            <Text style={styles.devBtnText}>Simulate 30 Days</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.devBtn} onPress={() => {
            const active = state.challenges.find(ch => !ch.isComplete);
            if (active) dispatch({ type: 'COMPLETE_CHALLENGE', challengeId: active.id });
          }}>
            <Text style={styles.devBtnText}>Force Complete Challenge</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.devBtn} onPress={() => dispatch({ type: 'RESET_ONBOARDING' })}>
            <Text style={styles.devBtnText}>Reset Onboarding</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.devBtn, { borderColor: THEME.danger }]}
            onPress={() => Alert.alert('Clear All Data', 'This cannot be undone.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Clear', style: 'destructive', onPress: () => dispatch({ type: 'CLEAR_ALL' }) },
            ])}
          >
            <Text style={[styles.devBtnText, { color: THEME.danger }]}>Clear All Data</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>

      <HabitFormModal
        visible={modalVisible}
        initial={editing ? formFromHabit(editing) : null}
        onSave={handleSave}
        onCancel={() => setModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { padding: 20 },
  title: { fontSize: 26, fontWeight: '800', color: THEME.text, marginBottom: 16, marginTop: 8 },
  addBtn: {
    backgroundColor: THEME.accent, borderRadius: 14, padding: 16,
    alignItems: 'center', marginBottom: 16,
  },
  addBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  empty: { color: THEME.muted, fontSize: 14, textAlign: 'center', padding: 20 },
  habitItem: {
    backgroundColor: THEME.card, borderRadius: 14, flexDirection: 'row',
    alignItems: 'center', marginBottom: 10, overflow: 'hidden',
    borderWidth: 1, borderColor: THEME.border,
  },
  colorBar: { width: 4, alignSelf: 'stretch' },
  habitEmoji: { fontSize: 24, marginHorizontal: 12 },
  habitName: { color: THEME.text, fontSize: 15, fontWeight: '600' },
  habitSub: { color: THEME.muted, fontSize: 12, marginTop: 2 },
  editBtn: { paddingHorizontal: 10, paddingVertical: 6, marginRight: 4 },
  editBtnText: { color: THEME.accent, fontSize: 13, fontWeight: '600' },
  deleteBtn: { paddingHorizontal: 10, paddingVertical: 6, marginRight: 8 },
  deleteBtnText: { color: THEME.danger, fontSize: 16, fontWeight: '700' },
  devSection: {
    marginTop: 24, borderTopWidth: 1, borderTopColor: THEME.border, paddingTop: 20, gap: 10,
  },
  devTitle: { color: THEME.muted, fontSize: 13, fontWeight: '600', marginBottom: 4 },
  devBtn: {
    borderWidth: 1, borderColor: THEME.border, borderRadius: 12,
    padding: 14, alignItems: 'center',
  },
  devBtnText: { color: THEME.muted, fontSize: 14, fontWeight: '600' },
  // Modal styles
  modalSafe: { flex: 1, backgroundColor: THEME.bg },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, borderBottomWidth: 1, borderBottomColor: THEME.border,
  },
  modalTitle: { color: THEME.text, fontSize: 17, fontWeight: '700' },
  cancelText: { color: THEME.muted, fontSize: 16 },
  saveText: { color: THEME.accent, fontSize: 16, fontWeight: '700' },
  fieldLabel: { color: THEME.muted, fontSize: 12, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  fieldSub: { color: THEME.muted, fontSize: 13, marginTop: 2 },
  textInput: {
    backgroundColor: THEME.card, borderRadius: 12, padding: 14,
    color: THEME.text, fontSize: 16, borderWidth: 1, borderColor: THEME.border,
  },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emojiChip: {
    width: 44, height: 44, borderRadius: 10, borderWidth: 1.5,
    borderColor: THEME.border, alignItems: 'center', justifyContent: 'center',
  },
  colorRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorDotSelected: { borderWidth: 3, borderColor: '#fff' },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1, borderWidth: 1.5, borderColor: THEME.border,
    borderRadius: 12, padding: 12, alignItems: 'center',
  },
  typeBtnText: { color: THEME.muted, fontSize: 13, fontWeight: '600' },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  targetBtn: {
    width: 40, height: 40, borderRadius: 20, borderWidth: 1,
    borderColor: THEME.border, alignItems: 'center', justifyContent: 'center',
  },
  targetBtnText: { color: THEME.text, fontSize: 22, fontWeight: '300' },
  targetValue: { color: THEME.text, fontSize: 24, fontWeight: '700', minWidth: 40, textAlign: 'center' },
  reminderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: THEME.card, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: THEME.border,
  },
  timeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, justifyContent: 'center' },
  timeCol: { alignItems: 'center', gap: 8 },
});
