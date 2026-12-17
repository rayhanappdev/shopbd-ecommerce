const crypto = require("crypto");
let counter = 1000;
const nextId = (prefix) => prefix + "_" + (++counter).toString(36) + crypto.randomBytes(3).toString("hex");
const orderNumber = (seq) => "SBD-" + String(10000 + seq);
const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
module.exports = { nextId, orderNumber, slugify };
