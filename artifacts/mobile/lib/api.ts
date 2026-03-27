import { getSupabase, isConfigured, type Customer } from "./supabase";

export { type Customer, isConfigured };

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
}): Promise<Customer> {
  const supabase = getSupabase();
  const newCase = {
    ...payload,
    status: "Đang xử lý",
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
  status: string,
  extras?: { doneDate?: string; replacedPart?: string; price?: number }
): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from("customers")
    .update({ status, ...extras })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export function getStatusColor(status: unknown): string {
  const s = (status == null ? "" : String(status)).toLowerCase();
  if (s.includes("hoàn thành") || s.includes("done") || s.includes("xong")) return "#22C55E";
  if (s.includes("đang xử lý") || s.includes("processing")) return "#F59E0B";
  if (s.includes("chờ") || s.includes("wait")) return "#3B82F6";
  if (s.includes("hủy") || s.includes("cancel")) return "#EF4444";
  return "#64748B";
}
