const product = require("../controllers/productController");
const category = require("../controllers/categoryController");
const cart = require("../controllers/cartController");
const order = require("../controllers/orderController");
const auth = require("../controllers/authController");
const coupon = require("../controllers/couponController");
const wishlist = require("../controllers/wishlistController");
const review = require("../controllers/reviewController");
const dashboard = require("../controllers/dashboardController");
const user = require("../controllers/userController");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { ok } = require("../utils/response");

// guard: "auth" | "admin" | undefined (public; user attached when token present)
const routes = [
  ["GET", "/api/health", (ctx) => ok(ctx.res, { status: "ok", service: "shopbd-backend", time: new Date().toISOString() })],
  ["GET", "/api/products", product.list],
  ["GET", "/api/products/:id", product.get],
  ["POST", "/api/products", product.create, "admin"],
  ["PUT", "/api/products/:id", product.update, "admin"],
  ["DELETE", "/api/products/:id", product.remove, "admin"],
  ["GET", "/api/categories", category.list],
  ["POST", "/api/auth/register", auth.register],
  ["POST", "/api/auth/login", auth.login],
  ["GET", "/api/auth/me", auth.me, "auth"],
  ["PUT", "/api/auth/me", auth.updateMe, "auth"],
  ["GET", "/api/cart", cart.get],
  ["POST", "/api/cart", cart.add],
  ["POST", "/api/cart/items", cart.add],
  ["PUT", "/api/cart", cart.update],
  ["PUT", "/api/cart/items/:productId", cart.update],
  ["DELETE", "/api/cart", cart.clear],
  ["DELETE", "/api/cart/items/:productId", cart.remove],
  ["POST", "/api/orders", order.create],
  ["GET", "/api/orders", order.list, "auth"],
  ["GET", "/api/orders/:id", order.get, "auth"],
  ["PATCH", "/api/orders/:id/status", order.setStatus, "admin"],
  ["POST", "/api/orders/:id/cancel", order.cancel, "auth"],
  ["GET", "/api/coupons", coupon.list, "admin"],
  ["POST", "/api/coupons/validate", coupon.validate],
  ["POST", "/api/coupons", coupon.create, "admin"],
  ["PUT", "/api/coupons/:id", coupon.update, "admin"],
  ["DELETE", "/api/coupons/:id", coupon.remove, "admin"],
  ["GET", "/api/wishlist", wishlist.list],
  ["POST", "/api/wishlist", wishlist.add],
  ["DELETE", "/api/wishlist/:productId", wishlist.remove],
  ["DELETE", "/api/wishlist", wishlist.remove],
  ["POST", "/api/products/:id/reviews", review.create, "auth"],
  ["GET", "/api/products/:id/reviews", review.list],
  ["GET", "/api/dashboard/stats", dashboard.stats, "admin"],
  ["GET", "/api/users", user.list, "admin"],
  ["GET", "/api/inventory/low-stock", product.lowStock, "admin"],
].map(([method, pattern, handler, guard]) => ({
  method, pattern, handler, guard,
  keys: [],
  regex: new RegExp("^" + pattern.replace(/:[^/]+/g, (m) => { return "([^/]+)"; }) + "$"),
  paramNames: (pattern.match(/:[^/]+/g) || []).map((m) => m.slice(1)),
}));

function match(method, pathname) {
  for (const route of routes) {
    if (route.method !== method) continue;
    const m = route.regex.exec(pathname);
    if (!m) continue;
    const params = {};
    route.paramNames.forEach((name, i) => { params[name] = decodeURIComponent(m[i + 1]); });
    return { route, params };
  }
  return null;
}
async function dispatch(ctx) {
  const found = match(ctx.req.method, ctx.pathname);
  if (!found) return false;
  ctx.params = found.params;
  if (found.route.guard === "auth") requireAuth(ctx);
  if (found.route.guard === "admin") requireAdmin(ctx);
  await found.route.handler(ctx);
  return true;
}
module.exports = { routes, match, dispatch };
