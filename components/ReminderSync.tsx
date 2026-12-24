import { useEffect } from "react";

import { syncPlannedReminders } from "../lib/notifications";
import { planReminders } from "../lib/reminders/plan";
import { useAppState } from "../lib/store/AppStateContext";
import { formatWeight } from "../lib/utils/units";

/**
 * Keeps the meal and goal reminders up to date. Re-plans whenever the user logs food, exercise
 * or weight, changes a reminder setting, or a new day starts (including when the app returns to
 * the foreground), so a logged meal's reminder is dropped and the evening check-in is current.
 */
export function ReminderSync() {
  const { ready, today, profile, entries, exerciseEntries, weightLog } = useAppState();
  const { mealReminders, mealReminderTimes, goalReminders, dailyCalorieGoal, goalWeightKg, weightKg, units } = profile;

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      const plan = planReminders({
        now: new Date(),
        settings: { mealReminders, mealReminderTimes, goalReminders, dailyCalorieGoal, goalWeightKg, weightKg },
        entries,
        exerciseEntries,
        weightLog,
        formatKg: (kg) => formatWeight(kg, units),
      });
      syncPlannedReminders(plan).catch((e) => console.warn("Couldn't update reminders:", e));
    }, 1500);
    return () => clearTimeout(timer);
  }, [ready, today, mealReminders, mealReminderTimes, goalReminders, dailyCalorieGoal, goalWeightKg, weightKg, units, entries, exerciseEntries, weightLog]);

  return null;
}
