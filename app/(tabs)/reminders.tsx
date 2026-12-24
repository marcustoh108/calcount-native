import React from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  cancelDailyWorkoutReminder,
  requestNotificationPermission,
  scheduleDailyWorkoutReminder,
} from "../../lib/notifications";
import { EVENING_CHECK_IN, MEAL_TIME_CHOICES, REMINDER_MEALS, type ReminderMeal } from "../../lib/reminders/plan";
import { useAppState } from "../../lib/store/AppStateContext";
import { useTheme } from "../../lib/theme";

const MEAL_LABEL: Record<ReminderMeal, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" };

/** "19:00" → "7:00 PM" in the phone's own format. */
function timeLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

async function askPermission(): Promise<boolean> {
  const granted = await requestNotificationPermission();
  if (!granted) {
    Alert.alert(
      "Notifications disabled",
      "YumBalance can't schedule reminders without notification permission. Enable it for YumBalance in your phone's system settings.",
    );
  }
  return granted;
}

export default function Reminders() {
  const theme = useTheme();
  const { profile, updateProfile } = useAppState();

  async function toggleMealReminders(value: boolean) {
    if (value && !(await askPermission())) return;
    updateProfile((prev) => ({ ...prev, mealReminders: value }));
  }

  async function toggleGoalReminders(value: boolean) {
    if (value && !(await askPermission())) return;
    updateProfile((prev) => ({ ...prev, goalReminders: value }));
  }

  function setMealTime(meal: ReminderMeal, time: string) {
    updateProfile((prev) => ({ ...prev, mealReminderTimes: { ...prev.mealReminderTimes, [meal]: time } }));
  }

  async function toggleWalkReminders(value: boolean) {
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          "Notifications disabled",
          "YumBalance can't schedule reminders without notification permission. Enable it for YumBalance in your phone's system settings.",
        );
        return;
      }
    }
    updateProfile((prev) => ({ ...prev, postMealWalkReminders: value }));
  }

  async function toggleWorkoutReminders(value: boolean) {
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          "Notifications disabled",
          "YumBalance can't schedule reminders without notification permission. Enable it for YumBalance in your phone's system settings.",
        );
        return;
      }
      await scheduleDailyWorkoutReminder();
    } else {
      await cancelDailyWorkoutReminder();
    }
    updateProfile((prev) => ({ ...prev, workoutReminders: value }));
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={{ color: theme.textMuted, fontSize: 12.5, marginBottom: 14, lineHeight: 18 }}>
          Local, on-device reminders — nothing is sent to a server, and you can turn any of them off
          at any time.
        </Text>

        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, marginBottom: 10 }]}>
          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={{ color: theme.text, fontWeight: "700" }}>🍽️ Meal reminders</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 4, lineHeight: 16 }}>
                A nudge to snap breakfast, lunch and dinner. Skipped if you've already logged that meal today.
              </Text>
            </View>
            <Switch value={profile.mealReminders} onValueChange={toggleMealReminders} trackColor={{ true: theme.primary }} />
          </View>
          {profile.mealReminders &&
            REMINDER_MEALS.map((meal) => (
              <View key={meal} style={styles.timeRow}>
                <Text style={{ color: theme.text, fontWeight: "600", width: 82 }}>{MEAL_LABEL[meal]}</Text>
                <View style={styles.chips}>
                  {MEAL_TIME_CHOICES[meal].map((t) => {
                    const selected = profile.mealReminderTimes[meal] === t;
                    return (
                      <Pressable
                        key={t}
                        onPress={() => setMealTime(meal, t)}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        style={[
                          styles.chip,
                          { borderColor: selected ? theme.primary : theme.border, backgroundColor: selected ? theme.primary : "transparent" },
                        ]}
                      >
                        <Text style={{ color: selected ? theme.primaryText : theme.text, fontSize: 12.5, fontWeight: "600" }}>
                          {timeLabel(t)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
        </View>

        <View style={[styles.card, styles.row, { backgroundColor: theme.card, borderColor: theme.border, marginBottom: 10 }]}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={{ color: theme.text, fontWeight: "700" }}>🎯 Goal check-ins</Text>
            <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 4, lineHeight: 16 }}>
              At {timeLabel(EVENING_CHECK_IN)}, how many calories you have left today. Every Monday morning, a reminder to
              weigh in with how far you are from your goal weight.
            </Text>
          </View>
          <Switch value={profile.goalReminders} onValueChange={toggleGoalReminders} trackColor={{ true: theme.primary }} />
        </View>

        <View style={[styles.card, styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={{ color: theme.text, fontWeight: "700" }}>🚶 Post-meal walk reminder</Text>
            <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 4, lineHeight: 16 }}>
              A local notification ~20 minutes after you log a meal, suggesting a short walk.
            </Text>
          </View>
          <Switch
            value={profile.postMealWalkReminders}
            onValueChange={toggleWalkReminders}
            trackColor={{ true: theme.primary }}
          />
        </View>

        <View style={[styles.card, styles.row, { backgroundColor: theme.card, borderColor: theme.border, marginTop: 10 }]}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={{ color: theme.text, fontWeight: "700" }}>🏋️ Daily workout reminder</Text>
            <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 4, lineHeight: 16 }}>
              A daily nudge at 6:00 PM to move and log a workout, so calories in and out stay balanced.
            </Text>
          </View>
          <Switch
            value={profile.workoutReminders}
            onValueChange={toggleWorkoutReminders}
            trackColor={{ true: theme.primary }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14 },
  row: { flexDirection: "row", alignItems: "center" },
  timeRow: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, flex: 1 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
});
