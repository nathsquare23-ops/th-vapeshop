(function (global) {
  "use strict";

  let overlay = null;
  let returnFocusTarget = null;
  let currentOrderId = "";
  let onComplete = null;
  let toastTimer = 0;

  const escapeHtml = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  };
  const formatMoney = function (value) {
    return "₱" + Number(value || 0).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };
  const statusClass = function (status) {
    return String(status || "In-Process").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  };

  function showError(message) {
    let toast = document.querySelector(".order-details-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "order-details-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(function () {
      toast.classList.remove("show");
    }, 3000);
  }

  function updateScrollState() {
    if (!overlay || !overlay.classList.contains("show")) return;
    const body = overlay.querySelector(".details-modal-body");
    const content = overlay.querySelector(".details-modal-content");
    if (!body || !content) return;
    content.classList.toggle("is-scrollable", body.scrollHeight > body.clientHeight + 1);
  }

  function initialize() {
    if (overlay) return;
    document.body.insertAdjacentHTML("beforeend",
      '<div class="modal-overlay" id="detailsModal" role="presentation" aria-hidden="true">' +
        '<div class="modal details-modal" role="dialog" aria-modal="true" aria-labelledby="detailsModalTitle">' +
          '<div class="modal-header">' +
            '<div><h2 id="detailsModalTitle">Order Details</h2><p>Transaction information</p></div>' +
            '<div class="details-header-meta">' +
              '<span class="details-order-id" id="detailsOrderId"></span>' +
              '<span class="order-status" id="detailsStatus"></span>' +
            '</div>' +
            '<button class="close-modal" id="closeDetailsButton" type="button" aria-label="Close order details">&times;</button>' +
          '</div>' +
          '<div class="details-modal-content" id="orderDetailsContent"></div>' +
        '</div>' +
      '</div>');
    overlay = document.getElementById("detailsModal");

    overlay.addEventListener("click", function (event) {
      if (event.target === overlay || event.target.closest(".close-modal, [data-close-modal]")) {
        close();
        return;
      }
      const completeButton = event.target.closest('[data-action="complete"]');
      if (completeButton && onComplete) {
        onComplete(completeButton.getAttribute("data-id"), returnFocusTarget);
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && overlay.classList.contains("show")) close();
    });
    global.addEventListener("resize", updateScrollState);
  }

  function findReplacementFocusTarget() {
    const buttons = Array.from(document.querySelectorAll('button[data-action="view"], button[data-action="details"]'));
    const matchingButton = buttons.find(function (button) {
      return String(button.getAttribute("data-id")) === String(currentOrderId);
    });
    return matchingButton || document.querySelector(".category-tab.active") ||
      document.getElementById("sortButton") || document.getElementById("viewAllOrdersButton");
  }

  function close() {
    if (!overlay || !overlay.classList.contains("show")) return;
    overlay.classList.remove("show");
    overlay.setAttribute("aria-hidden", "true");
    const focusTarget = returnFocusTarget && returnFocusTarget.isConnected
      ? returnFocusTarget
      : findReplacementFocusTarget();
    if (focusTarget && typeof focusTarget.focus === "function") focusTarget.focus();
    returnFocusTarget = null;
    currentOrderId = "";
    onComplete = null;
  }

  function open(order, trigger, completeHandler) {
    initialize();
    if (!order || order.id == null) {
      close();
      showError("This order could not be found.");
      return false;
    }

    currentOrderId = String(order.id);
    returnFocusTarget = trigger || document.activeElement;
    onComplete = typeof completeHandler === "function" ? completeHandler : null;
    const status = String(order.status || "In-Process");
    const orderDate = new Date(order.createdAt);
    const dateText = Number.isNaN(orderDate.getTime())
      ? "—"
      : orderDate.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
    const timeText = Number.isNaN(orderDate.getTime())
      ? "—"
      : orderDate.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
    const items = Array.isArray(order.items) ? order.items : [];
    const total = Number.isFinite(Number(order.total))
      ? Number(order.total)
      : items.reduce(function (sum, item) {
        return sum + Number(item.quantity || 0) * Number(item.unitPrice || 0);
      }, 0);

    document.getElementById("detailsOrderId").textContent =
      "#" + global.Store.formatOrderId(order.id).replace(/^#/, "");
    const statusBadge = document.getElementById("detailsStatus");
    statusBadge.textContent = status;
    statusBadge.className = "order-status " + statusClass(status);

    document.getElementById("orderDetailsContent").innerHTML =
      '<div class="details-modal-body">' +
        '<div class="details-info-grid">' +
          '<div class="details-info-item"><span class="details-label">Customer</span><strong class="details-value">' +
            escapeHtml(order.customer || "—") + '</strong></div>' +
          '<div class="details-info-item"><span class="details-label">Date</span><strong class="details-value">' +
            escapeHtml(dateText) + ' · ' + escapeHtml(timeText) + '</strong></div>' +
          '<div class="details-info-item"><span class="details-label">Payment</span><span class="details-payment">' +
            escapeHtml(order.payment || "—") + '</span></div>' +
        '</div>' +
        '<div class="details-products"><div class="details-items-heading"><span>Qty</span><span>Item</span><span>Price</span></div>' +
          '<div class="details-items">' + (items.length ? items.map(function (item) {
            return '<div class="details-item"><span>' + escapeHtml(item.quantity) +
              '</span><span class="details-item-name">' + escapeHtml(item.name) +
              '</span><span class="details-item-price">' +
              formatMoney(Number(item.unitPrice || 0) * Number(item.quantity || 0)) + '</span></div>';
          }).join("") : '<div class="details-empty-items">No items recorded.</div>') +
          '</div></div>' +
      '</div>' +
      '<div class="details-modal-bottom">' +
        '<div class="details-total"><span>Total</span><strong>' + formatMoney(total) + '</strong></div>' +
        '<div class="modal-footer details-modal-footer">' +
          '<button class="cancel-button" type="button" data-close-modal>Close</button>' +
          (status.toLowerCase() === "in-process" ?
            '<button class="complete-button" type="button" data-action="complete" data-id="' +
              escapeHtml(order.id) + '">Complete Order</button>' : "") +
        '</div>' +
      '</div>';

    overlay.setAttribute("aria-hidden", "false");
    overlay.classList.add("show");
    const detailsBody = overlay.querySelector(".details-modal-body");
    if (detailsBody) detailsBody.scrollTop = 0;
    global.requestAnimationFrame(updateScrollState);
    document.getElementById("closeDetailsButton").focus();
    return true;
  }

  global.OrderDetailsModal = {
    open: open,
    close: close
  };
}(window));
