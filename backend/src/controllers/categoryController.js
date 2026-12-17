const svc = require("../services/productService");
const { ok } = require("../utils/response");
module.exports = { list: (ctx) => ok(ctx.res, { items: svc.listCategories() }) };
