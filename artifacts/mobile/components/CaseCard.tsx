import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { type Customer, getStatusColor } from "@/lib/api";

const C = Colors.light;

type Props = {
  item: Customer;
  onPress: () => void;
};

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}/${d.getFullYear()}`;
  } catch {
    return dateStr;
  }
}

export default function CaseCard({ item, onPress }: Props) {
  const statusStr = item.status == null ? "" : String(item.status);
  const statusColor = getStatusColor(statusStr);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.topRow}>
        <View style={styles.ticketBadge}>
          <Text style={styles.ticketText}>#{item.ticketId}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + "20" }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>{statusStr || "—"}</Text>
        </View>
      </View>

      <View style={styles.mainInfo}>
        <Text style={styles.customerName} numberOfLines={1}>{item.name}</Text>
        <View style={styles.infoRow}>
          <Feather name="smartphone" size={13} color={C.textSecondary} />
          <Text style={styles.infoText} numberOfLines={1}>{item.model}</Text>
        </View>
        <View style={styles.infoRow}>
          <Feather name="hash" size={13} color={C.textSecondary} />
          <Text style={styles.infoText}>{item.serial}</Text>
        </View>
        <View style={styles.infoRow}>
          <Feather name="phone" size={13} color={C.textSecondary} />
          <Text style={styles.infoText}>{item.phone}</Text>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.infoRow}>
          <Feather name="map-pin" size={12} color={C.textSecondary} />
          <Text style={styles.branchText}>{item.branch}</Text>
        </View>
        <View style={styles.infoRow}>
          <Feather name="calendar" size={12} color={C.textSecondary} />
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
        </View>
      </View>

      <View style={styles.chevron}>
        <Feather name="chevron-right" size={18} color={C.border} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  ticketBadge: {
    backgroundColor: C.primary + "15",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ticketText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: C.primary,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 5,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  mainInfo: {
    gap: 5,
    marginBottom: 12,
  },
  customerName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  infoText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    flex: 1,
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  branchText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: C.textSecondary,
  },
  dateText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
  },
  chevron: {
    position: "absolute",
    right: 14,
    top: "50%",
  },
});
