// API client for the ShopBD backend. Tolerant of envelope or raw payloads.
import { store } from "./store.js";

async function request(method, path, body) {
  const headers = { "Content-Type": "application/json", "x-session-id": store.sessionId };
  if (store.token) headers.Authorization = "Bearer " + store.token;
  let res;
  try {
    res = await fetch("/api" + path, {
      method, headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    const err = new Error("Server-e connect kora jacche na. Internet / backend check korun.");
    err.network = true; throw err;
  }
  let payload = null;
  const text = await res.text();
  if (text) { try { payload = JSON.parse(text); } catch (e) { payload = null; } }
  if (!res.ok || (payload && payload.success === false)) {
    const err = new Error((payload && (payload.error || payload.message)) || ("Request failed (" + res.status + ")"));
    err.status = res.status;
    if (res.status === 401 && store.token && !path.startsWith("/auth/")) store.logout();
    throw err;
  }
  if (payload && typeof payload === "object" && "success" in payload) return payload.data;
  return payload;
}
const qs = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") p.set(k, v); });
  const s = p.toString(); return s ? "?" + s : "";
};


const normOrder = (o) => o && typeof o === "object" ? { ...o, paymentMethod: String(o.paymentMethod || "").toLowerCase(), items: (o.items || []).map(i => ({ ...i, qty: i.qty ?? i.quantity ?? 1 })) } : o;

export const api = {
  register: (data) => request("POST", "/auth/register", data),
  login: (data) => request("POST", "/auth/login", data),
  products: (params) => request("GET", "/products" + qs(params)),
  product: (id) => request("GET", "/products/" + encodeURIComponent(id)),
  createProduct: (data) => request("POST", "/products", data),
  updateProduct: (id, data) => request("PUT", "/products/" + encodeURIComponent(id), data),
  deleteProduct: (id) => request("DELETE", "/products/" + encodeURIComponent(id)),
  addReview: (id, data) => request("POST", "/products/" + encodeURIComponent(id) + "/reviews", data),
  categories: () => request("GET", "/categories"),
  cart: () => request("GET", "/cart"),
  addCartItem: (productId, qty = 1) => request("POST", "/cart/items", { productId, qty, quantity: qty }),
  updateCartItem: (productId, qty) => request("PUT", "/cart/items/" + encodeURIComponent(productId), { qty, quantity: qty }),
  removeCartItem: (productId) => request("DELETE", "/cart/items/" + encodeURIComponent(productId)),
  validateCoupon: (code, subtotal) => request("POST", "/coupons/validate", { code, subtotal }),
  coupons: () => request("GET", "/coupons"),
  createCoupon: (data) => request("POST", "/coupons", data),
  updateCoupon: (id, data) => request("PUT", "/coupons/" + encodeURIComponent(id), data),
  deleteCoupon: (id) => request("DELETE", "/coupons/" + encodeURIComponent(id)),
  createOrder: async (data) => normOrder(await request("POST", "/orders", { ...data, paymentMethod: ({ bkash: "bKash", nagad: "Nagad", cod: "COD", card: "Card" })[String(data.paymentMethod || "").toLowerCase()] || data.paymentMethod })),
  orders: async (params) => { const d = await request("GET", "/orders" + qs(params)); const items = (d?.items || d?.orders || (Array.isArray(d) ? d : [])).map(normOrder); return { ...(Array.isArray(d) ? {} : d), items, orders: items, total: d?.total ?? items.length }; },
  order: async (id) => normOrder(await request("GET", "/orders/" + encodeURIComponent(id))),
  updateOrderStatus: (id, status) => request("PATCH", "/orders/" + encodeURIComponent(id) + "/status", { status }),
  cancelOrder: (id) => request("POST", "/orders/" + encodeURIComponent(id) + "/cancel", {}),
  wishlist: () => request("GET", "/wishlist"),
  addWishlist: (productId) => request("POST", "/wishlist", { productId }),
  removeWishlist: (productId) => request("DELETE", "/wishlist/" + encodeURIComponent(productId)),
  dashboard: async () => { const d = await request("GET", "/dashboard/stats"); if (d && !d.salesByDay && d.salesLast14Days) d.salesByDay = d.salesLast14Days.map(x => ({ date: x.date, label: x.label, total: x.total ?? x.revenue ?? 0, revenue: x.revenue ?? x.total ?? 0 })); if (d?.salesByCategory) d.salesByCategory = d.salesByCategory.map(x => ({ category: x.category, total: x.total ?? x.revenue ?? x.value ?? 0 })); return d; },
  users: () => request("GET", "/users"),
};

// Normalisers for tolerant payload handling
export function productList(data) {
  if (Array.isArray(data)) return { items: data, total: data.length, page: 1, pages: 1 };
  const items = data?.items || data?.products || data?.results || [];
  return { items, total: data?.total ?? items.length, page: data?.page ?? 1, pages: data?.pages ?? Math.max(1, Math.ceil((data?.total ?? items.length) / (data?.limit || items.length || 1))) };
}
export function cartData(data) {
  const items = (data?.items || data?.cart?.items || (Array.isArray(data) ? data : [])).map(i => ({ ...i, qty: i.qty ?? i.quantity ?? 1 }));
  const subtotal = data?.subtotal ?? items.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0);
  return { items, subtotal };
}
export function listOf(data, keys = ["items"]) {
  if (Array.isArray(data)) return data;
  for (const k of keys) if (Array.isArray(data?.[k])) return data[k];
  return [];
}
