const { store } = require("../data/store");
module.exports = {
  all: () => store.coupons,
  byId: (id) => store.coupons.find((c) => c.id === id),
  byCode: (code) => store.coupons.find((c) => c.code === String(code || "").trim().toUpperCase()),
  insert: (c) => { store.coupons.push(c); return c; },
  remove: (id) => { const i = store.coupons.findIndex((c) => c.id === id); if (i >= 0) store.coupons.splice(i, 1); return i >= 0; },
};
