import { createClient } from "https://esm.sh/@supabase/supabase-js";

const supabaseUrl = "https://poheyztjgtrlqkngrztx.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBvaGV5enRqZ3RybHFrbmdyenR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxNjk5NzUsImV4cCI6MjA4ODc0NTk3NX0.vh5ykZmyDvnhlge-3PHALf2lIO_XOvCw9WeiNq-GSUk";

export const supabase = createClient(supabaseUrl, supabaseKey);

export function normalizeImageUrl(url) {
  const u = String(url ?? "").trim();
  if (!u) return "./assets/placeholder.jpg";
  return u;
}

export function formatPrice(value) {
  if (value === null || value === undefined) return "";
  const cleaned = String(value).trim().replace(/[^\d]/g, "");
  if (!cleaned) return "";
  const num = Number(cleaned);
  if (Number.isNaN(num)) return "";
  return num.toLocaleString("ru-RU") + " so'm";
}

export function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export async function fetchMenu() {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Supabase error:", error);
    throw error;
  }

  return data || [];
}

export function makeId(item, index) {
  return item?.id ? String(item.id) : `item-${index}`;
}

export async function fetchPhoneSetting() {
  const { data, error } = await supabase
    .from("settings")
    .select("value")
    .eq("key", "phone")
    .maybeSingle();

  return { data, error };
}