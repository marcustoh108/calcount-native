import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SelectField } from "../../components/SelectField";
import { deleteServerAccount, ServerScanError } from "../../lib/backend/api";
import { useAuth } from "../../lib/backend/AuthContext";
import { serverMode } from "../../lib/backend/supabase";
import { LANGUAGE_OPTIONS } from "../../lib/data/languages";
import { assessFoodSafety } from "../../lib/health/safetyRules";
import { LEGAL } from "../../lib/legal/config";
import { cancelDailyWorkoutReminder } from "../../lib/notifications";
import { usePremium } from "../../lib/purchases/PremiumContext";
import { ApiKeyStorage } from "../../lib/storage";
import { DAILY_SCAN_LIMIT, useAppState } from "../../lib/store/AppStateContext";
import { useTheme } from "../../lib/theme";
import { FoodEntry } from "../../lib/types";
import { suggestMealTypeForNow } from "../../lib/utils/date";

export default function Settings() {
  const theme = useTheme();
  const premium = usePremium();
  const {
    profile,
    updateProfile,
    hasApiKey,
    setApiKeyPresent,
    savedFoods,
    removeSavedFood,
    addEntry,
    account,
    scansToday,
    deleteAllData,
  } = useAppState();

  const { email: signedInEmail, signOut } = useAuth();
  const accountEmail = serverMode ? signedInEmail : (account?.email ?? null);

  const [apiKeyInput, setApiKeyInput] = useState("");

  function confirmSignOut() {
    Alert.alert("Sign out?", "Your food log and profile stay on this phone. Sign in again to scan.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: () => signOut() },
    ]);
  }

  async function emailSupport() {
    const url = `mailto:${LEGAL.contactEmail}?subject=${encodeURIComponent(`${LEGAL.appName} support`)}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("No email app found", `Please email us at ${LEGAL.contactEmail}.`);
    }
  }

  function confirmDeleteEverything() {
    Alert.alert(
      "Delete account & all data?",
      "This permanently deletes your YumBalance account and erases your profile, food log, weight history and settings from this device. It can't be undone. Today's scan count is kept, so the daily limit still applies. (Any App Store / Google Play subscription must be cancelled separately in your store account.)",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete everything",
          style: "destructive",
          onPress: async () => {
            if (serverMode && signedInEmail) {
              try {
                await deleteServerAccount();
              } catch (err) {
                Alert.alert(
                  "Couldn't delete your account",
                  err instanceof ServerScanError ? err.message : "Please check your connection and try again.",
                );
                return;
              }
              await signOut();
            }
            await cancelDailyWorkoutReminder();
            await deleteAllData();
            router.replace("/onboarding");
          },
        },
      ],
    );
  }

  async function saveApiKey() {
    const trimmed = apiKeyInput.trim();
    if (!trimmed) return;
    await ApiKeyStorage.save(trimmed);
    setApiKeyPresent(true);
    setApiKeyInput("");
    Alert.alert("Saved", "Your Anthropic API key is stored securely on this device.");
  }

  async function clearApiKey() {
    await ApiKeyStorage.clear();
    setApiKeyPresent(false);
    Alert.alert("Removed", "Scans will use demo mode until you add a key again.");
  }

  async function quickAddSavedFood(foodId: string) {
    const food = savedFoods.find((f) => f.id === foodId);
    if (!food) return;
    const safety = assessFoodSafety(food.analysis, profile);
    const entry: FoodEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      mealType: suggestMealTypeForNow(),
      photoUri: null,
      analysis: food.analysis,
      safety,
      servings: 1,
      source: "saved_food",
      notes: null,
    };
    await addEntry(entry);
    Alert.alert("Logged", `"${food.name}" added to today's log.`);
    router.push("/(tabs)/overview");
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.section, { color: theme.text }]}>Account</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={{ color: theme.text, fontWeight: "700" }}>
            {accountEmail ?? (serverMode ? "Not signed in" : "No account on this device")}
          </Text>
          {serverMode && (
            <Pressable
              onPress={signedInEmail ? confirmSignOut : () => router.push("/sign-in")}
              style={[styles.outlineBtn, { borderColor: theme.border }]}
            >
              <Text style={{ color: signedInEmail ? theme.danger : theme.primary, fontWeight: "800" }}>
                {signedInEmail ? "Sign out" : "Sign in or create account"}
              </Text>
            </Pressable>
          )}
          {premium.isPremium ? (
            <Pressable
              onPress={() => premium.manageSubscription()}
              style={[styles.outlineBtn, { borderColor: theme.border }]}
            >
              <Text style={{ color: theme.primary, fontWeight: "800" }}>Premium active · Manage subscription</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.push("/paywall")}
              style={[styles.trialBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={{ color: theme.primaryText, fontWeight: "900" }}>
                {premium.trialAvailable ? `START ${LEGAL.trialDays}-DAY FREE TRIAL` : "GET PREMIUM"}
              </Text>
            </Pressable>
          )}
        </View>

        <Text style={[styles.section, { color: theme.text }]}>AI scanning</Text>
        {serverMode ? (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ color: theme.text, fontWeight: "700" }}>
              Scans today: {Math.min(scansToday, DAILY_SCAN_LIMIT)} of {DAILY_SCAN_LIMIT}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>
              Photo and barcode scans are checked by YumBalance's secure server. Your daily scans reset at midnight
              your time. Food search is unlimited.
            </Text>
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ color: theme.text, fontWeight: "700" }}>
              {hasApiKey ? "✅ Connected to Anthropic" : "🧪 Demo mode (sample results only)"}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>
              YumBalance calls the Anthropic API directly from your device using your own key — nothing is sent to any
              YumBalance server. Get a key at console.anthropic.com.
            </Text>
            <TextInput
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              placeholder="sk-ant-..."
              placeholderTextColor={theme.textMuted}
              secureTextEntry
              autoCapitalize="none"
              style={[styles.input, { color: theme.text, borderColor: theme.border, marginTop: 12 }]}
            />
            <View style={styles.buttonRow}>
              <Pressable onPress={saveApiKey} style={[styles.smallBtn, { backgroundColor: theme.primary }]}>
                <Text style={{ color: theme.primaryText, fontWeight: "700" }}>Save key</Text>
              </Pressable>
              {hasApiKey && (
                <Pressable onPress={clearApiKey} style={styles.smallBtnGhost}>
                  <Text style={{ color: theme.danger, fontWeight: "700" }}>Remove</Text>
                </Pressable>
              )}
            </View>
            <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 10 }}>
              Scans today: {Math.min(scansToday, DAILY_SCAN_LIMIT)} of {DAILY_SCAN_LIMIT}
            </Text>
          </View>
        )}

        <Text style={[styles.section, { color: theme.text }]}>Language</Text>
        <SelectField
          placeholder="Select a language"
          value={profile.language}
          options={LANGUAGE_OPTIONS}
          onChange={(code) => updateProfile((p) => ({ ...p, language: code }))}
          searchPlaceholder="Search languages"
        />
        <Text style={{ color: theme.textMuted, fontSize: 11.5, marginTop: 6 }}>
          YumBalance is available in English. More languages are coming soon.
        </Text>

        {savedFoods.length > 0 && (
          <>
            <Text style={[styles.section, { color: theme.text }]}>My foods (one-tap logging)</Text>
            <View style={{ gap: 8 }}>
              {savedFoods.map((f) => (
                <View key={f.id} style={[styles.savedRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Pressable onPress={() => quickAddSavedFood(f.id)} style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontWeight: "700" }}>{f.name}</Text>
                    <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                      {Math.round(f.analysis.nutrients.calories)} kcal · tap to log now
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => removeSavedFood(f.id)} hitSlop={10}>
                    <Text style={{ color: theme.danger, fontSize: 18 }}>✕</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        )}

        <Text style={[styles.section, { color: theme.text }]}>Help</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={{ color: theme.text, fontSize: 14, lineHeight: 20 }} selectable>
            For support matters, please drop us an email at{" "}
            <Text style={{ color: theme.primary, fontWeight: "700" }}>{LEGAL.contactEmail}</Text>
          </Text>
          <Pressable onPress={emailSupport} style={[styles.trialBtn, { backgroundColor: theme.primary }]}>
            <Text style={{ color: theme.primaryText, fontWeight: "800" }}>Email support</Text>
          </Pressable>
        </View>

        <Text style={[styles.section, { color: theme.text }]}>Legal</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, paddingVertical: 4 }]}>
          <Pressable
            onPress={() => router.push("/sources")}
            style={[styles.linkRow, { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
          >
            <Text style={{ color: theme.text, fontWeight: "600" }}>Health information sources</Text>
            <Text style={{ color: theme.textMuted, fontSize: 18 }}>›</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: "/legal", params: { doc: "privacy" } })}
            style={[styles.linkRow, { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
          >
            <Text style={{ color: theme.text, fontWeight: "600" }}>Privacy Policy</Text>
            <Text style={{ color: theme.textMuted, fontSize: 18 }}>›</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: "/legal", params: { doc: "terms" } })}
            style={styles.linkRow}
          >
            <Text style={{ color: theme.text, fontWeight: "600" }}>Terms of Use</Text>
            <Text style={{ color: theme.textMuted, fontSize: 18 }}>›</Text>
          </Pressable>
        </View>

        <Text style={[styles.section, { color: theme.text }]}>About</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={{ color: theme.textMuted, fontSize: 12.5, lineHeight: 18 }}>
            YumBalance is a calorie and macro tracker. Its health risk flags come from general nutrition rules and AI
            photo estimates. They are not medical advice and can be wrong, and a meal without a flag isn't confirmed
            safe for you. Always follow your doctor's or dietitian's advice, especially for diabetes, kidney disease or
            other serious conditions.
          </Text>
          <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 10 }}>
            {LEGAL.appName} is made by {LEGAL.owner}, Singapore.
          </Text>
        </View>

        <Pressable onPress={confirmDeleteEverything} style={[styles.deleteBtn, { borderColor: theme.danger }]}>
          <Text style={{ color: theme.danger, fontWeight: "800" }}>Delete account & all data</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, paddingBottom: 48, gap: 4 },
  section: { fontSize: 15, fontWeight: "700", marginTop: 22, marginBottom: 8 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  buttonRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  smallBtn: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 11 },
  smallBtnGhost: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 11, justifyContent: "center" },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  row: { flexDirection: "row", gap: 8, alignItems: "center" },
  savedRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  trialBtn: { borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 12 },
  outlineBtn: { borderWidth: 1, borderRadius: 12, paddingVertical: 11, alignItems: "center", marginTop: 12 },
  linkRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12 },
  deleteBtn: { borderWidth: 1.5, borderRadius: 12, paddingVertical: 13, alignItems: "center", marginTop: 28 },
});
