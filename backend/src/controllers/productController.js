const svc = require("../services/productService");
const { ok } = require("../utils/response");
module.exports = {
  list: (ctx) => ok(ctx.res, svc.listProducts(ctx.query)),
  get: (ctx) => ok(ctx.res, svc.getProduct(ctx.params.id)),
  create: (ctx) => ok(ctx.res, svc.createProduct(ctx.body), 201),
  update: (ctx) => ok(ctx.res, svc.updateProduct(ctx.params.id, ctx.body)),
  remove: (ctx) => ok(ctx.res, svc.deleteProduct(ctx.params.id)),
  lowStock: (ctx) => ok(ctx.res, { items: svc.lowStock(ctx.query.threshold ? Number(ctx.query.threshold) : undefined) }),
};
