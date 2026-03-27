import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  Platform,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { fetchAllCases, isConfigured, type Customer } from "@/lib/api";
import CaseCard from "@/components/CaseCard";
import ConfigBanner from "@/components/ConfigBanner";
import Colors from "@/constants/colors";

const C = Colors.light;

const STATUS_FILTERS = ["Tất cả", "Đang xử lý", "Chờ LK", "Hoàn thành", "Hủy"];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState("Tất cả");

  const { data: cases, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["cases"],
    queryFn: fetchAllCases,
    enabled: isConfigured,
  });

  const filtered = cases?.filter((c) => {
    if (activeFilter === "Tất cả") return true;
    if (activeFilter === "Hoàn thành") {
      return c.status?.toLowerCase().includes("hoàn thành") || c.status?.toLowerCase().includes("done");
    }
    if (activeFilter === "Đang xử lý") {
      return c.status?.toLowerCase().includes("đang xử lý") || c.status?.toLowerCase().includes("processing");
    }
    if (activeFilter === "Chờ LK") {
      return c.status?.toLowerCase().includes("chờ");
    }
    if (activeFilter === "Hủy") {
      return c.status?.toLowerCase().includes("hủy") || c.status?.toLowerCase().includes("cancel");
    }
    return true;
  }) ?? [];

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const renderItem = useCallback(({ item }: { item: Customer }) => (
    <CaseCard item={item} onPress={() => router.push({ pathname: "/case/[id]", params: { id: item.id } })} />
  ), []);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Bảo Hành TV</Text>
          <Text style={styles.headerSub}>
            {cases ? `${cases.length} ca sửa chữa` : "Đang tải..."}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/case/new")}
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
        >
          <Feather name="plus" size={20} color="#fff" />
        </Pressable>
      </View>

      {/* Config Warning */}
      <ConfigBanner />

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STATUS_FILTERS}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.filtersList}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setActiveFilter(item)}
              style={[styles.filterChip, activeFilter === item && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, activeFilter === item && styles.filterTextActive]}>
                {item}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {/* List */}
      {!isConfigured ? (
        <View style={styles.center}>
          <Ionicons name="settings-outline" size={48} color={C.textSecondary} />
          <Text style={styles.errorTitle}>Chưa cấu hình</Text>
          <Text style={styles.errorSub}>Vào Secrets thêm{"\n"}EXPO_PUBLIC_SUPABASE_URL{"\n"}EXPO_PUBLIC_SUPABASE_ANON_KEY</Text>
        </View>
      ) : isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={48} color={C.textSecondary} />
          <Text style={styles.errorTitle}>Không thể kết nối</Text>
          <Text style={styles.errorSub}>Kiểm tra URL và key Supabase</Text>
          <Pressable onPress={() => refetch()} style={styles.retryBtn}>
            <Text style={styles.retryText}>Thử lại</Text>
          </Pressable>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="clipboard-outline" size={48} color={C.textSecondary} />
          <Text style={styles.errorTitle}>Không có ca nào</Text>
          <Text style={styles.errorSub}>Nhấn + để tạo ca mới</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, Platform.OS === "web" ? { paddingBottom: 34 } : {}]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={!!isFetching && !isLoading} onRefresh={refetch} tintColor={C.primary} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: C.text,
  },
  headerSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  filtersContainer: {
    marginBottom: 8,
  },
  filtersList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: C.textSecondary,
  },
  filterTextActive: {
    color: "#fff",
  },
  list: {
    paddingTop: 8,
    paddingBottom: 120,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 40,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    marginTop: 8,
  },
  errorTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
    textAlign: "center",
  },
  errorSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    textAlign: "center",
  },
  retryBtn: {
    marginTop: 8,
    backgroundColor: C.primary,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
});
