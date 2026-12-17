import { api, productList, listOf } from "../api.js";
import { store } from "../store.js";
import { esc, formatBDT, formatDate, toast, emptyState, statusBadge, setLoading } from "../utils.js";
import { openModal, closeModal, confirmModal } from "../components/modal.js";
import { barChart, lineChart, donutChart } from "../components/charts.js";

const TABS = [["overview","📊 Overview"],["products","📦 Products"],["orders","🧾 Orders"],
  ["customers","👥 Customers"],["coupons","🎟️ Coupons"],["inventory","⚠️ Inventory"]];
const STATUSES = ["pending","confirmed","processing","shipped","delivered","cancelled"];

export async function renderAdmin(el, params = {}) {
  if (!store.user) {
    el.innerHTML = '<div class="container page-pad">' +
      emptyState("🔐", "Admin login lagbe", "Admin panel dekhte admin account diye login korun.", "#/account", "Go to Login") + "</div>";
    return;
  }
  if (!store.isAdmin) {
    el.innerHTML = '<div class="container page-pad">' +
      emptyState("⛔", "Access Denied", "Ei page-ti shudhu admin-der jonno. Apnar account: " + (store.user.email || ""), "#/", "Back to Home") + "</div>";
    return;
  }
  const tab = TABS.some(([t]) => t === params.tab) ? params.tab : "overview";
  el.innerHTML = '<div class="container page-pad"><h1>🛠️ Admin Panel</h1>' +
    '<p class="muted mb">ShopBD porichalona korun — ponno, order, customer, coupon shob ek jaygay.</p>' +
    '<div class="admin-shell"><aside class="admin-side">' +
      TABS.map(([t, l]) => '<button data-tab="' + t + '" class="' + (tab === t ? "active" : "") + '">' + l + "</button>").join("") +
    '</aside><section id="admin-body"><div class="spinner"></div></section></div></div>';
  el.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => renderAdmin(el, { tab: b.dataset.tab }));
  const body = el.querySelector("#admin-body");
  try {
    if (tab === "overview") await renderOverview(body);
    else if (tab === "products") await renderProducts(body, el);
    else if (tab === "orders") await renderAdminOrders(body, el);
    else if (tab === "customers") await renderCustomers(body);
    else if (tab === "coupons") await renderCoupons(body, el);
    else if (tab === "inventory") await renderInventory(body);
  } catch (e) {
    body.innerHTML = emptyState("⚠️", "Admin data load failed", e.message);
  }
}

async function renderOverview(body) {
  const s = await api.dashboard();
  const stats = [
    ["💰","Total Revenue", formatBDT(s.revenue)], ["🧾","Total Orders", s.ordersCount ?? 0],
    ["👥","Customers", s.customersCount ?? 0], ["📦","Products", s.productsCount ?? 0],
    ["🛒","Avg. Order Value", formatBDT(s.avgOrderValue)],
  ];
  body.innerHTML =
    '<div class="stat-grid">' + stats.map(([icon, label, value]) =>
      '<div class="stat-card"><div class="icon">' + icon + '</div><div class="value">' + esc(value) +
      '</div><div class="label">' + label + "</div></div>").join("") + "</div>" +
    '<div class="chart-grid"><div class="chart-card"><h3>📈 Sales — Last Days</h3><canvas id="chart-sales"></canvas></div>' +
    '<div class="chart-card"><h3>🗂️ Sales by Category</h3><canvas id="chart-cat"></canvas></div></div>' +
    '<div class="chart-grid"><div class="chart-card"><h3>📊 Daily Revenue (Bars)</h3><canvas id="chart-bars"></canvas></div>' +
    '<div class="chart-card"><h3>🏷️ Order Status</h3><div class="mt">' +
      (s.statusCounts ? Object.entries(s.statusCounts).map(([k, v]) =>
        '<div class="summary-row"><span>' + statusBadge(k) + "</span><b>" + v + "</b></div>").join("")
        : '<p class="muted">No status data.</p>') + "</div></div></div>" +
    '<div class="chart-grid"><div class="chart-card"><h3>🏆 Top Products</h3><div class="mt">' +
      ((s.topProducts || []).length ? s.topProducts.map((p, i) =>
        '<div class="summary-row"><span>' + (i + 1) + ". " + esc(p.emoji || "🛍️") + " " + esc(p.name) +
        '</span><b>' + (p.sold ?? p.qty ?? 0) + " sold</b></div>").join("")
        : '<p class="muted">No sales yet.</p>') + "</div></div>" +
    '<div class="chart-card"><h3>⚠️ Low Stock Alerts</h3><div class="mt">' +
      ((s.lowStock || []).length ? s.lowStock.map((p) =>
        '<div class="alert-row"><span>' + esc(p.emoji || "📦") + " " + esc(p.name) + '</span><span class="badge badge-red">' + p.stock + " left</span></div>").join("")
        : '<p class="muted">✅ Shob ponner stock thik ache.</p>') + "</div></div></div>" +
    '<div class="chart-card"><h3>🧾 Recent Orders</h3><div class="table-wrap mt">' + ordersTable(s.recentOrders || [], false) + "</div></div>";
  lineChart(body.querySelector("#chart-sales"), s.salesByDay || []);
  barChart(body.querySelector("#chart-bars"), s.salesByDay || []);
  donutChart(body.querySelector("#chart-cat"), s.salesByCategory || []);
}

