import type { ExerciseEntry, FoodEntry, WeightEntry } from "../types";

/**
 * Works out which meal and goal reminders to schedule for the next few days. Pure, so it can be
 * tested; lib/notifications.ts schedules the result on the phone. The plan is rebuilt whenever the
 * user logs food, exercise or weight, changes a setting, or opens the app, so a reminder is
 * skipped when that meal is already logged and the evening check-in shows today's real numbers.
 */

export type ReminderMeal = "breakfast" | "lunch" | "dinner";

export const REMINDER_MEALS: ReminderMeal[] = ["breakfast", "lunch", "dinner"];

/** "HH:MM", 24-hour, local time. */
export type MealReminderTimes = Record<ReminderMeal, string>;

export const DEFAULT_MEAL_REMINDER_TIMES: MealReminderTimes = { breakfast: "08:00", lunch: "12:30", dinner: "19:00" };

/** The times the user can pick from for each meal. */
export const MEAL_TIME_CHOICES: Record<ReminderMeal, string[]> = {
  breakfast: ["07:00", "08:00", "09:00"],
  lunch: ["12:00", "12:30", "13:30"],
  dinner: ["18:30", "19:00", "20:00"],
};

export const EVENING_CHECK_IN = "20:30";
/** Weekly weigh-in: Monday (1) morning. */
export const WEIGH_IN_DAY = 1;
export const WEIGH_IN_TIME = "07:45";
/** Scheduled ahead; the plan is refreshed every time the app opens. Keeps well under iOS's 64-notification limit. */
export const PLAN_DAYS = 7;
export const PLAN_ID_PREFIX = "yb-plan-";

export interface ReminderSettings {
  mealReminders: boolean;
  mealReminderTimes: MealReminderTimes;
  goalReminders: boolean;
  dailyCalorieGoal: number | null;
  goalWeightKg: number | null;
  weightKg: number | null;
}

export interface PlannedReminder {
  id: string;
  date: Date;
  title: string;
  body: string;
}

const MEAL_COPY: Record<ReminderMeal, { title: string; body: string }> = {
  breakfast: { title: "Breakfast time 🍳", body: "Snap your breakfast to keep today's calories and protein on track." },
  lunch: { title: "Lunch time 🍜", body: "Snap your lunch before you eat. It takes a few seconds." },
  dinner: { title: "Dinner time 🍽️", body: "Log your dinner to see how today adds up against your goal." },
};

function at(day: Date, time: string): Date {
  const [h, m] = time.split(":").map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, 0, 0);
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function planReminders(input: {
  now: Date;
  settings: ReminderSettings;
  entries: FoodEntry[];
  exerciseEntries: ExerciseEntry[];
  weightLog: WeightEntry[];
  formatKg: (kg: number) => string;
}): PlannedReminder[] {
  const { now, settings, entries, exerciseEntries, weightLog, formatKg } = input;
  const plan: PlannedReminder[] = [];
  const todayKey = dayKey(now);
  const todays = entries.filter((e) => dayKey(new Date(e.createdAt)) === todayKey);

  for (let offset = 0; offset < PLAN_DAYS; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const isToday = offset === 0;
    const stamp = dayKey(day);

    if (settings.mealReminders) {
      for (const meal of REMINDER_MEALS) {
        const date = at(day, settings.mealReminderTimes[meal]);
        if (date <= now) continue;
        if (isToday && todays.some((e) => e.mealType === meal)) continue;
        plan.push({ id: `${PLAN_ID_PREFIX}${meal}-${stamp}`, date, ...MEAL_COPY[meal] });
      }
    }

    if (settings.goalReminders) {
      const date = at(day, EVENING_CHECK_IN);
      if (date > now) {
        plan.push({ id: `${PLAN_ID_PREFIX}checkin-${stamp}`, date, ...eveningCopy(isToday, settings, todays, exerciseEntries, todayKey) });
      }
    }
  }

  if (settings.goalReminders) {
    const weighIn = nextWeighIn(now);
    const lastWeighIn = weightLog.length ? new Date(weightLog[weightLog.length - 1].createdAt) : null;
    const recentlyWeighed = lastWeighIn != null && weighIn.getTime() - lastWeighIn.getTime() < 2 * 24 * 60 * 60 * 1000;
    if (!recentlyWeighed) {
      plan.push({ id: `${PLAN_ID_PREFIX}weigh-in-${dayKey(weighIn)}`, date: weighIn, title: "Weekly weigh-in ⚖️", body: weighInBody(settings, formatKg) });
    }
  }

  return plan.sort((a, b) => a.date.getTime() - b.date.getTime());
}

function eveningCopy(
  isToday: boolean,
  settings: ReminderSettings,
  todays: FoodEntry[],
  exerciseEntries: ExerciseEntry[],
  todayKey: string,
): { title: string; body: string } {
  const goal = settings.dailyCalorieGoal;
  if (!isToday || goal == null || goal <= 0) {
    return {
      title: "Evening check-in 🎯",
      body: goal ? `How did today go against your ${goal} kcal goal? Log anything you missed.` : "How did today go? Log anything you missed to keep your progress accurate.",
    };
  }
  if (todays.length === 0) {
    return { title: "Evening check-in 🎯", body: `Nothing logged yet today. Add your meals to see where you stand against ${goal} kcal.` };
  }
  const eaten = todays.reduce((sum, e) => sum + e.analysis.nutrients.calories * e.servings, 0);
  const burned = exerciseEntries
    .filter((x) => dayKey(new Date(x.createdAt)) === todayKey)
    .reduce((sum, x) => sum + x.caloriesBurned, 0);
  const left = Math.round(goal - eaten + burned);
  if (left >= 0) {
    return { title: "On track today ✅", body: `${left} kcal left of your ${goal} kcal goal. Log anything you missed.` };
  }
  return { title: "Over today's goal", body: `${-left} kcal over your ${goal} kcal goal. A 20-minute walk burns about 100 kcal. Tomorrow is a fresh start.` };
}

function nextWeighIn(now: Date): Date {
  for (let offset = 0; offset < 8; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const date = at(day, WEIGH_IN_TIME);
    if (day.getDay() === WEIGH_IN_DAY && date > now) return date;
  }
  return at(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7), WEIGH_IN_TIME);
}

function weighInBody(settings: ReminderSettings, formatKg: (kg: number) => string): string {
  const { weightKg, goalWeightKg } = settings;
  if (weightKg == null || goalWeightKg == null) return "Log your weight this morning to track your progress.";
  const diff = weightKg - goalWeightKg;
  if (Math.abs(diff) < 0.5) return `You're at your goal of ${formatKg(goalWeightKg)}. Log today's weight to stay on it.`;
  return `Last weigh-in: ${formatKg(weightKg)}. You're ${formatKg(Math.abs(diff))} from your goal of ${formatKg(goalWeightKg)}. Log today's weight.`;
}
