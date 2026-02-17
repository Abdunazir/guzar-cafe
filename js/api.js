/* =========================
   API CONFIG (Google Apps Script WebApp URL)
========================= */
export const API_URL =
  "https://script.google.com/macros/s/AKfycbyeLKJ8Cf2qPU6y6GNdtNyHnH5i2E-AUC6oZHP_4SB2kNDD4lC-01MdlhCpfCwh1XT2/exec";

/* =========================
   HELPERS
========================= */
export function normalizeImageUrl(url) {
  const u = String(url ?? "").trim();
  if (!u) return "./assets/placeholder.jpg";
  if (/\.(jpg|jpeg|png|webp)$/i.test(u)) return u;
  return "./assets/placeholder.jpg";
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

/* =========================
   FETCH
========================= */
export async function fetchMenu() {
  // GAS ba’zan redirect qiladi — follow default, lekin shundoq ham yozib qo‘ydik
  const res = await fetch(API_URL, {
    method: "GET",
    redirect: "follow",
    cache: "no-store",
  });

  if (!res.ok) throw new Error("API error: " + res.status);

  const json = await res.json();
  return Array.isArray(json.data) ? json.data : [];
}

/* Sheetda id bo‘lmasa — o‘zimiz yasaymiz */
export function makeId(item, index) {
  const cat = String(item?.category ?? "").trim() || "cat";
  return `${cat}-${index}`;
}
