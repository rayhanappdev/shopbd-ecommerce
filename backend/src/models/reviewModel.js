const { store } = require("../data/store");
module.exports = {
  all: () => store.reviews,
  forProduct: (productId) => store.reviews.filter((r) => r.productId === productId),
  insert: (r) => { store.reviews.unshift(r); return r; },
};