function ordersTable(orders, editable) {
  if (!orders.length) return '<p class="muted" style="padding:1rem">No orders found.</p>';
  return "<table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Date</th><th>Status</th></tr></thead><tbody>" +
    orders.map((o) => "<tr><td><b>" + esc(o.orderNumber || ("#" + o.id)) + "</b></td>" +
      "<td>" + esc(o.name || o.user?.name || "—") + '<br><span class="muted small">' + esc(o.phone || o.district || "") + "</span></td>" +
      "<td>" + (o.items || []).reduce((n, i) => n + (i.qty || 1), 0) + "</td>" +
      "<td><b>" + formatBDT(o.total) + "</b></td><td>" + esc(o.paymentMethod || "—") + "</td>" +
      "<td class=\"small\">" + formatDate(o.createdAt) + "</td><td>" +
      (editable
        ? '<select class="status-select" data-order-status="' + esc(o.id) + '">' +
          STATUSES.map((st) => '<option value="' + st + '"' + (String(o.status).toLowerCase() === st ? " selected" : "") + ">" + st + "</option>").join("") + "</select>"
        : statusBadge(o.status)) +
      "</td></tr>").join("") + "</tbody></table>";
}

async function renderAdminOrders(body, rootEl) {
  body.innerHTML = '<div class="admin-toolbar"><h2>🧾 All Orders</h2><select id="order-filter" style="width:auto">' +
    '<option value="">All statuses</option>' + STATUSES.map((s) => '<option value="' + s + '">' + s + "</option>").join("") +
    '</select></div><div id="admin-orders"><div class="spinner"></div></div>';
  const load = async (status) => {
    const box = body.querySelector("#admin-orders");
    try {
      const orders = listOf(await api.orders(status ? { status } : {}), ["orders", "items"]);
      box.innerHTML = '<div class="table-wrap">' + ordersTable(orders, true) + "</div>";
      box.querySelectorAll("[data-order-status]").forEach((sel) => sel.onchange = async () => {
        try { await api.updateOrderStatus(sel.dataset.orderStatus, sel.value); toast("Order status updated: " + sel.value); }
        catch (e) { toast(e.message, "error"); await load(status); }
      });
    } catch (e) { box.innerHTML = emptyState("⚠️", "Orders load failed", e.message); }
  };
  body.querySelector("#order-filter").onchange = (e) => load(e.target.value);
  await load("");
}

