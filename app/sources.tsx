import { Stack } from "expo-router";
import React from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { HEALTH_SOURCE_GROUPS, SOURCES_DISCLAIMER } from "../lib/health/sources";
import { useTheme } from "../lib/theme";

async function openSource(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Couldn't open the link", `Please visit ${url} in your browser.`);
  }
}

export default function SourcesScreen() {
  const theme = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: "Sources" }} />
      <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>Health information sources</Text>
        <Text style={[styles.body, { color: theme.textMuted, marginTop: 6 }]}>{SOURCES_DISCLAIMER}</Text>
        {HEALTH_SOURCE_GROUPS.map((group) => (
          <View
            key={group.topic}
            style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <Text style={[styles.heading, { color: theme.text }]}>{group.topic}</Text>
            <Text style={[styles.body, { color: theme.textMuted }]}>{group.usedFor}</Text>
            {group.sources.map((s) => (
              <Pressable
                key={s.url}
                onPress={() => openSource(s.url)}
                accessibilityRole="link"
                style={styles.source}
              >
                <Text style={{ color: theme.primary, fontWeight: "700", fontSize: 13.5, lineHeight: 19 }}>
                  {s.title} ↗
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 1 }}>{s.publisher}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 48 },
  title: { fontSize: 24, fontWeight: "800" },
  card: { marginTop: 14, borderWidth: 1, borderRadius: 14, padding: 14 },
  heading: { fontSize: 15, fontWeight: "800", marginBottom: 4 },
  body: { fontSize: 13, lineHeight: 19 },
  source: { marginTop: 10 },
});
