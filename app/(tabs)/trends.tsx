import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { computeMilestones, MilestoneBadges } from "../../components/MilestoneBadges";
import { RadialGauge } from "../../components/RadialGauge";
import { SourcesLink } from "../../components/SourcesLink";
import { WeightTrendChart } from "../../components/WeightTrendChart";
import { MIN_DAYS_FOR_INSIGHTS, weeklyInsights } from "../../lib/insights/weeklyInsights";
import { useAppState } from "../../lib/store/AppStateContext";
import { useTheme } from "../../lib/theme";
import { dayKeyFromIso, lastNDays } from "../../lib/utils/date";
import { macroTargetsForProfile, round, sumTotals } from "../../lib/utils/nutrition";

const GENERAL_SODIUM_GUIDE_MG = 2300;

function weekdayShort(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short" });
}

export default function Trends() {
  const theme = useTheme();
  const { entries, profile, streakDays, weightLog, today } = useAppState();

  // Recomputed when `today` changes, so the week moves on at midnight.
  const days = useMemo(() => lastNDays(7), [today]);
  const perDay = useMemo(
    () =>
      days.map((key) => {
        const dayEntries = entries.filter((e) => dayKeyFromIso(e.createdAt) === key);
        return { key, totals: sumTotals(dayEntries), count: dayEntries.length };
      }),
    [days, entries],
  );

  const maxCalories = Math.max(1, ...perDay.map((d) => d.totals.calories));
  const activeDays = perDay.filter((d) => d.count > 0);
  const avgCalories = activeDays.length
    ? activeDays.reduce((sum, d) => sum + d.totals.calories, 0) / activeDays.length
    : 0;
  const avgProtein = activeDays.length
    ? activeDays.reduce((sum, d) => sum + d.totals.proteinG, 0) / activeDays.length
    : 0;
  const avgSodium = activeDays.length
    ? activeDays.reduce((sum, d) => sum + d.totals.sodiumMg, 0) / activeDays.length
    : 0;
  const targets = useMemo(() => macroTargetsForProfile(profile), [profile]);
  const calorieGoalRef = profile.dailyCalorieGoal ?? 2000;
  const milestones = useMemo(() => computeMilestones(streakDays, entries.length), [streakDays, entries.length]);
  const week = useMemo(() => {
    const inWeek = new Set(days);
    const mealFlags = entries.filter((e) => inWeek.has(dayKeyFromIso(e.createdAt))).map((e) => e.safety);
    return weeklyInsights(perDay, targets, profile.dailyCalorieGoal, mealFlags);
  }, [days, entries, perDay, targets, profile.dailyCalorieGoal]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>This week</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {week.insights.length === 0 ? (
            <Text style={{ color: theme.textMuted, fontSize: 13, lineHeight: 18 }}>
              Log meals on at least {MIN_DAYS_FOR_INSIGHTS} days this week to see insights on your calories, protein,
              carbs and fat.
            </Text>
          ) : (
            <>
              {week.insights.map((i) => (
                <View key={i.text} style={styles.insightRow}>
                  <View style={[styles.insightDot, { backgroundColor: i.tone === "good" ? theme.safe : theme.caution }]} />
                  <Text style={{ color: theme.text, fontSize: 14, flex: 1, lineHeight: 19 }}>{i.text}</Text>
                </View>
              ))}
              <Text style={{ color: theme.textMuted, fontSize: 11.5, lineHeight: 16 }}>
                Based on {week.daysLogged} days you logged in the last 7. Estimates, not medical advice.
              </Text>
              <SourcesLink />
            </>
          )}
        </View>

        <Text style={[styles.title, { color: theme.text }]}>Weight</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <WeightTrendChart entries={weightLog} units={profile.units} goalWeightKg={profile.goalWeightKg} />
        </View>

        <Text style={[styles.title, { color: theme.text }]}>Calories — last 7 days</Text>

        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {perDay.map((d) => (
            <View key={d.key} style={styles.barRow}>
              <Text style={[styles.barLabel, { color: theme.textMuted }]}>{weekdayShort(d.key)}</Text>
              <View style={[styles.barTrack, { backgroundColor: theme.cardAlt }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${(d.totals.calories / maxCalories) * 100}%`,
                      backgroundColor:
                        profile.dailyCalorieGoal && d.totals.calories > profile.dailyCalorieGoal
                          ? theme.avoid
                          : theme.dialCalories,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.barValue, { color: theme.text }]}>{round(d.totals.calories)}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.title, { color: theme.text }]}>Weekly averages</Text>
        <View style={[styles.card, styles.avgRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <RadialGauge
            size={84}
            strokeWidth={9}
            progress={avgCalories / calorieGoalRef}
            color={theme.dialCalories}
            overColor={theme.avoid}
            value={round(avgCalories).toString()}
            unit="kcal/day"
          />
          <RadialGauge
            size={84}
            strokeWidth={9}
            progress={avgProtein / targets.proteinG}
            color={theme.dialProtein}
            value={round(avgProtein).toString()}
            unit="g protein"
          />
          <RadialGauge
            size={84}
            strokeWidth={9}
            progress={avgSodium / GENERAL_SODIUM_GUIDE_MG}
            color={theme.dialSodium}
            overColor={theme.avoid}
            value={round(avgSodium).toString()}
            unit="mg sodium"
          />
        </View>

        <Text style={[styles.title, { color: theme.text }]}>Milestones</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.streakBig, { color: theme.text }]}>🔥 {streakDays} day streak</Text>
          <Text style={{ color: theme.textMuted, fontSize: 12.5, marginTop: 4, marginBottom: 12 }}>
            Log at least one meal a day to keep it going.
          </Text>
          <MilestoneBadges milestones={milestones} />
        </View>

        {profile.conditions.length === 0 && (
          <Text style={{ color: theme.textMuted, fontSize: 12.5, marginTop: 8 }}>
            Add health conditions in Personal to see condition-specific weekly risk trends.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 10 },
  title: { fontSize: 16, fontWeight: "700", marginTop: 12, marginBottom: 4 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 10 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  barLabel: { width: 32, fontSize: 12 },
  barTrack: { flex: 1, height: 12, borderRadius: 6, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 6 },
  barValue: { width: 44, fontSize: 12, textAlign: "right" },
  avgRow: { flexDirection: "row", justifyContent: "space-around" },
  streakBig: { fontSize: 20, fontWeight: "800" },
  insightRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  insightDot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
});