async function renderProducts(body, rootEl) {
  body.innerHTML = '<div class="admin-toolbar"><h2>📦 Products</h2>' +
    '<span style="display:flex;gap:.6rem;flex-wrap:wrap"><input id="admin-search" type="search" placeholder="🔍 Search…" style="width:210px">' +
    '<button class="btn btn-primary" id="add-product">＋ Add Product</button></span></div>' +
    '<div id="admin-products"><div class="spinner"></div></div>';
  const box = body.querySelector("#admin-products");
  const load = async (q = "") => {
    try {
      const { items, total } = productList(await api.products({ q, limit: 100, sort: "newest" }));
      box.innerHTML = '<p class="muted small mb">' + total + ' products</p><div class="table-wrap"><table>' +
        "<thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Sold</th><th>Flags</th><th>Actions</th></tr></thead><tbody>" +
        items.map((p) => "<tr><td><span style=\"font-size:1.4rem\">" + esc(p.emoji || "🛍️") + "</span> <b>" + esc(p.name) + "</b>" +
          '<br><span class="muted small">' + esc(p.brand || "") + "</span></td>" +
          "<td>" + esc(p.category || "—") + "</td><td><b>" + formatBDT(p.price) + "</b>" +
          (p.oldPrice ? '<br><span class="old-price">' + formatBDT(p.oldPrice) + "</span>" : "") + "</td>" +
          '<td>' + (Number(p.stock) <= 5 ? '<span class="badge badge-red">' + p.stock + "</span>" : p.stock) + "</td>" +
          "<td>★ " + (Number(p.rating) || 0).toFixed(1) + " (" + (p.ratingCount || 0) + ")</td><td>" + (p.sold || 0) + "</td>" +
          "<td>" + (p.flashDeal ? '<span class="badge badge-amber">⚡ Flash</span> ' : "") + (p.featured ? '<span class="badge badge-blue">⭐ Featured</span>' : "") + "</td>" +
          '<td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" data-edit="' + esc(p.id) + '">✏️ Edit</button> ' +
          '<button class="btn btn-danger btn-sm" data-delete="' + esc(p.id) + '" data-name="' + esc(p.name) + '">🗑️</button></td></tr>').join("") +
        "</tbody></table></div>";
      box.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => {
        const p = items.find((x) => String(x.id) === b.dataset.edit);
        productForm(p, () => load(q));
      });
      box.querySelectorAll("[data-delete]").forEach((b) => b.onclick = async () => {
        if (!(await confirmModal("Delete Product?", '"' + b.dataset.name + '" permanently delete hobe.', "Delete"))) return;
        try { await api.deleteProduct(b.dataset.delete); toast("Product deleted"); await load(q); }
        catch (e) { toast(e.message, "error"); }
      });
    } catch (e) { box.innerHTML = emptyState("⚠️", "Products load failed", e.message); }
  };
  let t; body.querySelector("#admin-search").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => load(e.target.value.trim()), 350); });
  body.querySelector("#add-product").onclick = () => productForm(null, () => load());
  await load();
}

function productForm(p, onSaved) {
  const isEdit = !!p;
  const body = openModal(isEdit ? "✏️ Edit Product" : "＋ Add Product",
    '<form id="product-form"><div class="form-grid">' +
    '<div class="full"><label>Name *</label><input name="name" required value="' + esc(p?.name || "") + '"></div>' +
    '<div><label>Category *</label><input name="category" required value="' + esc(p?.category || "") + '" placeholder="Electronics"></div>' +
    '<div><label>Brand</label><input name="brand" value="' + esc(p?.brand || "") + '"></div>' +
    '<div><label>Price (৳) *</label><input name="price" type="number" min="0" step="any" required value="' + (p?.price ?? "") + '"></div>' +
    '<div><label>Old price (৳)</label><input name="oldPrice" type="number" min="0" step="any" value="' + (p?.oldPrice ?? "") + '"></div>' +
    '<div><label>Stock *</label><input name="stock" type="number" min="0" required value="' + (p?.stock ?? 10) + '"></div>' +
    '<div><label>Emoji</label><input name="emoji" maxlength="4" value="' + esc(p?.emoji || "🛍️") + '"></div>' +
    '<div class="full"><label>Gradient (CSS)</label><input name="gradient" value="' + esc(p?.gradient || "linear-gradient(135deg,#d1fae5,#99f6e4)") + '"></div>' +
    '<div class="full"><label>Description</label><textarea name="description" rows="3">' + esc(p?.description || "") + "</textarea></div>" +
    '<label class="rating-opt"><input type="checkbox" name="flashDeal"' + (p?.flashDeal ? " checked" : "") + "> ⚡ Flash deal</label>" +
    '<label class="rating-opt"><input type="checkbox" name="featured"' + (p?.featured ? " checked" : "") + "> ⭐ Featured</label>" +
    '</div><div style="display:flex;gap:.7rem;justify-content:flex-end;margin-top:1.2rem">' +
    '<button type="button" class="btn btn-ghost" data-cancel>Cancel</button>' +
    '<button type="submit" class="btn btn-primary">' + (isEdit ? "Save Changes" : "Add Product") + "</button></div></form>", { wide: true });
  body.querySelector("[data-cancel]").onclick = closeModal;
  body.querySelector("#product-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      name: fd.get("name").trim(), category: fd.get("category").trim(), brand: fd.get("brand").trim() || undefined,
      price: Number(fd.get("price")), oldPrice: fd.get("oldPrice") ? Number(fd.get("oldPrice")) : undefined,
      stock: Number(fd.get("stock")), emoji: fd.get("emoji").trim() || "🛍️",
      gradient: fd.get("gradient").trim() || undefined, description: fd.get("description").trim() || undefined,
      flashDeal: fd.get("flashDeal") === "on", featured: fd.get("featured") === "on",
    };
    const btn = e.target.querySelector('[type="submit"]'); setLoading(btn, true, "Saving…");
    try {
      if (isEdit) await api.updateProduct(p.id, payload); else await api.createProduct(payload);
      closeModal(); toast(isEdit ? "Product updated ✅" : "Product added 🎉"); onSaved?.();
    } catch (err) { toast(err.message, "error"); setLoading(btn, false); }
  };
}

