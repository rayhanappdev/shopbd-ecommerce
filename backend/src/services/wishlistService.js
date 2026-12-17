const { store } = require("../data/store");
const productModel = require("../models/productModel");
const { notFound, badRequest } = require("../utils/httpError");
const { cartKey } = require("./cartService");
function list(ctx) {
  const ids = store.wishlists[cartKey(ctx)] || [];
  const items = ids.map((id) => productModel.byId(id)).filter(Boolean);
  return { items, productIds: ids, count: items.length };
}
function add(ctx, productId) {
  if (!productId) throw badRequest("productId is required");
  const product = productModel.byId(productId);
  if (!product) throw notFound("Product not found");
  const key = cartKey(ctx);
  if (!store.wishlists[key]) store.wishlists[key] = [];
  if (!store.wishlists[key].includes(product.id)) store.wishlists[key].push(product.id);
  return list(ctx);
}
function toggle(ctx, productId) {
  const key = cartKey(ctx);
  if ((store.wishlists[key] || []).includes(productId)) return remove(ctx, productId);
  return add(ctx, productId);
}
function remove(ctx, productId) {
  const key = cartKey(ctx);
  store.wishlists[key] = (store.wishlists[key] || []).filter((id) => id !== productId);
  return list(ctx);
}
module.exports = { list, add, toggle, remove };
