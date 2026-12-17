const { store } = require("../data/store");
const productModel = require("../models/productModel");
const { notFound, badRequest } = require("../utils/httpError");
const { assertPositiveInt } = require("../utils/validators");

const cartKey = (ctx) => (ctx.user ? "user:" + ctx.user.id : "session:" + (ctx.sessionId || "guest"));
function rawCart(key) {
  if (!store.carts[key]) store.carts[key] = { key, items: [] };
  return store.carts[key];
}
function present(cart) {
  const items = cart.items.map((i) => {
    const p = productModel.byId(i.productId);
    const price = p ? p.price : i.price;
    return { productId: i.productId, name: p ? p.name : i.name, emoji: p ? p.emoji : i.emoji, gradient: p ? p.gradient : [], price, quantity: i.quantity, stock: p ? p.stock : 0, subtotal: price * i.quantity };
  }).filter((i) => i.name);
  return { id: cart.key, items, subtotal: items.reduce((s, i) => s + i.subtotal, 0), itemCount: items.reduce((s, i) => s + i.quantity, 0) };
}
const getCart = (ctx) => present(rawCart(cartKey(ctx)));
function addItem(ctx, productId, quantity = 1) {
  if (!productId) throw badRequest("productId is required");
  assertPositiveInt(quantity, "quantity");
  const product = productModel.byId(productId);
  if (!product) throw notFound("Product not found");
  const cart = rawCart(cartKey(ctx));
  const existing = cart.items.find((i) => i.productId === product.id);
  const next = (existing ? existing.quantity : 0) + Number(quantity);
  if (next > product.stock) throw badRequest("Only " + product.stock + " unit(s) of " + product.name + " in stock");
  if (existing) existing.quantity = next;
  else cart.items.push({ productId: product.id, name: product.name, emoji: product.emoji, price: product.price, quantity: Number(quantity) });
  return present(cart);
}
function updateItem(ctx, productId, quantity) {
  const cart = rawCart(cartKey(ctx));
  const item = cart.items.find((i) => i.productId === productId);
  if (!item) throw notFound("Item not in cart");
  if (Number(quantity) <= 0) { cart.items = cart.items.filter((i) => i.productId !== productId); return present(cart); }
  assertPositiveInt(quantity, "quantity");
  const product = productModel.byId(productId);
  if (product && Number(quantity) > product.stock) throw badRequest("Only " + product.stock + " unit(s) in stock");
  item.quantity = Number(quantity);
  return present(cart);
}
function removeItem(ctx, productId) {
  const cart = rawCart(cartKey(ctx));
  cart.items = cart.items.filter((i) => i.productId !== productId);
  return present(cart);
}
function clearCart(ctx) { store.carts[cartKey(ctx)] = { key: cartKey(ctx), items: [] }; return present(store.carts[cartKey(ctx)]); }
module.exports = { cartKey, getCart, addItem, updateItem, removeItem, clearCart };