async function renderCustomers(body) {
  const users = listOf(await api.users(), ["users", "items"]);
  body.innerHTML = '<div class="admin-toolbar"><h2>👥 Customers</h2><span class="badge">' + users.length + ' registered</span></div>' +
    (users.length ? '<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Orders</th><th>Joined</th></tr></thead><tbody>' +
      users.map((u) => "<tr><td><b>👤 " + esc(u.name || "—") + "</b></td><td>" + esc(u.email || "—") + "</td><td>" + esc(u.phone || "—") +
        '</td><td><span class="badge ' + (u.role === "admin" ? "badge-amber" : "") + '">' + esc(u.role || "customer") + "</span></td>" +
        "<td>" + (u.ordersCount ?? u.orderCount ?? "—") + '</td><td class="small">' + formatDate(u.createdAt) + "</td></tr>").join("") +
      "</tbody></table></div>"
      : emptyState("👥", "No customers yet", "Registration hole ekhane dekhabe."));
}

async function renderCoupons(body, rootEl) {
  body.innerHTML = '<div class="admin-toolbar"><h2>🎟️ Coupons</h2>' +
    '<button class="btn btn-primary" id="add-coupon">＋ New Coupon</button></div><div id="coupon-list"><div class="spinner"></div></div>';
  const box = body.querySelector("#coupon-list");
  const load = async () => {
    try {
      const coupons = listOf(await api.coupons(), ["coupons", "items"]);
      box.innerHTML = coupons.length ? '<div class="table-wrap"><table><thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Min. Order</th><th>Free Delivery</th><th>Active</th><th>Actions</th></tr></thead><tbody>' +
        coupons.map((c) => "<tr><td><b>🎟️ " + esc(c.code) + "</b></td><td>" + esc(c.type || "—") + "</td>" +
          "<td>" + (c.type === "percent" ? c.value + "%" : formatBDT(c.value)) + "</td><td>" + formatBDT(c.minSubtotal || c.minOrder || 0) + "</td>" +
          "<td>" + (c.freeDelivery ? "✅" : "—") + "</td><td>" + (c.active === false ? '<span class="badge badge-red">Off</span>' : '<span class="badge">On</span>') + "</td>" +
          '<td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" data-edit-coupon="' + esc(c.id ?? c.code) + '">✏️ Edit</button> ' +
          '<button class="btn btn-danger btn-sm" data-delete-coupon="' + esc(c.id ?? c.code) + '" data-code="' + esc(c.code) + '">🗑️</button></td></tr>').join("") +
        "</tbody></table></div>"
        : emptyState("🎟️", "No coupons yet", "Prothom coupon toiri korun — jemon WELCOME10.");
      box.querySelectorAll("[data-edit-coupon]").forEach((b) => b.onclick = () =>
        couponForm(coupons.find((c) => String(c.id ?? c.code) === b.dataset.editCoupon), load));
      box.querySelectorAll("[data-delete-coupon]").forEach((b) => b.onclick = async () => {
        if (!(await confirmModal("Delete Coupon?", b.dataset.code + " coupon-ti delete hobe.", "Delete"))) return;
        try { await api.deleteCoupon(b.dataset.deleteCoupon); toast("Coupon deleted"); await load(); }
        catch (e) { toast(e.message, "error"); }
      });
    } catch (e) { box.innerHTML = emptyState("⚠️", "Coupons load failed", e.message); }
  };
  body.querySelector("#add-coupon").onclick = () => couponForm(null, load);
  await load();
}
function couponForm(c, onSaved) {
  const isEdit = !!c;
  const body = openModal(isEdit ? "✏️ Edit Coupon" : "＋ New Coupon",
    '<form id="coupon-form"><div class="form-grid">' +
    '<div><label>Code *</label><input name="code" required style="text-transform:uppercase" value="' + esc(c?.code || "") + '" placeholder="WELCOME10"></div>' +
    '<div><label>Type *</label><select name="type">' +
      [["percent","Percent (%)"],["fixed","Fixed amount (৳)"]].map(([v, l]) =>
        '<option value="' + v + '"' + (c?.type === v ? " selected" : "") + ">" + l + "</option>").join("") + "</select></div>" +
    '<div><label>Value *</label><input name="value" type="number" min="0" step="any" required value="' + (c?.value ?? "") + '"></div>' +
    '<div><label>Min. order (৳)</label><input name="minSubtotal" type="number" min="0" step="any" value="' + (c?.minSubtotal ?? c?.minOrder ?? 0) + '"></div>' +
    '<label class="rating-opt"><input type="checkbox" name="freeDelivery"' + (c?.freeDelivery ? " checked" : "") + "> 🚚 Free delivery</label>" +
    '<label class="rating-opt"><input type="checkbox" name="active"' + (c?.active !== false ? " checked" : "") + "> ✅ Active</label>" +
    '</div><div style="display:flex;gap:.7rem;justify-content:flex-end;margin-top:1.2rem">' +
    '<button type="button" class="btn btn-ghost" data-cancel>Cancel</button>' +
    '<button type="submit" class="btn btn-primary">' + (isEdit ? "Save Changes" : "Create Coupon") + "</button></div></form>");
  body.querySelector("[data-cancel]").onclick = closeModal;
  body.querySelector("#coupon-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = { code: fd.get("code").trim().toUpperCase(), type: fd.get("type"),
      value: Number(fd.get("value")), minSubtotal: Number(fd.get("minSubtotal") || 0),
      freeDelivery: fd.get("freeDelivery") === "on", active: fd.get("active") === "on" };
    const btn = e.target.querySelector('[type="submit"]'); setLoading(btn, true, "Saving…");
    try {
      if (isEdit) await api.updateCoupon(c.id ?? c.code, payload); else await api.createCoupon(payload);
      closeModal(); toast(isEdit ? "Coupon updated ✅" : "Coupon created 🎟️"); onSaved?.();
    } catch (err) { toast(err.message, "error"); setLoading(btn, false); }
  };
}

