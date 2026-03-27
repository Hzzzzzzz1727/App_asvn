import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { isConfigured } from "@/lib/api";

export default function ConfigBanner() {
  if (isConfigured) return null;

  return (
    <View style={styles.banner}>
      <Feather name="alert-triangle" size={16} color="#F59E0B" />
      <Text style={styles.text}>
        Chưa cấu hình Supabase. Vào Secrets thêm EXPO_PUBLIC_SUPABASE_URL và EXPO_PUBLIC_SUPABASE_ANON_KEY để kết nối dữ liệu.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: "#FEF3C7",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FCD34D",
  },
  text: {
    flex: 1,
    fontSize: 12,
    color: "#92400E",
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
});
