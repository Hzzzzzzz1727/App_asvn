import React, { useState, useCallback, useMemo } from "react";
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
import {
  fetchAllCases,
  isConfigured,
  filterByKho,
  filterByStatus,
  getStatusLabel,
  type Customer,
  type KhoType,
  KHO_MAIN,
  KHO_EXTENDED,
} from "@/lib/api";
import CaseCard from "@/components/CaseCard";
import ConfigBanner from "@/components/ConfigBanner";
import Colors from "@/constants/colors";

const C = Colors.light;

type StatusFilter = "all" | "0" | "1" | "2" | "huy";

const STATUS_BUTTONS: { key: StatusFilter; label: string; color: string; icon: string }[] = [
  { key: "0", label: "Đang làm", color: "#F59E0B", icon: "⚡" },
  { key: "1", label: "Chờ LK",   color: "#3B82F6", icon: "⏳" },
  { key: "2", label: "Xong",     color: "#22C55E", icon: "✅" },
];

function countByStatus(cases: Customer[], statusKey: StatusFilter): number {
  if (statusKey === "all") return cases.length;
  return cases.filter((c) => {
    const label = getStatusLabel(c.status);
    if (statusKey === "0") return label === "Đang làm";
    if (statusKey === "1") return label === "Chờ LK";
    if (statusKey === "2") return label === "Xong";
    if (statusKey === "huy") return label === "Hủy";
    return false;
  }).length;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [gearMode, setGearMode] = useState(false);
  const [activeKho, setActiveKho] = useState<KhoType>("TDP");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const { data: allCases, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["cases"],
    queryFn: fetchAllCases,
    enabled: isConfigured,
  });

  const khoList = gearMode ? KHO_EXTENDED : KHO_MAIN;

  // When switching gear mode, reset to first kho of that mode
  const handleGearToggle = () => {
    const nextGear = !gearMode;
    setGearMode(nextGear);
    setActiveKho(nextGear ? KHO_EXTENDED[0] : KHO_MAIN[0]);
    setStatusFilter("all");
  };

  const handleKhoSelect = (kho: KhoType) => {
    setActiveKho(kho);
    setStatusFilter("all");
  };

  const khoCases = useMemo(
    () => (allCases ? filterByKho(allCases, activeKho) : []),
    [allCases, activeKho]
  );

  const filtered = useMemo(
    () => filterByStatus(khoCases, statusFilter),
    [khoCases, statusFilter]
  );

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const renderItem = useCallback(
    ({ item }: { item: Customer }) => (
      <CaseCard
        item={item}
        onPress={() => router.push({ pathname: "/case/[id]", params: { id: item.id } })}
      />
    ),
    []
  );

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Bảo Hành TV</Text>
          <Text style={styles.headerSub}>Xiaomi – Đà Nẵng</Text>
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

      {/* Kho Selector */}
      <View style={styles.khoRow}>
        {/* Gear toggle */}
        <Pressable
          onPress={handleGearToggle}
          style={[styles.gearBtn, gearMode && styles.gearBtnActive]}
        >
          <Feather name="settings" size={18} color={gearMode ? C.primary : C.textSecondary} />
        </Pressable>

        {/* Kho buttons */}
        {khoList.map((kho) => {
          const count = allCases ? filterByKho(allCases, kho).length : 0;
          const isActive = activeKho === kho;
          return (
            <Pressable
              key={kho}
              onPress={() => handleKhoSelect(kho)}
              style={({ pressed }) => [
                styles.khoBtn,
                isActive && styles.khoBtnActive,
                pressed && { opacity: 0.8 },
                kho === "Ca Ngoài" && styles.khoBtnWide,
              ]}
            >
              <Text style={[styles.khoBtnText, isActive && styles.khoBtnTextActive]} numberOfLines={1}>
                {kho}
              </Text>
              {count > 0 && (
                <View style={[styles.khoCount, isActive && styles.khoCountActive]}>
                  <Text style={[styles.khoCountText, isActive && styles.khoCountTextActive]}>
                    {count}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Status filter boxes */}
      {isConfigured && !isLoading && !isError && allCases && (
        <View style={styles.statusRow}>
          {STATUS_BUTTONS.map((btn) => {
            const count = countByStatus(khoCases, btn.key);
            const isActive = statusFilter === btn.key;
            return (
              <Pressable
                key={btn.key}
                onPress={() => setStatusFilter(isActive ? "all" : btn.key)}
                style={[styles.statusBox, isActive && { borderColor: btn.color, backgroundColor: btn.color + "12" }]}
              >
                <Text style={styles.statusBoxIcon}>{btn.icon}</Text>
                <Text style={[styles.statusBoxLabel, isActive && { color: btn.color }]} numberOfLines={1}>
                  {btn.label}
                </Text>
                <Text style={[styles.statusBoxCount, { color: btn.color }]}>{count}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* List */}
      {!isConfigured ? (
        <View style={styles.center}>
          <Ionicons name="settings-outline" size={48} color={C.textSecondary} />
          <Text style={styles.emptyTitle}>Chưa cấu hình</Text>
          <Text style={styles.emptySub}>Vào Secrets thêm{"\n"}EXPO_PUBLIC_SUPABASE_URL{"\n"}EXPO_PUBLIC_SUPABASE_ANON_KEY</Text>
        </View>
      ) : isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.emptySub}>Đang tải dữ liệu...</Text>
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={48} color={C.textSecondary} />
          <Text style={styles.emptyTitle}>Không thể kết nối</Text>
          <Text style={styles.emptySub}>Kiểm tra URL và key Supabase</Text>
          <Pressable onPress={() => refetch()} style={styles.retryBtn}>
            <Text style={styles.retryText}>Thử lại</Text>
          </Pressable>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="clipboard-outline" size={48} color={C.textSecondary} />
          <Text style={styles.emptyTitle}>Không có ca nào</Text>
          <Text style={styles.emptySub}>
            {statusFilter !== "all" ? "Không có ca nào với trạng thái này" : `Kho ${activeKho} chưa có ca`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, Platform.OS === "web" ? { paddingBottom: 34 } : {}]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={!!isFetching && !isLoading}
              onRefresh={refetch}
              tintColor={C.primary}
            />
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
    paddingBottom: 12,
    paddingTop: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: C.text,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    marginTop: 1,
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

  // Kho selector
  khoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 12,
  },
  gearBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: C.border,
  },
  gearBtnActive: {
    borderColor: C.primary,
    backgroundColor: C.primary + "15",
  },
  khoBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.border,
    gap: 6,
  },
  khoBtnActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  khoBtnWide: {
    flex: 1.3,
  },
  khoBtnText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: C.textSecondary,
  },
  khoBtnTextActive: {
    color: "#fff",
  },
  khoCount: {
    backgroundColor: C.border,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 20,
    alignItems: "center",
  },
  khoCountActive: {
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  khoCountText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    color: C.textSecondary,
  },
  khoCountTextActive: {
    color: "#fff",
  },

  // Status boxes
  statusRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  statusBox: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 10,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: C.border,
    gap: 2,
  },
  statusBoxIcon: {
    fontSize: 18,
  },
  statusBoxLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: C.textSecondary,
    textAlign: "center",
  },
  statusBoxCount: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },

  // List
  list: {
    paddingTop: 4,
    paddingBottom: 120,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
    textAlign: "center",
  },
  emptySub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 20,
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
