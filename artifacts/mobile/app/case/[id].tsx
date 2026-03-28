import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { fetchCaseById, updateCaseStatus, getStatusColor, getStatusLabel } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

function InfoRow({ label, value, icon }: { label: string; value?: string | null; icon: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Feather name={icon as any} size={15} color={C.primary} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value || "—"}</Text>
      </View>
    </View>
  );
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}/${d.getFullYear()} ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
  } catch {
    return dateStr;
  }
}

const STATUS_OPTIONS: { label: string; value: number; destructive?: boolean }[] = [
  { label: "Đang làm", value: 0 },
  { label: "Chờ LK",  value: 1 },
  { label: "Xong",    value: 2 },
];

export default function CaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: caseData, isLoading, isError } = useQuery({
    queryKey: ["case", id],
    queryFn: () => fetchCaseById(id!),
    enabled: !!id,
  });

  const { mutate: changeStatus, isPending } = useMutation({
    mutationFn: ({ status }: { status: number }) =>
      updateCaseStatus(id!, status, status === 2 ? { doneDate: new Date().toISOString() } : undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["case", id] });
      queryClient.invalidateQueries({ queryKey: ["cases"] });
    },
  });

  const handleStatusChange = () => {
    Alert.alert(
      "Cập nhật trạng thái",
      "Chọn trạng thái mới",
      STATUS_OPTIONS.map((s) => ({
        text: s.label,
        onPress: () => changeStatus({ status: s.value }),
        style: (s.destructive ? "destructive" : "default") as "destructive" | "default",
      })).concat([{ text: "Đóng", onPress: () => {}, style: "cancel" }])
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: topPad }]}>
        <View style={styles.navBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={20} color={C.text} />
          </Pressable>
        </View>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      </View>
    );
  }

  if (isError || !caseData) {
    return (
      <View style={[styles.container, { paddingTop: topPad }]}>
        <View style={styles.navBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={20} color={C.text} />
          </Pressable>
        </View>
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={48} color={C.textSecondary} />
          <Text style={styles.errorTitle}>Không tìm thấy</Text>
        </View>
      </View>
    );
  }

  const statusColor = getStatusColor(caseData.status);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Nav */}
      <View style={styles.navBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={20} color={C.text} />
        </Pressable>
        <Text style={styles.navTitle}>Chi tiết ca</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, Platform.OS === "web" ? { paddingBottom: 34 } : {}]}
      >
        {/* Hero card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.ticketBadge}>
              <Text style={styles.ticketText}>#{caseData.ticketId}</Text>
            </View>
            <Pressable
              onPress={handleStatusChange}
              style={[styles.statusBadge, { backgroundColor: statusColor + "20" }]}
            >
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.statusText, { color: statusColor }]}>{getStatusLabel(caseData.status)}</Text>
              <Feather name="chevron-down" size={13} color={statusColor} />
            </Pressable>
          </View>

          <Text style={styles.heroName}>{caseData.name}</Text>
          <Text style={styles.heroModel}>{caseData.model}</Text>

          <View style={styles.heroDates}>
            <View style={styles.dateItem}>
              <Text style={styles.dateLabel}>Ngày tạo</Text>
              <Text style={styles.dateVal}>{formatDate(caseData.createdAt)}</Text>
            </View>
            {caseData.doneDate && (
              <View style={styles.dateItem}>
                <Text style={styles.dateLabel}>Hoàn thành</Text>
                <Text style={styles.dateVal}>{formatDate(caseData.doneDate)}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Khách Hàng</Text>
          <View style={styles.card}>
            <InfoRow label="Tên" value={caseData.name} icon="user" />
            <InfoRow label="Số điện thoại" value={caseData.phone} icon="phone" />
            <InfoRow label="Địa chỉ" value={caseData.address} icon="map-pin" />
            <InfoRow label="Chi nhánh" value={caseData.branch} icon="home" />
          </View>
        </View>

        {/* Device Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thiết Bị</Text>
          <View style={styles.card}>
            <InfoRow label="Model" value={caseData.model} icon="monitor" />
            <InfoRow label="Serial" value={caseData.serial} icon="hash" />
            <InfoRow label="Kho" value={caseData.warehouse} icon="package" />
          </View>
        </View>

        {/* Issue & Repair */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sự Cố & Sửa Chữa</Text>
          <View style={styles.card}>
            <InfoRow label="Lỗi / Tình trạng" value={caseData.issue} icon="alert-circle" />
            <InfoRow label="Linh kiện thay" value={caseData.replacedPart} icon="tool" />
            <InfoRow label="Chi phí" value={caseData.price != null ? `${Number(caseData.price).toLocaleString("vi-VN")} đ` : null} icon="dollar-sign" />
            <InfoRow label="Ghi chú LK" value={caseData.lkItems} icon="clipboard" />
          </View>
        </View>

        {/* Action */}
        {isPending && (
          <View style={styles.pendingBar}>
            <ActivityIndicator size="small" color={C.primary} />
            <Text style={styles.pendingText}>Đang cập nhật...</Text>
          </View>
        )}

        <Pressable
          onPress={handleStatusChange}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.85 }]}
        >
          <Feather name="edit-2" size={18} color="#fff" />
          <Text style={styles.actionText}>Cập Nhật Trạng Thái</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  navTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  errorTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: C.text },
  scroll: { paddingBottom: 120 },

  heroCard: {
    backgroundColor: C.primary,
    margin: 16,
    borderRadius: 20,
    padding: 20,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  ticketBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  ticketText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  heroName: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    marginBottom: 4,
  },
  heroModel: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
    marginBottom: 16,
  },
  heroDates: {
    flexDirection: "row",
    gap: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
  },
  dateItem: { gap: 3 },
  dateLabel: { fontSize: 11, color: "rgba(255,255,255,0.7)", fontFamily: "Inter_400Regular" },
  dateVal: { fontSize: 13, color: "#fff", fontFamily: "Inter_600SemiBold" },

  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: C.textSecondary,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: C.border,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: C.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: C.textSecondary, marginBottom: 2 },
  infoValue: { fontSize: 14, fontFamily: "Inter_500Medium", color: C.text },

  pendingBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
  },
  pendingText: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.textSecondary },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.primary,
    marginHorizontal: 16,
    marginBottom: 20,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  actionText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
