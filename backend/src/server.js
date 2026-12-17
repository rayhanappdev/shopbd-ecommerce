const { createApp } = require("./app");
const { seedStore } = require("./data/seed");
const env = require("./config/env");
seedStore();
const server = createApp();
server.listen(env.port, () => {
  console.log("ShopBD backend listening on http://localhost:" + env.port);
  console.log("Health: http://localhost:" + env.port + "/api/health");
});
module.exports = server;
