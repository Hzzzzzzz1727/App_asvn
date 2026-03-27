import { createClient, SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isConfigured = !!(SUPABASE_URL && SUPABASE_ANON_KEY);

let _supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!isConfigured) {
    throw new Error("Chưa cấu hình Supabase. Vui lòng thêm EXPO_PUBLIC_SUPABASE_URL và EXPO_PUBLIC_SUPABASE_ANON_KEY.");
  }
  if (!_supabase) {
    _supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return _supabase;
}

export type Customer = {
  id: string;
  ticketId: string;
  name: string;
  phone: string;
  serial: string;
  model: string;
  branch: string;
  address?: string;
  issue: string;
  status: string;
  warehouse?: string;
  lkItems?: string;
  replacedPart?: string;
  price?: number;
  doneDate?: string | null;
  createdAt: string;
  media?: string[];
};
