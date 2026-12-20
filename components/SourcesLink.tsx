import { router } from "expo-router";
import React from "react";
import { Pressable, Text } from "react-native";

import { useTheme } from "../lib/theme";

/** A tappable "Sources" link to the health information sources screen (App Store guideline 1.4.1). */
export function SourcesLink({ label = "Sources for this information ›" }: { label?: string }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push("/sources")}
      accessibilityRole="link"
      hitSlop={8}
      style={{ alignSelf: "flex-start", marginTop: 6 }}
    >
      <Text style={{ color: theme.primary, fontSize: 12.5, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );
}
