const { store } = require("../data/store");
module.exports = {
  all: () => store.orders,
  byId: (id) => store.orders.find((o) => o.id === id || o.orderNumber === id),
  insert: (o) => { store.orders.unshift(o); return o; },
  nextSeq: () => ++store.orderSeq,
};
