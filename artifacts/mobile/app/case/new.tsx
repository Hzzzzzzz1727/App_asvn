import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Platform,
  Pressable,
  Alert,
  TextInput,
  ScrollView,
  Clipboard,
} from "react-native";
import { router } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Feather } from "@expo/vector-icons";
import { createCase } from "@/lib/api";
import { parseCase, type ParsedCase } from "@/lib/parseCase";
import Colors from "@/constants/colors";

const C = Colors.light;

type FormField = {
  key: keyof ParsedCase;
  label: string;
  placeholder: string;
  icon: string;
  required?: boolean;
  multiline?: boolean;
  keyboardType?: "default" | "phone-pad";
};

const FIELDS: FormField[] = [
  { key: "ticketId", label: "Mã ca", placeholder: "VD: BH-001", icon: "hash", required: true },
  { key: "name", label: "Tên khách hàng", placeholder: "Nguyễn Văn A", icon: "user", required: true },
  { key: "phone", label: "Số điện thoại", placeholder: "0901234567", icon: "phone", required: true, keyboardType: "phone-pad" },
  { key: "serial", label: "Serial TV", placeholder: "S/N: ...", icon: "tag", required: true },
  { key: "model", label: "Model TV", placeholder: "Xiaomi TV A55 2025", icon: "monitor", required: true },
  { key: "branch", label: "Chi nhánh", placeholder: "Đà Nẵng", icon: "home", required: true },
  { key: "address", label: "Địa chỉ", placeholder: "123 Nguyễn Văn Linh...", icon: "map-pin" },
  { key: "issue", label: "Lỗi / Tình trạng", placeholder: "Mô tả hư hỏng...", icon: "alert-circle", required: true, multiline: true },
];

type Mode = "paste" | "manual";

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
      <View style={[styles.inputWrapper, focused && styles.inputFocused, hasError && styles.inputError]}>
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
          autoCapitalize={field.keyboardType === "phone-pad" ? "none" : "sentences"}
          autoCorrect={false}
        />
      </View>
      {hasError && <Text style={styles.errorText}>Vui lòng điền {field.label.toLowerCase()}</Text>}
    </View>
  );
}

