const roundMoney = (n) => Math.round(Number(n) || 0);
function formatBDT(n) {
  return "৳" + roundMoney(n).toLocaleString("en-IN");
}
module.exports = { roundMoney, formatBDT };
