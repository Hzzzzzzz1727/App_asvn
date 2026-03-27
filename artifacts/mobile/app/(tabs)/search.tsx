import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Platform,
  Pressable,
} from "react-native";
import { TextInput } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { searchCases, isConfigured, type Customer } from "@/lib/api";
import CaseCard from "@/components/CaseCard";
import Colors from "@/constants/colors";

const C = Colors.light;

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: results, isLoading, isError } = useQuery({
    queryKey: ["search", query],
    queryFn: () => (query.trim().length >= 2 ? searchCases(query.trim()) : Promise.resolve<Customer[]>([])),
    enabled: isConfigured && query.trim().length >= 2,
    staleTime: 10_000,
  });

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tìm Kiếm</Text>
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <Feather name="search" size={18} color={C.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Tên, SĐT, serial, mã ca, model..."
          placeholderTextColor={C.textSecondary}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {query.length > 0 && Platform.OS !== "ios" && (
          <Pressable onPress={() => setQuery("")}>
            <Feather name="x-circle" size={18} color={C.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* Content */}
      {query.trim().length < 2 ? (
        <View style={styles.center}>
          <Feather name="search" size={48} color={C.border} />
          <Text style={styles.hintTitle}>Nhập để tìm kiếm</Text>
          <Text style={styles.hintSub}>Tìm theo tên khách hàng, SĐT,{"\n"}số serial, mã ca, hoặc model TV</Text>
        </View>
      ) : isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={C.textSecondary} />
          <Text style={styles.hintTitle}>Lỗi kết nối</Text>
        </View>
      ) : results && results.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="search-outline" size={40} color={C.textSecondary} />
          <Text style={styles.hintTitle}>Không tìm thấy kết quả</Text>
          <Text style={styles.hintSub}>Thử từ khóa khác</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <CaseCard item={item} onPress={() => router.push({ pathname: "/case/[id]", params: { id: item.id } })} />
          )}
          contentContainerStyle={[styles.list, Platform.OS === "web" ? { paddingBottom: 34 } : {}]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: C.text,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.card,
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: C.border,
    gap: 10,
  },
  searchIcon: {},
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: C.text,
  },
  list: { paddingTop: 8, paddingBottom: 120 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 40,
  },
  hintTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
    textAlign: "center",
  },
  hintSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
});
