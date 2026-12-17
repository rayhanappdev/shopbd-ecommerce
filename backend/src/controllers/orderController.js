const svc = require("../services/orderService");
const { ok } = require("../utils/response");
module.exports = {
  create: (ctx) => ok(ctx.res, svc.checkout(ctx, ctx.body), 201),
  list: (ctx) => { const items = svc.listOrders(ctx, ctx.query); return ok(ctx.res, { items, orders: items, total: items.length }); },
  get: (ctx) => ok(ctx.res, svc.getOrder(ctx, ctx.params.id)),
  setStatus: (ctx) => ok(ctx.res, svc.setStatus(ctx.params.id, ctx.body.status)),
  cancel: (ctx) => ok(ctx.res, svc.cancelOrder(ctx, ctx.params.id)),
};
