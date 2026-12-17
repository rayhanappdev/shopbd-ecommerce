const orderModel = require("../models/orderModel");
const productModel = require("../models/productModel");
const cartService = require("./cartService");
const couponService = require("./couponService");
const { DELIVERY, PAYMENT_METHODS, STATUS_FLOW } = require("../config/constants");
const { badRequest, notFound, forbidden } = require("../utils/httpError");
const { requireFields, assertPhone, assertPositiveInt } = require("../utils/validators");
const { nextId, orderNumber } = require("../utils/id");

function deliveryCharge(subtotal, district, freeDelivery) {
  if (freeDelivery || subtotal >= DELIVERY.freeThreshold) return 0;
  return String(district || "").trim().toLowerCase() === "dhaka" ? DELIVERY.dhaka : DELIVERY.outside;
}
function checkout(ctx, data) {
  const customer = data.customer || data;
  requireFields(customer, ["name", "phone", "address", "district"]);
  assertPhone(customer.phone);
  const paymentMethod = data.paymentMethod || "COD";
  if (!PAYMENT_METHODS.includes(paymentMethod)) throw badRequest("paymentMethod must be one of: " + PAYMENT_METHODS.join(", "));
  let requested = Array.isArray(data.items) && data.items.length ? data.items : null;
  if (!requested) requested = cartService.getCart(ctx).items.map((i) => ({ productId: i.productId, quantity: i.quantity }));
  if (!requested.length) throw badRequest("Cart is empty — add items before checkout");
  // Validate everything before mutating stock.
  const lines = requested.map((line) => {
    const productId = line.productId || line.id;
    const quantity = Number(line.quantity ?? line.qty ?? 1);
    assertPositiveInt(quantity, "quantity");
    const product = productModel.byId(productId);
    if (!product) throw notFound("Product not found: " + productId);
    if (quantity > product.stock) throw badRequest("Insufficient stock for " + product.name + " (available: " + product.stock + ")");
    return { product, quantity };
  });
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.quantity, 0);
  let discount = 0, freeDelivery = false, couponCode = null, coupon = null;
  if (data.couponCode) {
    const result = couponService.evaluate(data.couponCode, subtotal);
    discount = result.discount; freeDelivery = result.freeDelivery;
    coupon = result.coupon; couponCode = coupon.code;
  }
  const charge = deliveryCharge(subtotal, customer.district, freeDelivery);
  for (const l of lines) { l.product.stock -= l.quantity; l.product.sold += l.quantity; }
  if (coupon) coupon.usedCount += 1;
  const seq = orderModel.nextSeq();
  const order = {
    id: nextId("ord"), orderNumber: orderNumber(seq),
    userId: ctx.user ? ctx.user.id : null,
    customer: { name: customer.name, phone: customer.phone, address: customer.address, district: customer.district },
    items: lines.map((l) => ({ productId: l.product.id, name: l.product.name, emoji: l.product.emoji, price: l.product.price, quantity: l.quantity, subtotal: l.product.price * l.quantity })),
    subtotal, discount, couponCode, deliveryCharge: charge,
    total: subtotal - discount + charge,
    paymentMethod, status: "pending",
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
  orderModel.insert(order);
  cartService.clearCart(ctx);
  return order;
}
function listOrders(ctx, query = {}) {
  let orders = [...orderModel.all()];
  if (!ctx.user || ctx.user.role !== "admin") {
    if (!ctx.user) return [];
    orders = orders.filter((o) => o.userId === ctx.user.id);
  }
  if (query.status) orders = orders.filter((o) => o.status === query.status);
  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return orders;
}
function getOrder(ctx, id) {
  const order = orderModel.byId(id);
  if (!order) throw notFound("Order not found");
  if (ctx.user && ctx.user.role !== "admin" && order.userId !== ctx.user.id) throw forbidden("This order belongs to another customer");
  return order;
}
function restock(order) {
  for (const item of order.items) {
    const p = productModel.byId(item.productId);
    if (p) { p.stock += item.quantity; p.sold = Math.max(0, p.sold - item.quantity); }
  }
}
function setStatus(id, status) {
  const order = orderModel.byId(id);
  if (!order) throw notFound("Order not found");
  if (!STATUS_FLOW[order.status]) throw badRequest("Unknown current status");
  if (!STATUS_FLOW[order.status].includes(status))
    throw badRequest("Invalid status transition: " + order.status + " → " + status + ". Allowed: " + (STATUS_FLOW[order.status].join(", ") || "none"));
  if (status === "cancelled") restock(order);
  order.status = status;
  order.updatedAt = new Date().toISOString();
  return order;
}
function cancelOrder(ctx, id) {
  const order = getOrder(ctx, id);
  return setStatus(order.id, "cancelled");
}
module.exports = { checkout, listOrders, getOrder, setStatus, cancelOrder, deliveryCharge };
