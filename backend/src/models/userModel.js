const { store } = require("../data/store");
const sanitize = (u) => u && ({ id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone || "", address: u.address || "", district: u.district || "", createdAt: u.createdAt });
module.exports = {
  all: () => store.users,
  byId: (id) => store.users.find((u) => u.id === id),
  byEmail: (email) => store.users.find((u) => u.email.toLowerCase() === String(email || "").toLowerCase()),
  insert: (u) => { store.users.push(u); return u; },
  sanitize,
};
