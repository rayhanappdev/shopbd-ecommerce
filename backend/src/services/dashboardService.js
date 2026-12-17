const orderModel = require("../models/orderModel");
const productModel = require("../models/productModel");
const userModel = require("../models/userModel");
const productService = require("./productService");
function stats() {
  const orders = orderModel.all();
  const valid = orders.filter((o) => o.status !== "cancelled");
  const revenue = valid.reduce((s, o) => s + o.total, 0);
  const days = [];
  for (let d = 13; d >= 0; d--) {
    const date = new Date(Date.now() - d * 86400000);
    const key = date.toISOString().slice(0, 10);
    const dayOrders = valid.filter((o) => o.createdAt.slice(0, 10) === key);
    days.push({ date: key, label: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), revenue: dayOrders.reduce((s, o) => s + o.total, 0), orders: dayOrders.length });
  }
  const byCategory = {};
  for (const o of valid) for (const item of o.items) {
    const p = productModel.byId(item.productId);
    const cat = p ? p.category : "other";
    byCategory[cat] = (byCategory[cat] || 0) + item.subtotal;
  }
  const statusCounts = {};
  for (const o of orders) statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
  return {
    revenue, totalRevenue: revenue,
    ordersCount: orders.length, totalOrders: orders.length,
    avgOrderValue: valid.length ? Math.round(revenue / valid.length) : 0,
    productsCount: productModel.all().length,
    customersCount: userModel.all().filter((u) => u.role === "customer").length,
    topProducts: [...productModel.all()].sort((a, b) => b.sold - a.sold).slice(0, 5),
    lowStock: productService.lowStock(),
    salesLast14Days: days,
    salesByCategory: Object.entries(byCategory).map(([category, value]) => ({ category, revenue: value, value })).sort((a, b) => b.revenue - a.revenue),
    recentOrders: [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 8),
    statusCounts,
  };
}
module.exports = { stats };
