import { getSupabase, isConfigured, type Customer } from "./supabase";

export { type Customer, isConfigured };

// Status values (numeric in DB: 0=Đang làm, 1=Chờ LK, 2=Xong)
export const STATUS_MAP: Record<string | number, string> = {
  0: "Đang làm",
  1: "Chờ LK",
  2: "Xong",
};

export function getStatusLabel(status: unknown): string {
  if (status == null) return "—";
  const s = String(status);
  if (STATUS_MAP[s]) return STATUS_MAP[s];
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

// ─── Kho classification ─────────────────────────────────────────────────────
//
// Website logic (from source):
//   - ASVN cases: ticketId.startsWith("ASVN"), sub-classified by warehouse ("TDP" | "NV")
//   - CSVN cases: ticketId.startsWith("CSVN")
//   - Ca Ngoài:   ticketId.startsWith("NGOAI")
//
// Default view: TDP | NV  ← ASVN sub-kho selector
// Gear view:    ASVN | CSVN | Ca Ngoài  ← outer selector
//

export type AsvnSubKho = "TDP" | "NV";
export type OuterKho = "ASVN" | "CSVN" | "Ca Ngoài";

export const ASVN_SUB_KHOS: AsvnSubKho[] = ["TDP", "NV"];
export const OUTER_KHOS: OuterKho[] = ["ASVN", "CSVN", "Ca Ngoài"];

/** Is this case an ASVN case? */
export function isAsvn(c: Customer): boolean {
  return String(c.ticketId ?? "").toUpperCase().startsWith("ASVN");
}

/** Is this case a CSVN case? */
export function isCsvn(c: Customer): boolean {
  return String(c.ticketId ?? "").toUpperCase().startsWith("CSVN");
}

/** Is this case a Ca Ngoài case? */
export function isNgoai(c: Customer): boolean {
  return String(c.ticketId ?? "").toUpperCase().startsWith("NGOAI");
}

/** Filter ASVN cases by sub-kho (TDP or NV) */
export function filterAsvnBySubKho(cases: Customer[], subKho: AsvnSubKho): Customer[] {
  return cases.filter(
    (c) => isAsvn(c) && String(c.warehouse ?? "").toUpperCase() === subKho
  );
}

/** Filter by outer kho */
export function filterByOuterKho(cases: Customer[], kho: OuterKho): Customer[] {
  if (kho === "ASVN") return cases.filter(isAsvn);
  if (kho === "CSVN") return cases.filter(isCsvn);
  if (kho === "Ca Ngoài") return cases.filter(isNgoai);
  return [];
}

export function filterByStatus(
  cases: Customer[],
  statusFilter: "all" | "0" | "1" | "2" | "huy"
): Customer[] {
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

// ─── API calls ───────────────────────────────────────────────────────────────

export async function fetchAllCases(): Promise<Customer[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("customers")
    .select(
      "id, ticketId, name, phone, serial, model, branch, address, issue, status, warehouse, lkItems, replacedPart, price, doneDate, createdAt"
    )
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
    .select(
      "id, ticketId, name, phone, serial, model, branch, address, issue, status, warehouse, lkItems, replacedPart, price, doneDate, createdAt"
    )
    .or(
      `name.ilike.%${query}%,phone.ilike.%${query}%,serial.ilike.%${query}%,model.ilike.%${query}%,ticketId.ilike.%${query}%`
    )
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
