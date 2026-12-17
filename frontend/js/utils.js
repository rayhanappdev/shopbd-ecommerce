// Formatting, toast, and small DOM helpers.
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function formatBDT(n) {
  const num = Number(n) || 0;
  return "৳" + num.toLocaleString("en-IN", { maximumFractionDigits: num % 1 ? 2 : 0 });
}
export const formatDate = (d) => {
  if (!d) return "—";
  const date = new Date(d);
  return isNaN(date) ? String(d) : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) +
    ", " + date.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" });
};
export function stars(rating) {
  const r = Math.round(Number(rating) || 0);
  return '<span class="stars" aria-label="' + r + ' out of 5 stars">' + "★".repeat(r) + "☆".repeat(5 - r) + "</span>";
}
export const discountPct = (p) => (p?.oldPrice && p.oldPrice > p.price) ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
export const debounce = (fn, ms = 350) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
export const gradientOf = (p) => Array.isArray(p?.gradient) ? `linear-gradient(135deg,${p.gradient[0]},${p.gradient[1] || p.gradient[0]})` : (p?.gradient || "linear-gradient(135deg,#d1fae5,#99f6e4)");
export const emojiOf = (p) => p?.emoji || "🛍️";

export function toast(message, type = "success") {
  const root = document.getElementById("toast-root");
  const el = document.createElement("div");
  el.className = "toast" + (type !== "success" ? " " + type : "");
  el.innerHTML = "<span>" + (type === "error" ? "⚠️" : type === "warn" ? "💡" : "✅") + "</span><span>" + esc(message) + "</span>";
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .3s"; setTimeout(() => el.remove(), 320); }, 3600);
}
export const skeletonGrid = (n = 8) => '<div class="skeleton-grid">' + '<div class="skeleton-card"></div>'.repeat(n) + "</div>";
export const emptyState = (emoji, title, text, ctaHref, ctaText) =>
  '<div class="empty-state"><span class="big">' + emoji + "</span><h3>" + esc(title) + "</h3><p class=\"muted mb\">" + esc(text) + "</p>" +
  (ctaHref ? '<a class="btn btn-primary" href="' + ctaHref + '">' + esc(ctaText || "Continue Shopping") + "</a>" : "") + "</div>";
export const statusBadge = (status) => {
  const map = { pending: "badge-amber", confirmed: "badge-blue", processing: "badge-blue", shipped: "badge-blue",
    delivered: "badge", cancelled: "badge-red", returned: "badge-gray" };
  const s = String(status || "pending").toLowerCase();
  return '<span class="badge ' + (map[s] || "badge-gray") + '">' + esc(s.replace(/^\w/, (c) => c.toUpperCase())) + "</span>";
};
export function setLoading(btn, loading, label) {
  if (!btn) return;
  if (loading) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.textContent = label || "Please wait…"; }
  else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
}
