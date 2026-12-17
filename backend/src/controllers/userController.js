const svc = require("../services/authService");
const { ok } = require("../utils/response");
module.exports = { list: (ctx) => { const items = svc.listCustomers(); return ok(ctx.res, { items, users: items, total: items.length }); } };
