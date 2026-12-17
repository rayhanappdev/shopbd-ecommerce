import { esc } from "../utils.js";
export function openModal(title, bodyHtml, { wide = false } = {}) {
  const root = document.getElementById("modal-root");
  root.innerHTML =
    '<div class="modal-overlay" data-modal-overlay><div class="modal-box' + (wide ? " wide" : "") + '" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><h3>' + esc(title) + '</h3><button class="modal-close" data-modal-close aria-label="Close">✕</button></div>' +
    '<div class="modal-body">' + bodyHtml + "</div></div></div>";
  const overlay = root.querySelector("[data-modal-overlay]");
  overlay.addEventListener("click", (e) => { if (e.target === overlay || e.target.closest("[data-modal-close]")) closeModal(); });
  document.addEventListener("keydown", escClose);
  return root.querySelector(".modal-body");
}
function escClose(e) { if (e.key === "Escape") closeModal(); }
export function closeModal() {
  document.getElementById("modal-root").innerHTML = "";
  document.removeEventListener("keydown", escClose);
}
export function confirmModal(title, message, confirmText = "Confirm") {
  return new Promise((resolve) => {
    const body = openModal(title,
      '<p class="muted mb">' + esc(message) + '</p><div style="display:flex;gap:.7rem;justify-content:flex-end">' +
      '<button class="btn btn-ghost" data-no>Cancel</button><button class="btn btn-danger" data-yes>' + esc(confirmText) + "</button></div>");
    body.querySelector("[data-no]").onclick = () => { closeModal(); resolve(false); };
    body.querySelector("[data-yes]").onclick = () => { closeModal(); resolve(true); };
  });
}