export default function NewCaseScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [mode, setMode] = useState<Mode>("paste");
  const [pasteText, setPasteText] = useState("");
  const [form, setForm] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [parsed, setParsed] = useState<ParsedCase | null>(null);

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

  const handlePaste = async () => {
    let text = pasteText;
    if (!text.trim()) {
      try {
        text = (await Clipboard.getString()) ?? "";
        if (text.trim()) setPasteText(text);
      } catch {}
    }
    if (!text.trim()) {
      Alert.alert("Chưa có nội dung", "Hãy dán (paste) nội dung thông tin khách vào ô bên trên, hoặc nhấn nút để lấy từ clipboard.");
      return;
    }
    const p = parseCase(text);
    setParsed(p);
    const newForm: Record<string, string> = {};
    for (const f of FIELDS) {
      const val = p[f.key];
      if (val) newForm[f.key] = val;
    }
    setForm(newForm);
    setMode("manual");
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await Clipboard.getString();
      if (text?.trim()) {
        setPasteText(text);
        const p = parseCase(text);
        setParsed(p);
        const newForm: Record<string, string> = {};
        for (const f of FIELDS) {
          const val = p[f.key];
          if (val) newForm[f.key] = val;
        }
        setForm(newForm);
        setMode("manual");
      } else {
        Alert.alert("Clipboard trống", "Chưa có gì trong clipboard. Hãy copy thông tin khách trước rồi thử lại.");
      }
    } catch {
      Alert.alert("Lỗi", "Không đọc được clipboard.");
    }
  };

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

  const filledCount = FIELDS.filter((f) => !!form[f.key]?.trim()).length;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Feather name="x" size={20} color={C.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Tạo Ca Mới</Text>
        {mode === "manual" ? (
          <Pressable onPress={() => { setMode("paste"); setPasteText(""); setForm({}); setParsed(null); setErrors({}); }} style={styles.headerActionBtn}>
            <Feather name="clipboard" size={16} color={C.primary} />
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <KeyboardAwareScrollView
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, Platform.OS === "web" ? { paddingBottom: 34 } : {}]}
      >
        {mode === "paste" ? (
          <>
            {/* Paste mode */}
            <View style={styles.pasteHintBox}>
              <Feather name="clipboard" size={22} color={C.primary} />
              <Text style={styles.pasteHintTitle}>Dán thông tin khách</Text>
              <Text style={styles.pasteHintSub}>
                Copy đoạn text có thông tin khách hàng từ Zalo, Excel, form... rồi dán vào bên dưới. App sẽ tự điền vào các ô.
              </Text>
            </View>

            {/* Text area */}
            <View style={styles.pasteAreaWrapper}>
              <TextInput
                style={styles.pasteArea}
                placeholder={"Dán thông tin vào đây...\n\nVí dụ:\nTên: Nguyễn Văn A\nSĐT: 0901234567\nSerial: ABC123\nModel: Xiaomi TV A55\nLỗi: Màn hình bị đen"}
                placeholderTextColor={C.textSecondary}
                value={pasteText}
                onChangeText={setPasteText}
                multiline
                autoCorrect={false}
                autoCapitalize="none"
                textAlignVertical="top"
              />
              {pasteText.length > 0 && (
                <Pressable style={styles.clearBtn} onPress={() => setPasteText("")}>
                  <Feather name="x-circle" size={18} color={C.textSecondary} />
                </Pressable>
              )}
            </View>

            {/* Action buttons */}
            <Pressable
              style={({ pressed }) => [styles.parseBtn, pressed && { opacity: 0.8 }]}
              onPress={handlePaste}
            >
              <Feather name="zap" size={18} color="#fff" />
              <Text style={styles.parseBtnText}>Tự động điền thông tin</Text>
            </Pressable>

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>hoặc</Text>
              <View style={styles.orLine} />
            </View>

            <Pressable
              style={({ pressed }) => [styles.clipboardBtn, pressed && { opacity: 0.8 }]}
              onPress={handlePasteFromClipboard}
            >
              <Feather name="copy" size={16} color={C.primary} />
              <Text style={styles.clipboardBtnText}>Lấy từ Clipboard</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.manualBtn, pressed && { opacity: 0.8 }]}
              onPress={() => setMode("manual")}
            >
              <Feather name="edit-3" size={16} color={C.textSecondary} />
              <Text style={styles.manualBtnText}>Nhập thủ công</Text>
            </Pressable>
          </>
        ) : (
          <>
            {/* Manual/edit mode */}
            {parsed && (
              <View style={styles.parsedBanner}>
                <Feather name="check-circle" size={16} color="#22C55E" />
                <Text style={styles.parsedBannerText}>
                  Đã điền {filledCount}/{FIELDS.length} trường. Kiểm tra và sửa nếu cần.
                </Text>
              </View>
            )}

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
          </>
        )}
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
  headerActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: C.text,
  },
  scroll: { padding: 20, paddingBottom: 60 },

  pasteHintBox: {
    alignItems: "center",
    backgroundColor: C.primary + "10",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: C.primary + "25",
  },
  pasteHintTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: C.text,
  },
  pasteHintSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  pasteAreaWrapper: {
    position: "relative",
    marginBottom: 14,
  },
  pasteArea: {
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.border,
    padding: 14,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: C.text,
    minHeight: 160,
    lineHeight: 22,
  },
  clearBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    padding: 4,
  },
  parseBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 15,
    gap: 8,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 16,
  },
  parseBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: C.border,
  },
  orText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: C.textSecondary,
  },
  clipboardBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.card,
    borderRadius: 14,
    paddingVertical: 13,
    gap: 8,
    borderWidth: 1.5,
    borderColor: C.primary,
    marginBottom: 10,
  },
  clipboardBtnText: {
    color: C.primary,
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  manualBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 6,
  },
  manualBtnText: {
    color: C.textSecondary,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },

  parsedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0FDF4",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  parsedBannerText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "#166534",
    flex: 1,
  },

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