async function renderInventory(body) {
  const [{ items }, stats] = await Promise.all([
    api.products({ limit: 100, sort: "newest" }).then(productList),
    api.dashboard().catch(() => null),
  ]);
  const low = (stats?.lowStock?.length ? stats.lowStock : items.filter((p) => Number(p.stock) <= 5))
    .slice().sort((a, b) => a.stock - b.stock);
  const out = items.filter((p) => Number(p.stock) <= 0);
  body.innerHTML = "<h2>⚠️ Inventory &amp; Stock Alerts</h2>" +
    '<div class="stat-grid mt"><div class="stat-card"><div class="icon">📦</div><div class="value">' + items.length +
      '</div><div class="label">Products tracked</div></div>' +
      '<div class="stat-card"><div class="icon">⚠️</div><div class="value">' + low.length + '</div><div class="label">Low stock (≤5)</div></div>' +
      '<div class="stat-card"><div class="icon">❌</div><div class="value">' + out.length + '</div><div class="label">Out of stock</div></div></div>' +
    (low.length ? low.map((p) =>
      '<div class="alert-row"><span>' + esc(p.emoji || "📦") + " <b>" + esc(p.name) + "</b> — " + esc(p.category || "") + "</span>" +
      '<span style="display:flex;gap:.6rem;align-items:center"><span class="badge ' + (Number(p.stock) <= 0 ? "badge-red" : "badge-amber") + '">' +
      (Number(p.stock) <= 0 ? "OUT OF STOCK" : p.stock + " left") + '</span>' +
      '<a class="btn btn-ghost btn-sm" href="#/product/' + esc(p.id) + '">View</a></span></div>').join("")
      : emptyState("✅", "Stock shob thik ache!", "Kono ponner stock kom nei."));
}
