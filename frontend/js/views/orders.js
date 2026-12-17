import { api, listOf } from "../api.js";
import { store } from "../store.js";
import { esc, formatBDT, formatDate, toast, emptyState, statusBadge } from "../utils.js";
import { confirmModal } from "../components/modal.js";

const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];
export function trackingTimeline(status) {
  const s = String(status || "pending").toLowerCase();
  if (s === "cancelled" || s === "returned")
    return '<div class="timeline"><div class="step done">Order Placed</div><div class="step cancelled">' +
      (s === "cancelled" ? "Cancelled" : "Returned") + "</div></div>";
  const idx = Math.max(0, STEPS.indexOf(s));
  const labels = ["📝 Placed", "✅ Confirmed", "📦 Processing", "🚚 Shipped", "🎉 Delivered"];
  return '<div class="timeline">' + STEPS.map((step, i) =>
    '<div class="step' + (i <= idx ? " done" : "") + '">' + labels[i] + "</div>").join("") + "</div>";
}
const payLabel = (m) => ({ bkash: "💜 bKash", nagad: "🧡 Nagad", cod: "💵 COD", card: "💳 Card" }[m] || m || "—");

export async function renderOrders(el, params = {}) {
  if (!store.user) {
    el.innerHTML = '<div class="container page-pad"><h1>📦 My Orders</h1><div class="mt">' +
      emptyState("🔐", "Login korun", "Order track korte apnar account-e login korun.", "#/account", "Login / Register") + "</div></div>";
    return;
  }
  el.innerHTML = '<div class="container page-pad"><h1>📦 My Orders</h1>' +
    '<div class="tabs mt">' + ["", "pending", "shipped", "delivered", "cancelled"].map((s) =>
      '<button class="tab-btn' + ((params.status || "") === s ? " active" : "") + '" data-status="' + s + '">' +
      (s ? s[0].toUpperCase() + s.slice(1) : "All Orders") + "</button>").join("") + "</div>" +
    '<div id="orders-list"><div class="spinner"></div></div></div>';
  el.querySelectorAll("[data-status]").forEach((b) => b.onclick = () =>
    renderOrders(el, { status: b.dataset.status || undefined }));
  const box = el.querySelector("#orders-list");
  try {
    const orders = listOf(await api.orders(params.status ? { status: params.status } : {}), ["orders", "items"]);
    if (!orders.length) {
      box.innerHTML = emptyState("📦", "Kono order nei", "Prothom order-ti kore felun — offer cholche!", "#/shop", "Shop Now");
      return;
    }
    box.innerHTML = orders.map((o) => orderCard(o)).join("");
    box.querySelectorAll("[data-cancel]").forEach((b) => b.onclick = async () => {
      if (!(await confirmModal("Cancel Order?", "Order-ti batil korte chan? Ei kajti ferot neya jabe na.", "Yes, Cancel"))) return;
      try { await api.cancelOrder(b.dataset.cancel); toast("Order cancelled"); await renderOrders(el, params); }
      catch (e) { toast(e.message, "error"); }
    });
    box.querySelectorAll("[data-detail]").forEach((b) => b.onclick = async () => {
      const panel = box.querySelector('[data-panel="' + CSS.escape(b.dataset.detail) + '"]');
      if (panel.innerHTML) { panel.innerHTML = ""; return; }
      panel.innerHTML = '<div class="spinner"></div>';
      try {
        const data = await api.order(b.dataset.detail);
        const o = data?.order || data;
        panel.innerHTML = orderDetail(o);
      } catch (e) { panel.innerHTML = '<p class="muted mt">' + esc(e.message) + "</p>"; }
    });
  } catch (e) {
    box.innerHTML = emptyState("⚠️", "Orders load failed", e.message, "#/shop", "Continue Shopping");
  }
}
function orderCard(o) {
  const items = o.items || [];
  const cancellable = ["pending", "confirmed"].includes(String(o.status || "").toLowerCase());
  return '<article class="order-card"><div class="order-card-head"><div><b>🧾 ' + esc(o.orderNumber || ("#" + o.id)) + "</b>" +
    '<span class="muted small"> • ' + formatDate(o.createdAt) + "</span></div>" + statusBadge(o.status) + "</div>" +
    trackingTimeline(o.status) +
    '<p class="small muted">' + items.map((i) => esc(i.emoji || "🛍️") + " " + esc(i.name) + " × " + i.qty).join(" &nbsp;•&nbsp; ") + "</p>" +
    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.7rem;margin-top:.7rem">' +
      "<span>" + payLabel(o.paymentMethod) + ' &nbsp; <b style="font-size:1.1rem">' + formatBDT(o.total) + "</b></span>" +
      '<span style="display:flex;gap:.5rem"><button class="btn btn-ghost btn-sm" data-detail="' + esc(o.id) + '">Details</button>' +
      (cancellable ? '<button class="btn btn-danger btn-sm" data-cancel="' + esc(o.id) + '">Cancel Order</button>' : "") + "</span></div>" +
    '<div data-panel="' + esc(o.id) + '"></div></article>';
}
function orderDetail(o) {
  const items = o.items || [];
  return '<div class="mt" style="border-top:1.5px dashed var(--border);padding-top:1rem">' +
    items.map((i) => '<div class="summary-row"><span>' + esc(i.emoji || "🛍️") + " " + esc(i.name) + " × " + i.qty +
      "</span><span>" + formatBDT((i.price || 0) * (i.qty || 1)) + "</span></div>").join("") +
    '<div class="summary-row"><span>Subtotal</span><span>' + formatBDT(o.subtotal) + "</span></div>" +
    (o.discount ? '<div class="summary-row" style="color:var(--success)"><span>Discount</span><span>−' + formatBDT(o.discount) + "</span></div>" : "") +
    '<div class="summary-row"><span>Delivery</span><span>' + (o.deliveryCharge ? formatBDT(o.deliveryCharge) : "FREE") + "</span></div>" +
    '<div class="summary-row total"><span>Total</span><span>' + formatBDT(o.total) + "</span></div>" +
    '<p class="small muted mt">📍 ' + esc(o.name || "") + ", " + esc(o.address || "") + ", " + esc(o.district || "") +
    (o.phone ? " • 📞 " + esc(o.phone) : "") + (o.note ? "<br>📝 " + esc(o.note) : "") + "</p></div>";
}
