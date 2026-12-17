const svc = require("../services/wishlistService");
const { ok } = require("../utils/response");
module.exports = {
  list: (ctx) => ok(ctx.res, svc.list(ctx)),
  add: (ctx) => ok(ctx.res, ctx.body.toggle ? svc.toggle(ctx, ctx.body.productId) : svc.add(ctx, ctx.body.productId), 201),
  remove: (ctx) => ok(ctx.res, svc.remove(ctx, ctx.params.productId || ctx.body.productId || ctx.query.productId)),
};
