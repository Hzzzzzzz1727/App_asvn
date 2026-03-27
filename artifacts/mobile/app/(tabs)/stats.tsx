import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { fetchAllCases, getStatusColor, isConfigured } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

function StatCard({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={[styles.statIcon, { backgroundColor: color + "20" }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

function ProgressBar({ value, total, color }: { value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <View style={styles.progressBg}>
      <View style={[styles.progressFill, { width: `${pct}%` as any, backgroundColor: color }]} />
    </View>
  );
}

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: cases, isLoading } = useQuery({
    queryKey: ["cases"],
    queryFn: fetchAllCases,
    enabled: isConfigured,
  });

  const toS = (v: unknown) => (v == null ? "" : String(v)).toLowerCase();
  const total = cases?.length ?? 0;
  const done = cases?.filter((c) => toS(c.status).includes("hoàn thành") || toS(c.status).includes("done") || !!c.doneDate).length ?? 0;
  const processing = cases?.filter((c) => toS(c.status).includes("đang xử lý") || toS(c.status).includes("processing")).length ?? 0;
  const waiting = cases?.filter((c) => toS(c.status).includes("chờ") || toS(c.status).includes("wait")).length ?? 0;
  const cancelled = cases?.filter((c) => toS(c.status).includes("hủy") || toS(c.status).includes("cancel")).length ?? 0;

  // Branch breakdown
  const branchMap: Record<string, number> = {};
  cases?.forEach((c) => {
    if (c.branch) branchMap[c.branch] = (branchMap[c.branch] ?? 0) + 1;
  });
  const branches = Object.entries(branchMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Today
  const today = new Date().toDateString();
  const todayCount = cases?.filter((c) => c.createdAt && new Date(c.createdAt).toDateString() === today).length ?? 0;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Thống Kê</Text>
      </View>

      {!isConfigured ? (
        <View style={styles.center}>
          <Ionicons name="settings-outline" size={48} color={C.textSecondary} />
          <Text style={[styles.sectionTitle, { textAlign: "center" }]}>Chưa cấu hình Supabase</Text>
        </View>
      ) : isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scroll, Platform.OS === "web" ? { paddingBottom: 34 } : {}]}
        >
          {/* Summary */}
          <Text style={styles.sectionTitle}>Tổng Quan</Text>
          <View style={styles.statsGrid}>
            <StatCard label="Tổng ca" value={total} color={C.primary} icon="clipboard" />
            <StatCard label="Hôm nay" value={todayCount} color="#8B5CF6" icon="today" />
            <StatCard label="Hoàn thành" value={done} color={C.success} icon="checkmark-circle" />
            <StatCard label="Đang xử lý" value={processing} color={C.warning} icon="time" />
            <StatCard label="Chờ linh kiện" value={waiting} color="#3B82F6" icon="hourglass" />
            <StatCard label="Đã hủy" value={cancelled} color={C.danger} icon="close-circle" />
          </View>

          {/* Status breakdown */}
          <Text style={styles.sectionTitle}>Theo Trạng Thái</Text>
          <View style={styles.barCard}>
            {[
              { label: "Hoàn thành", count: done, color: C.success },
              { label: "Đang xử lý", count: processing, color: C.warning },
              { label: "Chờ LK", count: waiting, color: "#3B82F6" },
              { label: "Đã hủy", count: cancelled, color: C.danger },
            ].map((item) => (
              <View key={item.label} style={styles.barRow}>
                <Text style={styles.barLabel}>{item.label}</Text>
                <View style={styles.barRight}>
                  <ProgressBar value={item.count} total={total} color={item.color} />
                  <Text style={styles.barCount}>{item.count}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Branch breakdown */}
          {branches.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Theo Chi Nhánh</Text>
              <View style={styles.barCard}>
                {branches.map(([branch, count]) => (
                  <View key={branch} style={styles.barRow}>
                    <Text style={styles.barLabel} numberOfLines={1}>{branch}</Text>
                    <View style={styles.barRight}>
                      <ProgressBar value={count} total={total} color={C.primary} />
                      <Text style={styles.barCount}>{count}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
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
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 16, paddingBottom: 120, gap: 0 },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
    marginTop: 20,
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: C.text,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
  },
  barCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  barLabel: {
    width: 90,
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: C.textSecondary,
  },
  barRight: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  progressBg: {
    flex: 1,
    height: 8,
    backgroundColor: C.border,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: 8,
    borderRadius: 4,
  },
  barCount: {
    width: 28,
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
    textAlign: "right",
  },
});
