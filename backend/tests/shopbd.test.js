process.env.NODE_ENV = "test";
const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const { seedStore } = require("../src/data/seed");
const { store } = require("../src/data/store");

let server, base;
before(async () => {
  seedStore();
  server = createApp();
  await new Promise((r) => server.listen(0, r));
  base = "http://127.0.0.1:" + server.address().port;
});
after(() => server.close());
beforeEach(() => seedStore());

async function req(method, path, { body, token, session } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(session ? { "x-session-id": session } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}
const login = async (email, password) => (await req("POST", "/api/auth/login", { body: { email, password } })).json.data;
const adminToken = async () => (await login("admin@shopbd.bd", "admin123")).token;
const demoToken = async () => (await login("demo@shopbd.bd", "demo123")).token;
const checkoutBody = (extra = {}) => ({
  name: "Test Buyer", phone: "01712345678", address: "House 1, Mirpur", district: "Dhaka",
  paymentMethod: "COD", ...extra,
});

test("health endpoint", async () => {
  const r = await req("GET", "/api/health");
  assert.equal(r.status, 200);
  assert.equal(r.json.data.status, "ok");
});
test("register then login, /me returns profile", async () => {
  const reg = await req("POST", "/api/auth/register", { body: { name: "New User", email: "new@shopbd.bd", password: "secret123" } });
  assert.equal(reg.status, 201);
  assert.ok(reg.json.data.token);
  assert.equal(reg.json.data.user.role, "customer");
  const me = await req("GET", "/api/auth/me", { token: reg.json.data.token });
  assert.equal(me.json.data.email, "new@shopbd.bd");
});
test("login with wrong password is 401", async () => {
  const r = await req("POST", "/api/auth/login", { body: { email: "demo@shopbd.bd", password: "wrong-pass" } });
  assert.equal(r.status, 401);
  assert.equal(r.json.success, false);
});
test("register validation: bad email, short password, duplicate email", async () => {
  assert.equal((await req("POST", "/api/auth/register", { body: { name: "X", email: "nope", password: "secret123" } })).status, 400);
  assert.equal((await req("POST", "/api/auth/register", { body: { name: "X", email: "x@shopbd.bd", password: "123" } })).status, 400);
  assert.equal((await req("POST", "/api/auth/register", { body: { name: "X", email: "demo@shopbd.bd", password: "secret123" } })).status, 409);
});
test("product search, category and price filters", async () => {
  const search = await req("GET", "/api/products?q=earbuds");
  assert.ok(search.json.data.items.some((p) => p.id === "p1"));
  const cat = await req("GET", "/api/products?category=grocery&limit=50");
  assert.ok(cat.json.data.items.every((p) => p.category === "grocery"));
  assert.ok(cat.json.data.total >= 5);
  const price = await req("GET", "/api/products?minPrice=1000&maxPrice=2000&limit=50");
  assert.ok(price.json.data.items.every((p) => p.price >= 1000 && p.price <= 2000));
});
test("product sort and pagination", async () => {
  const asc = await req("GET", "/api/products?sort=price-asc&limit=5&page=1");
  const prices = asc.json.data.items.map((p) => p.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  assert.equal(asc.json.data.items.length, 5);
  assert.ok(asc.json.data.total >= 24);
  assert.ok(asc.json.data.totalPages >= 5);
  const page2 = await req("GET", "/api/products?sort=price-asc&limit=5&page=2");
  assert.notEqual(page2.json.data.items[0].id, asc.json.data.items[0].id);
});
test("flash deals and product detail with reviews + related", async () => {
  const flash = await req("GET", "/api/products?flash=1&limit=50");
  assert.ok(flash.json.data.items.length > 0);
  assert.ok(flash.json.data.items.every((p) => p.flashDeal));
  const detail = await req("GET", "/api/products/p1");
  assert.equal(detail.json.data.id, "p1");
  assert.ok(Array.isArray(detail.json.data.reviews));
  assert.ok(detail.json.data.related.length > 0);
  assert.equal((await req("GET", "/api/products/nope")).status, 404);
});
test("categories list has six categories with counts", async () => {
  const r = await req("GET", "/api/categories");
  assert.equal(r.json.data.items.length, 6);
  assert.ok(r.json.data.items.every((c) => c.productCount > 0));
});
test("guest cart add/update/remove via x-session-id", async () => {
  const s = { session: "guest-1" };
  let r = await req("POST", "/api/cart/items", { ...s, body: { productId: "p12", quantity: 2 } });
  assert.equal(r.json.data.itemCount, 2);
  assert.equal(r.json.data.subtotal, 850);
  r = await req("PUT", "/api/cart/items/p12", { ...s, body: { quantity: 3 } });
  assert.equal(r.json.data.subtotal, 1275);
  r = await req("DELETE", "/api/cart/items/p12", s);
  assert.equal(r.json.data.itemCount, 0);
  // Another session has its own empty cart.
  const other = await req("GET", "/api/cart", { session: "guest-2" });
  assert.equal(other.json.data.itemCount, 0);
});
test("cart rejects quantity above stock", async () => {
  const r = await req("POST", "/api/cart/items", { session: "g", body: { productId: "p20", quantity: 999 } });
  assert.equal(r.status, 400);
});
test("checkout decrements stock, applies coupon and delivery charge", async () => {
  const token = await demoToken();
  const beforeStock = store.products.find((p) => p.id === "p13").stock; // 340 BDT mustard oil
  const r = await req("POST", "/api/orders", {
    token,
    body: checkoutBody({ items: [{ productId: "p13", quantity: 2 }], couponCode: "WELCOME10", paymentMethod: "bKash" }),
  });
  assert.equal(r.status, 201);
  const o = r.json.data;
  assert.match(o.orderNumber, /^SBD-\d+$/);
  assert.equal(o.subtotal, 680);
  assert.equal(o.discount, 68);
  assert.equal(o.deliveryCharge, 60); // Dhaka, below free threshold
  assert.equal(o.total, 680 - 68 + 60);
  assert.equal(store.products.find((p) => p.id === "p13").stock, beforeStock - 2);
});
test("checkout from cart, free delivery over threshold, cart cleared", async () => {
  const token = await demoToken();
  await req("POST", "/api/cart/items", { token, body: { productId: "p2", quantity: 1 } }); // 4599
  const r = await req("POST", "/api/orders", { token, body: checkoutBody({ district: "Chattogram" }) });
  assert.equal(r.status, 201);
  assert.equal(r.json.data.deliveryCharge, 0);
  const cart = await req("GET", "/api/cart", { token });
  assert.equal(cart.json.data.itemCount, 0);
});
test("checkout validation: bad phone, bad payment, empty cart, over-stock", async () => {
  const token = await demoToken();
  assert.equal((await req("POST", "/api/orders", { token, body: checkoutBody({ phone: "123", items: [{ productId: "p1", quantity: 1 }] }) })).status, 400);
  assert.equal((await req("POST", "/api/orders", { token, body: checkoutBody({ paymentMethod: "PayPal", items: [{ productId: "p1", quantity: 1 }] }) })).status, 400);
  assert.equal((await req("POST", "/api/orders", { token, body: checkoutBody() })).status, 400);
  assert.equal((await req("POST", "/api/orders", { token, body: checkoutBody({ items: [{ productId: "p20", quantity: 999 }] }) })).status, 400);
});
test("coupon validate: percent, flat min-spend, free delivery, expired, unknown", async () => {
  let r = await req("POST", "/api/coupons/validate", { body: { code: "WELCOME10", subtotal: 2000 } });
  assert.equal(r.json.data.discount, 200);
  r = await req("POST", "/api/coupons/validate", { body: { code: "EID500", subtotal: 2000 } });
  assert.equal(r.status, 400); // below 3000 min spend
  r = await req("POST", "/api/coupons/validate", { body: { code: "EID500", subtotal: 3500 } });
  assert.equal(r.json.data.discount, 500);
  r = await req("POST", "/api/coupons/validate", { body: { code: "FREEDEL", subtotal: 500 } });
  assert.equal(r.json.data.freeDelivery, true);
  assert.equal((await req("POST", "/api/coupons/validate", { body: { code: "OLDYEAR20", subtotal: 5000 } })).status, 400);
  assert.equal((await req("POST", "/api/coupons/validate", { body: { code: "NOPE", subtotal: 5000 } })).status, 400);
});
test("order status flow and invalid transition rejected", async () => {
  const token = await demoToken();
  const admin = await adminToken();
  const created = await req("POST", "/api/orders", { token, body: checkoutBody({ items: [{ productId: "p12", quantity: 1 }] }) });
  const id = created.json.data.id;
  const skip = await req("PATCH", "/api/orders/" + id + "/status", { token: admin, body: { status: "delivered" } });
  assert.equal(skip.status, 400);
  for (const status of ["confirmed", "shipped", "delivered"]) {
    const r = await req("PATCH", "/api/orders/" + id + "/status", { token: admin, body: { status } });
    assert.equal(r.json.data.status, status);
  }
  const afterDelivered = await req("PATCH", "/api/orders/" + id + "/status", { token: admin, body: { status: "cancelled" } });
  assert.equal(afterDelivered.status, 400);
});
test("cancel restocks items", async () => {
  const token = await demoToken();
  const beforeStock = store.products.find((p) => p.id === "p6").stock;
  const created = await req("POST", "/api/orders", { token, body: checkoutBody({ items: [{ productId: "p6", quantity: 3 }] }) });
  assert.equal(store.products.find((p) => p.id === "p6").stock, beforeStock - 3);
  const cancelled = await req("POST", "/api/orders/" + created.json.data.id + "/cancel", { token, body: {} });
  assert.equal(cancelled.json.data.status, "cancelled");
  assert.equal(store.products.find((p) => p.id === "p6").stock, beforeStock);
});
test("wishlist add, list, toggle off, remove", async () => {
  const token = await demoToken();
  let r = await req("POST", "/api/wishlist", { token, body: { productId: "p3" } });
  assert.equal(r.json.data.count, 1);
  r = await req("GET", "/api/wishlist", { token });
  assert.equal(r.json.data.items[0].id, "p3");
  r = await req("POST", "/api/wishlist", { token, body: { productId: "p3", toggle: true } });
  assert.equal(r.json.data.count, 0);
  await req("POST", "/api/wishlist", { token, body: { productId: "p4" } });
  r = await req("DELETE", "/api/wishlist/p4", { token });
  assert.equal(r.json.data.count, 0);
});
test("review creation updates product rating and requires auth", async () => {
  assert.equal((await req("POST", "/api/products/p5/reviews", { body: { rating: 5, comment: "Great" } })).status, 401);
  const token = await demoToken();
  const before = store.products.find((p) => p.id === "p5");
  const beforeCount = before.reviewCount;
  const r = await req("POST", "/api/products/p5/reviews", { token, body: { rating: 5, comment: "Camera quality darun!" } });
  assert.equal(r.status, 201);
  assert.equal(r.json.data.reviewCount, beforeCount + 1);
  assert.ok(r.json.data.productRating >= before.rating - 0.1);
  assert.equal((await req("POST", "/api/products/p5/reviews", { token, body: { rating: 9, comment: "x" } })).status, 400);
});
test("admin-only guards return 403 for customers, 401 for guests", async () => {
  const token = await demoToken();
  assert.equal((await req("GET", "/api/dashboard/stats", { token })).status, 403);
  assert.equal((await req("POST", "/api/products", { token, body: { name: "X", category: "grocery", price: 10 } })).status, 403);
  assert.equal((await req("GET", "/api/users", { token })).status, 403);
  assert.equal((await req("GET", "/api/dashboard/stats")).status, 401);
});
test("admin product CRUD and coupon CRUD", async () => {
  const admin = await adminToken();
  const created = await req("POST", "/api/products", { token: admin, body: { name: "Test Mango 5kg", category: "grocery", price: 990, oldPrice: 1200, stock: 30, emoji: "🥭" } });
  assert.equal(created.status, 201);
  const id = created.json.data.id;
  const updated = await req("PUT", "/api/products/" + id, { token: admin, body: { price: 890 } });
  assert.equal(updated.json.data.price, 890);
  assert.equal((await req("DELETE", "/api/products/" + id, { token: admin })).json.data.deleted, true);
  const coupon = await req("POST", "/api/coupons", { token: admin, body: { code: "TEST15", type: "percent", value: 15 } });
  assert.equal(coupon.status, 201);
  assert.equal((await req("DELETE", "/api/coupons/" + coupon.json.data.id, { token: admin })).json.data.deleted, true);
});
test("dashboard stats shape for admin", async () => {
  const admin = await adminToken();
  const r = await req("GET", "/api/dashboard/stats", { token: admin });
  assert.equal(r.status, 200);
  const d = r.json.data;
  assert.ok(d.revenue > 0);
  assert.ok(d.ordersCount > 10);
  assert.ok(d.avgOrderValue > 0);
  assert.equal(d.salesLast14Days.length, 14);
  assert.ok(d.salesByCategory.length > 0);
  assert.ok(d.topProducts.length > 0);
  assert.ok(Array.isArray(d.lowStock));
  assert.ok(d.recentOrders.length > 0);
  assert.ok(d.customersCount >= 7);
});
test("orders list: customer sees own, admin sees all with status filter", async () => {
  const token = await demoToken();
  const mine = await req("GET", "/api/orders", { token });
  assert.ok(mine.json.data.items.every((o) => o.userId === "u_demo"));
  const admin = await adminToken();
  const all = await req("GET", "/api/orders", { token: admin });
  assert.ok(all.json.data.total > mine.json.data.total);
  const delivered = await req("GET", "/api/orders?status=delivered", { token: admin });
  assert.ok(delivered.json.data.items.every((o) => o.status === "delivered"));
});
test("low-stock inventory endpoint", async () => {
  const admin = await adminToken();
  const r = await req("GET", "/api/inventory/low-stock", { token: admin });
  assert.equal(r.status, 200);
  assert.ok(r.json.data.items.some((p) => p.id === "p20")); // stock 8
});
