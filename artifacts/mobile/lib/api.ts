import { getSupabase, isConfigured, type Customer } from "./supabase";

export { type Customer, isConfigured };

// Status values from the database (numeric)
export const STATUS_MAP: Record<string | number, string> = {
  0: "Đang làm",
  1: "Chờ LK",
  2: "Xong",
};

export function getStatusLabel(status: unknown): string {
  if (status == null) return "—";
  const s = String(status);
  if (STATUS_MAP[s]) return STATUS_MAP[s];
  // Fallback for string-based status
  const lower = s.toLowerCase();
  if (lower.includes("hoàn thành") || lower.includes("xong") || lower.includes("done")) return "Xong";
  if (lower.includes("chờ") || lower.includes("wait")) return "Chờ LK";
  if (lower.includes("đang") || lower.includes("processing")) return "Đang làm";
  if (lower.includes("hủy") || lower.includes("cancel")) return "Hủy";
  return s || "—";
}

export function getStatusColor(status: unknown): string {
  const label = getStatusLabel(status);
  if (label === "Xong") return "#22C55E";
  if (label === "Đang làm") return "#F59E0B";
  if (label === "Chờ LK") return "#3B82F6";
  if (label === "Hủy") return "#EF4444";
  return "#64748B";
}

// Kho (warehouse) classification
export type KhoType = "TDP" | "NV" | "ASVN" | "CSVN" | "Ca Ngoài";
export const KHO_MAIN: KhoType[] = ["TDP", "NV"];
export const KHO_EXTENDED: KhoType[] = ["ASVN", "CSVN", "Ca Ngoài"];

export function getKhoOfCase(c: Customer): KhoType {
  const ticketId = String(c.ticketId ?? "").toUpperCase();
  const warehouse = String(c.warehouse ?? "").toUpperCase();

  // Check ticketId prefix first (most reliable)
  if (ticketId.startsWith("ASVN")) return "ASVN";
  if (ticketId.startsWith("CSVN")) return "CSVN";
  if (ticketId.startsWith("NGOAI") || ticketId.startsWith("CA-NGOAI") || ticketId.startsWith("CANGOAI")) return "Ca Ngoài";

  // Fall back to warehouse field
  if (warehouse === "TDP") return "TDP";
  if (warehouse === "NV") return "NV";
  if (warehouse === "ASVN") return "ASVN";
  if (warehouse === "CSVN") return "CSVN";
  if (warehouse === "NGOAI" || warehouse === "CA NGOAI" || warehouse === "CA_NGOAI") return "Ca Ngoài";

  // Numeric-only ticket IDs are typically CSVN
  if (ticketId.match(/^\d{5,}$/)) return "CSVN";

  // Default to TDP if warehouse is TDP or unrecognized
  return "TDP";
}

export function filterByKho(cases: Customer[], kho: KhoType): Customer[] {
  return cases.filter((c) => getKhoOfCase(c) === kho);
}

export function filterByStatus(cases: Customer[], statusFilter: "all" | "0" | "1" | "2" | "huy"): Customer[] {
  if (statusFilter === "all") return cases;
  return cases.filter((c) => {
    const label = getStatusLabel(c.status);
    if (statusFilter === "0") return label === "Đang làm";
    if (statusFilter === "1") return label === "Chờ LK";
    if (statusFilter === "2") return label === "Xong";
    if (statusFilter === "huy") return label === "Hủy";
    return true;
  });
}

export async function fetchAllCases(): Promise<Customer[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("customers")
    .select("id, ticketId, name, phone, serial, model, branch, address, issue, status, warehouse, lkItems, replacedPart, price, doneDate, createdAt")
    .order("createdAt", { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchCaseById(id: string): Promise<Customer | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function searchCases(query: string): Promise<Customer[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("customers")
    .select("id, ticketId, name, phone, serial, model, branch, address, issue, status, warehouse, lkItems, replacedPart, price, doneDate, createdAt")
    .or(`name.ilike.%${query}%,phone.ilike.%${query}%,serial.ilike.%${query}%,model.ilike.%${query}%,ticketId.ilike.%${query}%`)
    .order("createdAt", { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createCase(payload: {
  ticketId: string;
  name: string;
  phone: string;
  serial: string;
  model: string;
  branch: string;
  address?: string;
  issue: string;
  warehouse?: string;
}): Promise<Customer> {
  const supabase = getSupabase();
  const newCase = {
    ...payload,
    status: 0,
    createdAt: new Date().toISOString(),
    doneDate: null,
    replacedPart: "",
    price: 0,
    media: [],
  };

  const { data, error } = await supabase
    .from("customers")
    .insert([newCase])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateCaseStatus(
  id: string,
  status: number | string,
  extras?: { doneDate?: string; replacedPart?: string; price?: number }
): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from("customers")
    .update({ status, ...extras })
    .eq("id", id);

  if (error) throw new Error(error.message);
}
