(function () {
  "use strict";

  const ordersGrid = document.getElementById("ordersGrid");
  const categoryTabs = Array.from(document.querySelectorAll(".category-tab"));
  const escapeHtml = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  };
  const formatMoney = function (value) {
    return "₱" + Number(value || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const formatDate = function (value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
  };
  const formatTime = function (value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
  };
  const getTotal = function (order) {
    if (Number.isFinite(Number(order.total))) return Number(order.total);
    const items = Array.isArray(order.items) ? order.items : [];
    return items.reduce(function (sum, item) {
      return sum + Number(item.quantity || 0) * Number(item.unitPrice || 0);
    }, 0);
  };
  let activeFilter = "all";

  function renderOrders() {
    const orders = Store.getOrders().slice().sort(function (left, right) {
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    }).filter(function (order) {
      return activeFilter === "all" || String(order.status || "").toLowerCase() === activeFilter;
    });

    if (!orders.length) {
      ordersGrid.innerHTML = Store.getOrders().length
        ? '<div class="empty-state">No orders match this status.</div>'
        : '<div class="empty-state">No orders yet. <a href="sales-management-new-order.html">Click New Order to create one.</a></div>';
      return;
    }

    ordersGrid.innerHTML = orders.map(function (order) {
      const items = Array.isArray(order.items) ? order.items : [];
      const status = String(order.status || "In-Process").toLowerCase() === "completed" ? "completed" : "in-process";
      const itemMarkup = items.slice(0, 4).map(function (item) {
        return '<div class="product-row"><span class="product-quantity">' + escapeHtml(item.quantity) +
          '</span><span class="product-name">' + escapeHtml(item.name) + '</span><span class="product-price">' +
          formatMoney(Number(item.unitPrice || 0) * Number(item.quantity || 0)) + '</span></div>';
      }).join("");

      return '<article class="order-card"><div class="order-header">' +
        '<div class="order-number" title="' + escapeHtml(order.id) + '">' + escapeHtml(String(order.id).slice(-2)) + '</div>' +
        '<div class="order-customer"><h3>' + escapeHtml(order.customer || "—") + '</h3></div>' +
        '<span class="order-status ' + status + '">' + (status === "completed" ? "Completed" : "In-Process") + '</span></div>' +
        '<div class="order-datetime"><span>' + escapeHtml(formatDate(order.createdAt)) + '</span><span>' +
        escapeHtml(formatTime(order.createdAt)) + '</span></div>' +
        '<div class="product-heading"><span>Qty</span><span>Items</span><span>Price</span></div>' +
        '<div class="product-list">' + (itemMarkup || '<div class="product-row"><span></span><span class="product-name">No items</span><span></span></div>') +
        (items.length > 4 ? '<div class="product-more">+' + (items.length - 4) + ' more</div>' : "") + '</div>' +
        '<div class="order-subtotal"><span>Subtotal</span><span class="subtotal-amount">' + formatMoney(getTotal(order)) + '</span></div>' +
        '<div class="order-actions"><button class="action-button delete-button" type="button" title="Delete Order" data-action="delete" data-id="' +
        escapeHtml(order.id) + '">×</button><button class="action-button edit-button" type="button" title="View Order" data-action="view" data-id="' +
        escapeHtml(order.id) + '">⌕</button>' +
        (status === "completed" ? "" : '<button class="complete-button" type="button" data-action="complete" data-id="' +
          escapeHtml(order.id) + '">Complete Order</button>') + '</div></article>';
    }).join("");
  }

  categoryTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      categoryTabs.forEach(function (item) { item.classList.remove("active"); });
      tab.classList.add("active");
      activeFilter = tab.dataset.filter || "all";
      renderOrders();
    });
  });

  ordersGrid.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.getAttribute("data-id");
    const action = button.getAttribute("data-action");
    if (action === "view") {
      window.location.href = "sales-management-order-details.html?id=" + encodeURIComponent(id);
    } else if (action === "complete") {
      window.THUI.confirm({
        message: "Mark this order as completed?",
        tone: "green",
        onConfirm: function () {
          const result = Store.updateOrderStatus(id, "Completed");
          if (!result.ok) window.alert(result.error);
          else renderOrders();
        }
      });
    } else if (action === "delete") {
      window.THUI.confirm({
        message: "Are you sure you want to delete this order?",
        tone: "red",
        onConfirm: function () {
          const result = Store.deleteOrder(id);
          if (!result.ok) window.alert(result.error);
          else renderOrders();
        }
      });
    }
  });

  window.goBack = function () {
    if (window.history.length > 1) window.history.back();
    else window.location.href = "sales-management.html";
  };
  renderOrders();
}());
