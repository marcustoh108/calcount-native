// Meal and goal reminders: right times, skipped once a meal is logged, honest numbers.
import assert from "node:assert/strict";
import { test } from "node:test";

import { DEFAULT_MEAL_REMINDER_TIMES, PLAN_ID_PREFIX, planReminders } from "../lib/reminders/plan.ts";
import { healthProfile } from "../lib/storageGuards.ts";

const settings = (over = {}) => ({
  mealReminders: true,
  mealReminderTimes: { ...DEFAULT_MEAL_REMINDER_TIMES },
  goalReminders: true,
  dailyCalorieGoal: 1800,
  goalWeightKg: 70,
  weightKg: 74.2,
  ...over,
});
const food = (createdAt, mealType, calories, servings = 1) => ({ createdAt, mealType, servings, analysis: { nutrients: { calories } } });
const plan = (now, over = {}, extra = {}) =>
  planReminders({ now, settings: settings(over), entries: [], exerciseEntries: [], weightLog: [], formatKg: (kg) => `${Math.round(kg * 10) / 10} kg`, ...extra });

// Wednesday 23 Dec 2026, 10:00 local time.
const wed10am = new Date(2026, 11, 23, 10, 0);

test("nothing is scheduled when both reminders are off", () => {
  assert.deepEqual(plan(wed10am, { mealReminders: false, goalReminders: false }), []);
});

test("meal reminders start after now, at the chosen times, for a week", () => {
  const meals = plan(wed10am, { goalReminders: false });
  assert.equal(meals[0].title, "Lunch time 🍜");
  assert.equal(meals[0].date.getHours(), 12);
  assert.equal(meals[0].date.getMinutes(), 30);
  assert.equal(meals.length, 2 + 6 * 3, "no breakfast today (already past), then 3 a day for 6 more days");
  assert.ok(meals.every((m) => m.id.startsWith(PLAN_ID_PREFIX) && m.date > wed10am));
  assert.equal(new Set(meals.map((m) => m.id)).size, meals.length, "ids are unique");
});

test("a meal already logged today isn't reminded today, but is tomorrow", () => {
  const entries = [food(new Date(2026, 11, 23, 9, 50).toISOString(), "lunch", 500)];
  const meals = plan(wed10am, { goalReminders: false }, { entries });
  const lunches = meals.filter((m) => m.id.includes("lunch"));
  assert.equal(lunches[0].date.getDate(), 24);
});

test("the evening check-in shows calories left today, counting exercise", () => {
  const entries = [food(new Date(2026, 11, 23, 8).toISOString(), "breakfast", 400), food(new Date(2026, 11, 23, 9).toISOString(), "lunch", 300, 2)];
  const exerciseEntries = [{ createdAt: new Date(2026, 11, 23, 7).toISOString(), caloriesBurned: 200 }];
  const checkIn = plan(wed10am, { mealReminders: false }, { entries, exerciseEntries }).find((r) => r.id.includes("checkin"));
  assert.equal(checkIn.date.getHours(), 20);
  assert.match(checkIn.body, /^1000 kcal left of your 1800 kcal goal/);
});

test("the evening check-in says when the goal is passed", () => {
  const entries = [food(new Date(2026, 11, 23, 9).toISOString(), "breakfast", 2000)];
  const checkIn = plan(wed10am, { mealReminders: false }, { entries }).find((r) => r.id.includes("checkin"));
  assert.match(checkIn.body, /200 kcal over your 1800 kcal goal/);
});

test("the weekly weigh-in is next Monday morning with the distance to the goal", () => {
  const weighIn = plan(wed10am, { mealReminders: false }).find((r) => r.id.includes("weigh-in"));
  assert.equal(weighIn.date.getDay(), 1);
  assert.equal(weighIn.date.getDate(), 28);
  assert.match(weighIn.body, /You're 4\.2 kg from your goal of 70 kg/);
});

test("no weigh-in reminder right after a weigh-in", () => {
  const weightLog = [{ createdAt: new Date(2026, 11, 27, 9).toISOString(), weightKg: 74 }];
  const weighIn = plan(new Date(2026, 11, 27, 10), { mealReminders: false }, { weightLog }).find((r) => r.id.includes("weigh-in"));
  assert.equal(weighIn, undefined);
});

test("saved reminder times are checked and fall back to defaults", () => {
  const defaults = { mealReminderTimes: { ...DEFAULT_MEAL_REMINDER_TIMES } };
  const p = healthProfile({ mealReminderTimes: { breakfast: "07:00", lunch: "25:99", dinner: 7 } }, defaults);
  assert.deepEqual(p.mealReminderTimes, { breakfast: "07:00", lunch: "12:30", dinner: "19:00" });
});
