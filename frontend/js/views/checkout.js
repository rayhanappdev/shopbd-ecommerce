import { api, cartData } from "../api.js";
import { store } from "../store.js";
import { esc, formatBDT, toast, emptyState, setLoading, statusBadge } from "../utils.js";
import { deliveryCharge, resolveCoupon } from "./cart.js";
import { refreshCartCount } from "../components/cartDrawer.js";

const DISTRICTS = ["Dhaka","Chattogram","Khulna","Rajshahi","Barishal","Sylhet","Rangpur","Mymensingh","Cumilla","Narayanganj","Gazipur","Cox's Bazar","Jashore","Bogura","Other"];
const PAYMENTS = [
  ["bkash","💜","bKash","Mobile banking — order-er por payment number paben"],
  ["nagad","🧡","Nagad","Mobile banking — shohoj o druto"],
  ["cod","💵","Cash on Delivery","Ponno hate peye taka din"],
  ["card","💳","Card","Visa / Mastercard / debit card"],
];

export async function renderCheckout(el) {
  el.innerHTML = '<div class="container page-pad"><h1>🧾 Checkout</h1><div class="spinner"></div></div>';
  let cart;
  try { cart = cartData(await api.cart()); }
  catch (e) {
    el.innerHTML = '<div class="container page-pad"><h1>🧾 Checkout</h1><div class="mt">' +
      emptyState("⚠️", "Checkout load failed", e.message, "#/cart", "Back to Cart") + "</div></div>";
    return;
  }
  if (!cart.items.length) {
    el.innerHTML = '<div class="container page-pad"><h1>🧾 Checkout</h1><div class="mt">' +
      emptyState("🛒", "Cart khali — checkout hobe na!", "Age kichu ponno cart-e add korun.", "#/shop", "Start Shopping") + "</div></div>";
    return;
  }
  const coupon = await resolveCoupon(cart.subtotal);
  const discount = coupon ? Math.min(coupon.discount || 0, cart.subtotal) : 0;
  const delivery = deliveryCharge(cart.subtotal, coupon);
  const total = cart.subtotal - discount + delivery;
  const u = store.user || {};
  el.innerHTML = '<div class="container page-pad"><h1>🧾 Checkout</h1>' +
    '<p class="muted mb">Delivery information din, payment method beche nin — bas, order done!</p>' +
    '<div class="checkout-layout"><form id="checkout-form">' +
      '<section class="checkout-card"><h3>📦 Delivery Information</h3><div class="form-grid mt">' +
        '<div><label for="co-name">Full name *</label><input id="co-name" required value="' + esc(u.name || "") + '" placeholder="Apnar naam"></div>' +
        '<div><label for="co-phone">Mobile number *</label><input id="co-phone" required pattern="01[3-9][0-9]{8}" title="Valid Bangladeshi mobile number (01XXXXXXXXX)" value="' + esc(u.phone || "") + '" placeholder="01XXXXXXXXX"></div>' +
        '<div class="full"><label for="co-address">Full address *</label><textarea id="co-address" rows="2" required placeholder="House, road, area…">' + esc(u.address || "") + "</textarea></div>" +
        '<div><label for="co-district">District *</label><select id="co-district" required>' +
          DISTRICTS.map((d) => '<option' + (d === "Dhaka" ? " selected" : "") + ">" + d + "</option>").join("") + "</select></div>" +
        '<div><label for="co-note">Order note (optional)</label><input id="co-note" placeholder="Delivery-r bishesh nirdeshona"></div>' +
      "</div></section>" +
      '<section class="checkout-card"><h3>💳 Payment Method</h3><div class="payment-grid mt">' +
        PAYMENTS.map(([v, e, label, desc], i) =>
          '<label class="payment-opt' + (i === 2 ? " selected" : "") + '"><input type="radio" name="payment" value="' + v + '"' + (i === 2 ? " checked" : "") + ">" +
          '<span class="emoji">' + e + "</span><span><b>" + label + '</b><br><span class="small muted">' + desc + "</span></span></label>").join("") +
      "</div></section>" +
      '<button class="btn btn-primary btn-block" type="submit" id="place-order" style="padding:1rem;font-size:1.05rem">✅ Place Order — ' + formatBDT(total) + "</button>" +
    "</form>" +
    '<aside class="summary-card"><h3>🧾 Order Summary</h3><div class="mt">' +
      cart.items.map((i) => '<div class="summary-row"><span>' + esc(i.emoji || "🛍️") + " " + esc(i.name) + ' <span class="muted">× ' + i.qty + "</span></span><span>" + formatBDT(i.price * i.qty) + "</span></div>").join("") +
      "</div>" +
      '<div class="coupon-row"><input id="coupon-input" placeholder="Coupon code" value="' + esc(coupon?.code || "") + '">' +
      '<button class="btn btn-outline" type="button" id="coupon-apply">Apply</button></div>' +
      (coupon ? '<p class="small" style="color:var(--success);font-weight:700">✅ ' + esc(coupon.code) + " applied</p>" : "") +
      '<div class="summary-row"><span>Subtotal</span><span>' + formatBDT(cart.subtotal) + "</span></div>" +
      (discount ? '<div class="summary-row" style="color:var(--success)"><span>Coupon discount</span><span>−' + formatBDT(discount) + "</span></div>" : "") +
      '<div class="summary-row"><span>Delivery charge</span><span>' + (delivery ? formatBDT(delivery) : "FREE") + "</span></div>" +
      '<div class="summary-row total"><span>Total payable</span><span>' + formatBDT(total) + "</span></div>" +
      '<p class="small muted mt">🔒 Apnar tottho shompurno nirapod. Order confirm korte amra call korte pari.</p></aside>' +
    "</div></div>";

  el.querySelectorAll('input[name="payment"]').forEach((r) => r.onchange = () =>
    el.querySelectorAll(".payment-opt").forEach((o) => o.classList.toggle("selected", o.contains(r) && r.checked)));
  el.querySelector("#coupon-apply").onclick = async (e) => {
    const code = el.querySelector("#coupon-input").value.trim().toUpperCase();
    if (!code) return toast("Coupon code likhun", "warn");
    setLoading(e.currentTarget, true, "Checking…");
    try {
      const result = await api.validateCoupon(code, cart.subtotal);
      store.setCoupon({ code: result.code || code, type: result.type, value: result.value,
        discount: result.discount || 0, freeDelivery: !!result.freeDelivery });
      toast("Coupon applied! 🎉"); await renderCheckout(el);
    } catch (err) { toast(err.message, "error"); setLoading(e.currentTarget, false); }
  };
  el.querySelector("#checkout-form").onsubmit = async (e) => {
    e.preventDefault();
    const btn = el.querySelector("#place-order"); setLoading(btn, true, "Order hocche…");
    const payload = {
      name: el.querySelector("#co-name").value.trim(),
      phone: el.querySelector("#co-phone").value.trim(),
      address: el.querySelector("#co-address").value.trim(),
      district: el.querySelector("#co-district").value,
      paymentMethod: el.querySelector('input[name="payment"]:checked').value,
      couponCode: store.coupon?.code || undefined,
      note: el.querySelector("#co-note").value.trim() || undefined,
    };
    try {
      const data = await api.createOrder(payload);
      const order = data?.order || data;
      store.setCoupon(null);
      await refreshCartCount();
      renderSuccess(el, order, payload);
    } catch (err) {
      toast(err.message, "error"); setLoading(btn, false);
    }
  };
}
function renderSuccess(el, order, payload) {
  const payLabel = { bkash: "💜 bKash", nagad: "🧡 Nagad", cod: "💵 Cash on Delivery", card: "💳 Card" }[order.paymentMethod || payload.paymentMethod] || order.paymentMethod;
  el.innerHTML = '<div class="container page-pad"><div class="success-hero"><span class="big">🎉</span>' +
    "<h1>Order Shofol Hoyeche!</h1><p class=\"muted\">Dhonnobad, " + esc(payload.name) + "! Apnar order-ti grohon kora hoyeche. " +
    "Amader team shighroi " + esc(payload.phone) + " number-e confirm korte call korbe.</p>" +
    '<div class="order-meta-grid">' +
      "<div><span>Order Number</span><b>" + esc(order.orderNumber || order.id || "—") + "</b></div>" +
      "<div><span>Status</span>" + statusBadge(order.status || "pending") + "</div>" +
      "<div><span>Payment</span><b>" + esc(payLabel || "—") + "</b></div>" +
      "<div><span>Total Payable</span><b>" + formatBDT(order.total ?? 0) + "</b></div>" +
      "<div><span>Delivery To</span><b>" + esc(payload.district) + "</b></div>" +
      "<div><span>Estimated Delivery</span><b>" + (payload.district === "Dhaka" ? "24 hours" : "2–4 days") + "</b></div>" +
    "</div>" +
    ((order.paymentMethod || payload.paymentMethod) === "bkash" || (order.paymentMethod || payload.paymentMethod) === "nagad"
      ? '<p class="badge badge-amber" style="font-size:.92rem;padding:.6rem 1rem">📱 Payment instruction SMS-e pathano hobe — order number-ti reference hishebe din.</p><br>' : "") +
    '<div style="display:flex;gap:.7rem;justify-content:center;flex-wrap:wrap;margin-top:1.2rem">' +
    '<a class="btn btn-primary" href="#/orders">📦 Track My Order</a><a class="btn btn-outline" href="#/shop">🛍️ Continue Shopping</a></div>' +
    "</div></div>";
  window.scrollTo({ top: 0 });
}
