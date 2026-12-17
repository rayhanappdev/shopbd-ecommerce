// Tiny canvas charts (bar / line / donut) — no external library.
const COLORS = ["#059669", "#0d9488", "#f59e0b", "#0284c7", "#dc2626", "#7c3aed", "#db2777", "#65a30d"];
function setup(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 520, h = canvas.clientHeight || 240;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext("2d"); ctx.scale(dpr, dpr);
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  return { ctx, w, h, text: dark ? "#9db4aa" : "#5b6f67", grid: dark ? "#24382f" : "#e3ede8" };
}
const short = (n) => n >= 100000 ? (n / 100000).toFixed(1) + "L" : n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(Math.round(n));
function axes(ctx, w, h, max, text, grid) {
  const padL = 46, padB = 30, padT = 12, iw = w - padL - 12, ih = h - padT - padB;
  ctx.font = "11px sans-serif"; ctx.fillStyle = text; ctx.strokeStyle = grid;
  for (let i = 0; i <= 4; i++) {
    const y = padT + ih - (ih * i) / 4;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + iw, y); ctx.stroke();
    ctx.textAlign = "right"; ctx.fillText(short((max * i) / 4), padL - 6, y + 4);
  }
  return { padL, padT, iw, ih };
}
export function barChart(canvas, data, { labelKey = "date", valueKey = "total" } = {}) {
  if (!canvas) return;
  const { ctx, w, h, text, grid } = setup(canvas);
  if (!data?.length) { ctx.fillStyle = text; ctx.textAlign = "center"; ctx.fillText("No data yet", w / 2, h / 2); return; }
  const max = Math.max(...data.map((d) => Number(d[valueKey]) || 0), 1) * 1.15;
  const { padL, padT, iw, ih } = axes(ctx, w, h, max, text, grid);
  const slot = iw / data.length, bw = Math.min(42, slot * 0.62);
  data.forEach((d, i) => {
    const v = Number(d[valueKey]) || 0, bh = (v / max) * ih;
    const x = padL + slot * i + (slot - bw) / 2, y = padT + ih - bh;
    const grad = ctx.createLinearGradient(0, y, 0, padT + ih);
    grad.addColorStop(0, "#10b981"); grad.addColorStop(1, "#0d9488");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(x, y, bw, Math.max(bh, 2), 5); ctx.fill();
    ctx.fillStyle = text; ctx.textAlign = "center"; ctx.font = "10.5px sans-serif";
    ctx.fillText(String(d[labelKey] ?? "").slice(5) || String(d[labelKey] ?? ""), x + bw / 2, h - 10);
  });
}
export function lineChart(canvas, data, { labelKey = "date", valueKey = "total" } = {}) {
  if (!canvas) return;
  const { ctx, w, h, text, grid } = setup(canvas);
  if (!data?.length) { ctx.fillStyle = text; ctx.textAlign = "center"; ctx.fillText("No data yet", w / 2, h / 2); return; }
  const max = Math.max(...data.map((d) => Number(d[valueKey]) || 0), 1) * 1.15;
  const { padL, padT, iw, ih } = axes(ctx, w, h, max, text, grid);
  const pts = data.map((d, i) => [padL + (data.length === 1 ? iw / 2 : (iw * i) / (data.length - 1)), padT + ih - ((Number(d[valueKey]) || 0) / max) * ih]);
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.lineTo(pts[pts.length - 1][0], padT + ih); ctx.lineTo(pts[0][0], padT + ih); ctx.closePath();
  ctx.fillStyle = "rgba(16,185,129,.16)"; ctx.fill();
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = "#059669"; ctx.lineWidth = 2.6; ctx.stroke();
  pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fillStyle = "#059669"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.stroke(); });
  ctx.fillStyle = text; ctx.font = "10.5px sans-serif"; ctx.textAlign = "center";
  data.forEach((d, i) => { if (data.length <= 8 || i % 2 === 0) ctx.fillText(String(d[labelKey] ?? "").slice(5), pts[i][0], h - 10); });
}
export function donutChart(canvas, data, { labelKey = "category", valueKey = "total" } = {}) {
  if (!canvas) return;
  const { ctx, w, h, text } = setup(canvas);
  const rows = (data || []).filter((d) => Number(d[valueKey]) > 0);
  if (!rows.length) { ctx.fillStyle = text; ctx.textAlign = "center"; ctx.fillText("No data yet", w / 2, h / 2); return; }
  const total = rows.reduce((s, d) => s + Number(d[valueKey]), 0);
  const cx = Math.min(w * 0.36, 150), cy = h / 2, r = Math.min(h, w) * 0.36;
  let angle = -Math.PI / 2;
  rows.forEach((d, i) => {
    const sweep = (Number(d[valueKey]) / total) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, angle, angle + sweep); ctx.closePath();
    ctx.fillStyle = COLORS[i % COLORS.length]; ctx.fill(); angle += sweep;
  });
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue("--surface") || "#fff"; ctx.fill();
  ctx.fillStyle = text; ctx.textAlign = "center"; ctx.font = "bold 13px sans-serif";
  ctx.fillText("৳" + short(total), cx, cy + 4);
  ctx.textAlign = "left"; ctx.font = "12px sans-serif";
  rows.slice(0, 7).forEach((d, i) => {
    const y = cy - (rows.length * 21) / 2 + i * 21 + 12, x = cx + r + 26;
    ctx.fillStyle = COLORS[i % COLORS.length]; ctx.fillRect(x, y - 10, 12, 12);
    ctx.fillStyle = text;
    ctx.fillText(String(d[labelKey]) + " (" + Math.round((Number(d[valueKey]) / total) * 100) + "%)", x + 18, y);
  });
}
