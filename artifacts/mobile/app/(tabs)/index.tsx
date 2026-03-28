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
  filterAsvnBySubKho,
  filterByOuterKho,
  filterByStatus,
  getStatusLabel,
  isAsvn, isCsvn, isNgoai,
  type Customer,
  type AsvnSubKho,
  type OuterKho,
  ASVN_SUB_KHOS,
  OUTER_KHOS,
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

function countStatus(cases: Customer[], key: StatusFilter): number {
  if (key === "all") return cases.length;
  return cases.filter((c) => {
    const label = getStatusLabel(c.status);
    if (key === "0") return label === "Đang làm";
    if (key === "1") return label === "Chờ LK";
    if (key === "2") return label === "Xong";
    return false;
  }).length;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  // Website logic:
  //  outerMode=false → inner view: TDP | NV (ASVN sub-kho)
  //  outerMode=true  → outer view: ASVN | CSVN | Ca Ngoài
  const [outerMode, setOuterMode] = useState(false);
  const [asvnSubKho, setAsvnSubKho] = useState<AsvnSubKho>("TDP");
  const [outerKho, setOuterKho] = useState<OuterKho>("ASVN");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const { data: allCases, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["cases"],
    queryFn: fetchAllCases,
    enabled: isConfigured,
  });

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  // Get cases for the current kho selection
  const khoCases = useMemo(() => {
    if (!allCases) return [];
    if (!outerMode) {
      // Inner mode: ASVN cases filtered by sub-kho (TDP or NV)
      return filterAsvnBySubKho(allCases, asvnSubKho);
    } else {
      // Outer mode: CSVN or Ca Ngoài (ASVN outer just shows all ASVN)
      return filterByOuterKho(allCases, outerKho);
    }
  }, [allCases, outerMode, asvnSubKho, outerKho]);

  const filtered = useMemo(
    () => filterByStatus(khoCases, statusFilter),
    [khoCases, statusFilter]
  );

  // Count per sub-kho for badges (inner mode)
  const asvnCases = useMemo(() => allCases?.filter(isAsvn) ?? [], [allCases]);
  const csvnCases = useMemo(() => allCases?.filter(isCsvn) ?? [], [allCases]);
  const ngoaiCases = useMemo(() => allCases?.filter(isNgoai) ?? [], [allCases]);

  const handleGear = () => {
    if (outerMode) {
      // Already in outer mode → go back to inner (ASVN sub-kho)
      setOuterMode(false);
      setStatusFilter("all");
    } else {
      // Go to outer mode
      setOuterMode(true);
      setOuterKho("ASVN");
      setStatusFilter("all");
    }
  };

  const handleSubKho = (kho: AsvnSubKho) => {
    setAsvnSubKho(kho);
    setStatusFilter("all");
  };

  const handleOuterKho = (kho: OuterKho) => {
    if (kho === "ASVN") {
      // Go back to inner TDP|NV view
      setOuterMode(false);
      setStatusFilter("all");
    } else {
      setOuterKho(kho);
      setStatusFilter("all");
    }
  };

  const getOuterCount = (kho: OuterKho) => {
    if (kho === "ASVN") return asvnCases.length;
    if (kho === "CSVN") return csvnCases.length;
    if (kho === "Ca Ngoài") return ngoaiCases.length;
    return 0;
  };

  const renderItem = useCallback(
    ({ item }: { item: Customer }) => (
      <CaseCard
        item={item}
        onPress={() => router.push({ pathname: "/case/[id]", params: { id: item.id } })}
      />
    ),
    []
  );

  const showData = isConfigured && !isLoading && !isError && !!allCases;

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

      <ConfigBanner />

      {/* Kho selector row */}
      <View style={styles.khoRow}>
        {/* Gear icon */}
        <Pressable
          onPress={handleGear}
          style={[styles.gearBtn, outerMode && styles.gearBtnActive]}
        >
          <Feather name="settings" size={18} color={outerMode ? C.primary : C.textSecondary} />
        </Pressable>

        {!outerMode ? (
          // Inner mode: TDP | NV (ASVN sub-kho)
          ASVN_SUB_KHOS.map((kho) => {
            const count = filterAsvnBySubKho(asvnCases, kho).length;
            const isActive = asvnSubKho === kho;
            return (
              <Pressable
                key={kho}
                onPress={() => handleSubKho(kho)}
                style={[styles.khoBtn, isActive && styles.khoBtnActive]}
              >
                <Text style={[styles.khoBtnText, isActive && styles.khoBtnTextActive]}>{kho}</Text>
                {count > 0 && (
                  <View style={[styles.khoCount, isActive && styles.khoCountActive]}>
                    <Text style={[styles.khoCountText, isActive && styles.khoCountTextActive]}>
                      {count}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })
        ) : (
          // Outer mode: ASVN | CSVN | Ca Ngoài
          OUTER_KHOS.map((kho) => {
            const count = getOuterCount(kho);
            const isActive = outerKho === kho && kho !== "ASVN";
            return (
              <Pressable
                key={kho}
                onPress={() => handleOuterKho(kho)}
                style={[
                  styles.khoBtn,
                  isActive && styles.khoBtnActive,
                  kho === "Ca Ngoài" && styles.khoBtnWide,
                ]}
              >
                <Text
                  style={[styles.khoBtnText, isActive && styles.khoBtnTextActive]}
                  numberOfLines={1}
                >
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
          })
        )}
      </View>

      {/* Status count boxes */}
      {showData && (
        <View style={styles.statusRow}>
          {STATUS_BUTTONS.map((btn) => {
            const count = countStatus(khoCases, btn.key);
            const isActive = statusFilter === btn.key;
            return (
              <Pressable
                key={btn.key}
                onPress={() => setStatusFilter(isActive ? "all" : btn.key)}
                style={[
                  styles.statusBox,
                  isActive && { borderColor: btn.color, backgroundColor: btn.color + "12" },
                ]}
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

      {/* List content */}
      {!isConfigured ? (
        <View style={styles.center}>
          <Ionicons name="settings-outline" size={48} color={C.textSecondary} />
          <Text style={styles.emptyTitle}>Chưa cấu hình</Text>
          <Text style={styles.emptySub}>
            Vào Secrets thêm{"\n"}EXPO_PUBLIC_SUPABASE_URL{"\n"}EXPO_PUBLIC_SUPABASE_ANON_KEY
          </Text>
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
            {statusFilter !== "all"
              ? "Không có ca nào với trạng thái này"
              : outerMode
              ? `Kho ${outerKho} chưa có ca`
              : `ASVN – ${asvnSubKho} chưa có ca`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.list,
            Platform.OS === "web" ? { paddingBottom: 34 } : {},
          ]}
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
  container: { flex: 1, backgroundColor: C.background },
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
    minWidth: 0,
  },
  khoBtnActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  khoBtnWide: { flex: 1.4 },
  khoBtnText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: C.textSecondary,
  },
  khoBtnTextActive: { color: "#fff" },
  khoCount: {
    backgroundColor: C.border,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 20,
    alignItems: "center",
  },
  khoCountActive: { backgroundColor: "rgba(255,255,255,0.25)" },
  khoCountText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    color: C.textSecondary,
  },
  khoCountTextActive: { color: "#fff" },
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
  statusBoxIcon: { fontSize: 18 },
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
  list: { paddingTop: 4, paddingBottom: 120 },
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
