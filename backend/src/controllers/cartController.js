const svc = require("../services/cartService");
const { ok } = require("../utils/response");
module.exports = {
  get: (ctx) => ok(ctx.res, svc.getCart(ctx)),
  add: (ctx) => ok(ctx.res, svc.addItem(ctx, ctx.body.productId || ctx.body.id, ctx.body.quantity ?? 1), 201),
  update: (ctx) => ok(ctx.res, svc.updateItem(ctx, ctx.params.productId || ctx.body.productId, ctx.body.quantity)),
  remove: (ctx) => ok(ctx.res, svc.removeItem(ctx, ctx.params.productId || ctx.body.productId || ctx.query.productId)),
  clear: (ctx) => ok(ctx.res, svc.clearCart(ctx)),
};
