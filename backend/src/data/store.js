const store = {
  categories: [], products: [], users: [], orders: [], coupons: [], reviews: [],
  carts: {}, wishlists: {}, orderSeq: 0,
};
function resetStore() {
  store.categories = []; store.products = []; store.users = []; store.orders = [];
  store.coupons = []; store.reviews = []; store.carts = {}; store.wishlists = {}; store.orderSeq = 0;
}
module.exports = { store, resetStore };
