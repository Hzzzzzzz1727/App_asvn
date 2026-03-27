import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Platform,
  Pressable,
  Alert,
  ScrollView,
  TextInput,
} from "react-native";
import { router } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Feather } from "@expo/vector-icons";
import { createCase } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

type FormField = {
  key: string;
  label: string;
  placeholder: string;
  icon: string;
  required?: boolean;
  multiline?: boolean;
  keyboardType?: "default" | "phone-pad" | "email-address";
};

const FIELDS: FormField[] = [
  { key: "ticketId", label: "Mã ca", placeholder: "VD: BH-2024-001", icon: "hash", required: true },
  { key: "name", label: "Tên khách hàng", placeholder: "Nguyễn Văn A", icon: "user", required: true },
  { key: "phone", label: "Số điện thoại", placeholder: "0901234567", icon: "phone", required: true, keyboardType: "phone-pad" },
  { key: "serial", label: "Serial TV", placeholder: "S/N: ...", icon: "tag", required: true },
  { key: "model", label: "Model TV", placeholder: "Xiaomi TV A55 2025", icon: "monitor", required: true },
  { key: "branch", label: "Chi nhánh", placeholder: "Đà Nẵng", icon: "home", required: true },
  { key: "address", label: "Địa chỉ", placeholder: "123 Nguyễn Văn Linh, Đà Nẵng", icon: "map-pin" },
  { key: "issue", label: "Lỗi / Tình trạng", placeholder: "Mô tả tình trạng hư hỏng...", icon: "alert-circle", required: true, multiline: true },
];

type FormData = Record<string, string>;

function FormInput({
  field,
  value,
  onChange,
  hasError,
}: {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
  hasError: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.fieldWrapper}>
      <Text style={styles.fieldLabel}>
        {field.label}
        {field.required && <Text style={styles.required}> *</Text>}
      </Text>
      <View
        style={[
          styles.inputWrapper,
          focused && styles.inputFocused,
          hasError && styles.inputError,
        ]}
      >
        <Feather name={field.icon as any} size={16} color={focused ? C.primary : C.textSecondary} />
        <TextInput
          style={[styles.input, field.multiline && styles.inputMulti]}
          placeholder={field.placeholder}
          placeholderTextColor={C.textSecondary}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          multiline={field.multiline}
          numberOfLines={field.multiline ? 3 : 1}
          keyboardType={field.keyboardType ?? "default"}
          autoCapitalize={field.keyboardType === "phone-pad" ? "none" : "words"}
          autoCorrect={false}
        />
      </View>
      {hasError && (
        <Text style={styles.errorText}>Vui lòng điền {field.label.toLowerCase()}</Text>
      )}
    </View>
  );
}

export default function NewCaseScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [form, setForm] = useState<FormData>({});
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  const { mutate: submit, isPending } = useMutation({
    mutationFn: () =>
      createCase({
        ticketId: form.ticketId ?? "",
        name: form.name ?? "",
        phone: form.phone ?? "",
        serial: form.serial ?? "",
        model: form.model ?? "",
        branch: form.branch ?? "",
        address: form.address,
        issue: form.issue ?? "",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cases"] });
      Alert.alert("Thành công", "Đã tạo ca bảo hành mới!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    },
    onError: (e) => {
      Alert.alert("Lỗi", e.message ?? "Không thể tạo ca. Thử lại sau.");
    },
  });

  const handleSubmit = () => {
    const newErrors: Record<string, boolean> = {};
    FIELDS.filter((f) => f.required).forEach((f) => {
      if (!form[f.key]?.trim()) newErrors[f.key] = true;
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    submit();
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Feather name="x" size={20} color={C.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Tạo Ca Mới</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAwareScrollView
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, Platform.OS === "web" ? { paddingBottom: 34 } : {}]}
      >
        {FIELDS.map((field) => (
          <FormInput
            key={field.key}
            field={field}
            value={form[field.key] ?? ""}
            onChange={(v) => {
              setForm((prev) => ({ ...prev, [field.key]: v }));
              if (errors[field.key]) setErrors((prev) => ({ ...prev, [field.key]: false }));
            }}
            hasError={!!errors[field.key]}
          />
        ))}

        <Pressable
          onPress={handleSubmit}
          disabled={isPending}
          style={({ pressed }) => [styles.submitBtn, (pressed || isPending) && { opacity: 0.8 }]}
        >
          {isPending ? (
            <Text style={styles.submitText}>Đang tạo...</Text>
          ) : (
            <>
              <Feather name="check" size={18} color="#fff" />
              <Text style={styles.submitText}>Tạo Ca Bảo Hành</Text>
            </>
          )}
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    backgroundColor: C.card,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.background,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
  },
  scroll: { padding: 20, paddingBottom: 60, gap: 4 },

  fieldWrapper: { marginBottom: 16 },
  fieldLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: C.text,
    marginBottom: 8,
  },
  required: { color: C.danger },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: C.border,
    gap: 10,
  },
  inputFocused: {
    borderColor: C.primary,
    backgroundColor: C.primary + "08",
  },
  inputError: {
    borderColor: C.danger,
    backgroundColor: C.danger + "08",
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: C.text,
  },
  inputMulti: {
    minHeight: 70,
    textAlignVertical: "top",
  },
  errorText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: C.danger,
    marginTop: 4,
  },

  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.primary,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 8,
    gap: 8,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
