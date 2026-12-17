const userModel = require("../models/userModel");
const { hashPassword, verifyPassword } = require("../utils/password");
const token = require("../utils/token");
const { badRequest, unauthorized, conflict, notFound } = require("../utils/httpError");
const { requireFields, assertEmail, assertPassword } = require("../utils/validators");
const { nextId } = require("../utils/id");

function issue(user) { return { token: token.sign({ sub: user.id, email: user.email, role: user.role }), user: userModel.sanitize(user) }; }
function register(data) {
  requireFields(data, ["name", "email", "password"]);
  assertEmail(data.email); assertPassword(data.password);
  if (userModel.byEmail(data.email)) throw conflict("An account with this email already exists");
  const user = {
    id: nextId("u"), name: String(data.name).trim(), email: String(data.email).trim().toLowerCase(),
    passwordHash: hashPassword(data.password), role: "customer",
    phone: data.phone || "", address: data.address || "", district: data.district || "",
    createdAt: new Date().toISOString(),
  };
  userModel.insert(user);
  return issue(user);
}
function login(data) {
  requireFields(data, ["email", "password"]);
  const user = userModel.byEmail(data.email);
  if (!user || !verifyPassword(data.password, user.passwordHash)) throw unauthorized("Invalid email or password");
  return issue(user);
}
function updateProfile(userId, data) {
  const user = userModel.byId(userId);
  if (!user) throw notFound("User not found");
  for (const f of ["name", "phone", "address", "district"]) if (data[f] !== undefined) user[f] = data[f];
  if (data.password) { assertPassword(data.password); user.passwordHash = hashPassword(data.password); }
  return userModel.sanitize(user);
}
const listCustomers = () => userModel.all().filter((u) => u.role === "customer").map(userModel.sanitize);
module.exports = { register, login, updateProfile, listCustomers };
