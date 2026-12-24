// Core domain types shared across the app.

import type { FoodAnalysis } from "../supabase/functions/_shared/foodAnalysis";

// Food-analysis types live in the file shared with the server so both always agree.
export type {
  AnalysisConfidence,
  FoodAnalysis,
  IngredientEstimate,
  NutrientEstimate,
} from "../supabase/functions/_shared/foodAnalysis";

export type HealthCondition =
  | "diabetes"
  | "prediabetes"
  | "gout"
  | "hypertension"
  | "kidney_disease"
  | "high_cholesterol"
  | "celiac";

export const HEALTH_CONDITION_LABELS: Record<HealthCondition, string> = {
  diabetes: "Diabetes",
  prediabetes: "Prediabetes / glucose intolerance",
  gout: "Gout",
  hypertension: "Hypertension",
  kidney_disease: "Kidney disease",
  high_cholesterol: "High cholesterol / heart disease",
  celiac: "Celiac / gluten sensitivity",
};

export const HEALTH_CONDITION_ORDER: HealthCondition[] = [
  "diabetes",
  "prediabetes",
  "gout",
  "hypertension",
  "kidney_disease",
  "high_cholesterol",
  "celiac",
];

export type UnitSystem = "metric" | "imperial";

/** "daily" resets the calorie budget each midnight; "weekly" banks the surplus/deficit across a rolling 7 days (Lose It!-style calorie cycling). */
export type CalorieViewMode = "daily" | "weekly";

export type Sex = "male" | "female" | "other";

export interface HealthProfile {
  conditions: HealthCondition[];
  allergies: string[];
  dailyCalorieGoal: number | null;
  units: UnitSystem;
  onboardingComplete: boolean;
  calorieViewMode: CalorieViewMode;
  /** Opt-in: schedules a local "take a walk" reminder ~20 min after logging a meal. */
  postMealWalkReminders: boolean;
  /** Opt-in: a daily local reminder to move/log a workout. */
  workoutReminders: boolean;
  /** Opt-in: breakfast, lunch and dinner reminders, skipped once that meal is logged. */
  mealReminders: boolean;
  /** "HH:MM" local times for the meal reminders. */
  mealReminderTimes: { breakfast: string; lunch: string; dinner: string };
  /** Opt-in: an evening calorie check-in and a weekly weigh-in reminder. */
  goalReminders: boolean;
  weightKg: number | null;
  heightCm: number | null;
  age: number | null;
  sex: Sex | null;
  /** ISO 3166-1 alpha-2 code, e.g. "SG". */
  country: string | null;
  /** ISO 639-1 code, e.g. "en". */
  language: string;
  goalWeightKg: number | null;
  /** Null = derive from the calorie goal (30/40/30 split). */
  proteinGoalG: number | null;
  carbsGoalG: number | null;
  /** Calories to burn through exercise each day. */
  dailyBurnGoal: number | null;
}

export const DEFAULT_HEALTH_PROFILE: HealthProfile = {
  conditions: [],
  allergies: [],
  dailyCalorieGoal: null,
  units: "metric",
  onboardingComplete: false,
  postMealWalkReminders: false,
  workoutReminders: false,
  mealReminders: false,
  mealReminderTimes: { breakfast: "08:00", lunch: "12:30", dinner: "19:00" },
  goalReminders: false,
  calorieViewMode: "daily",
  weightKg: null,
  heightCm: null,
  age: null,
  sex: null,
  country: null,
  language: "en",
  goalWeightKg: null,
  proteinGoalG: null,
  carbsGoalG: null,
  dailyBurnGoal: null,
};

export interface WeightEntry {
  id: string;
  createdAt: string; // ISO timestamp
  weightKg: number;
}

/**
 * A local, on-device account. There is no YumBalance backend yet, so this is not synced
 * anywhere — the password is only stored as a salted SHA-256 hash in the OS keychain.
 */
export interface LocalAccount {
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}



export type EntrySource = "camera" | "gallery" | "manual" | "saved_food";



export type SafetyLevel = "safe" | "caution" | "avoid";

export interface SafetyAssessment {
  condition: HealthCondition | "allergy";
  level: SafetyLevel;
  reason: string;
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

export interface FoodEntry {
  id: string;
  createdAt: string; // ISO timestamp
  mealType: MealType;
  photoUri: string | null;
  analysis: FoodAnalysis;
  safety: SafetyAssessment[];
  servings: number;
  source: EntrySource;
  notes: string | null;
}

export interface SavedFood {
  id: string;
  name: string;
  analysis: FoodAnalysis;
  createdAt: string;
}

export interface DailyWaterLog {
  date: string; // yyyy-mm-dd
  cupsLogged: number;
}

export interface ExerciseEntry {
  id: string;
  createdAt: string; // ISO timestamp
  activityName: string;
  caloriesBurned: number;
}

export interface QuickActivity {
  emoji: string;
  name: string;
  caloriesPer30Min: number;
}

/** Rough estimates for a ~70kg adult, 30 minutes — a starting point users can adjust, not a precise calculation. */
export const QUICK_ACTIVITIES: QuickActivity[] = [
  { emoji: "🚶", name: "Walk", caloriesPer30Min: 120 },
  { emoji: "🏃", name: "Run", caloriesPer30Min: 300 },
  { emoji: "🚴", name: "Cycling", caloriesPer30Min: 250 },
  { emoji: "🏋️", name: "Strength training", caloriesPer30Min: 180 },
  { emoji: "🧘", name: "Yoga", caloriesPer30Min: 90 },
  { emoji: "🏊", name: "Swimming", caloriesPer30Min: 280 },
];
