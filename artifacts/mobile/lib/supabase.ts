import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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
