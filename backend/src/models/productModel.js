const { store } = require("../data/store");
module.exports = {
  all: () => store.products,
  byId: (id) => store.products.find((p) => p.id === id || p.slug === id),
  insert: (p) => { store.products.unshift(p); return p; },
  remove: (id) => { const i = store.products.findIndex((p) => p.id === id); if (i >= 0) store.products.splice(i, 1); return i >= 0; },
  categories: () => store.categories,
  categoryBySlug: (slug) => store.categories.find((c) => c.slug === slug || c.id === slug),
};
