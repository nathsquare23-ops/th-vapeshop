document.addEventListener("DOMContentLoaded", function () {
  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const $$ = function (selector, root) { return Array.from((root || document).querySelectorAll(selector)); };
  const ordersGrid = $("#orderCardsGrid");
  const ordersTable = $("#recentOrdersTable");
  const detailsModal = $("#detailsModal");
  let recentSort = "newest";
  const esc = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  };
  const php = function (value) {
    return "₱" + Number(value || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const dateOf = function (order) {
    const date = new Date(order.createdAt);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const dateText = function (order) {
    const date = dateOf(order);
    return date ? date.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" }) : "—";
  };
  const timeText = function (order) {
    const date = dateOf(order);
    return date ? date.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) : "—";
  };
  const itemsOf = function (order) {
    return Array.isArray(order.items) ? order.items : [];
  };
  const quantityOf = function (order) {
    return itemsOf(order).reduce(function (sum, item) { return sum + Number(item.quantity || 0); }, 0);
  };
  const totalOf = function (order) {
    if (Number.isFinite(Number(order.total))) return Number(order.total);
    return itemsOf(order).reduce(function (sum, item) {
      return sum + Number(item.quantity || 0) * Number(item.unitPrice || 0);
    }, 0);
  };
  const sortedOrders = function () {
    return Store.getOrders().slice().sort(function (left, right) {
      const newestDifference = new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
      if (recentSort === "price") {
        const priceDifference = totalOf(right) - totalOf(left);
        return priceDifference || newestDifference;
      }
      return newestDifference;
    });
  };
  const newestOrders = function () {
    return Store.getOrders().slice().sort(function (left, right) {
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });
  };
  const statusClass = function (status) {
    return String(status || "In-Process").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  };
  const itemSummary = function (order) {
    return itemsOf(order).map(function (item) { return item.name; }).filter(Boolean).join(", ") || "No items";
  };
  const updateSummary = function () {
    const orders = Store.getOrders();
    const completedOrders = orders.filter(function (order) { return order.status === "Completed"; }).length;
    const totalItems = orders.reduce(function (sum, order) { return sum + quantityOf(order); }, 0);
    const totalSales = orders.reduce(function (sum, order) { return sum + totalOf(order); }, 0);
    const title = $("h1");
    if (title) title.textContent = "Today's Orders | " + new Date().toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
    const ordersCount = $("#totalOrders");
    const completedCount = $("#completedOrders");
    const soldCount = $("#totalItemsSold");
    const salesAmount = $("#totalSales");
    if (ordersCount) ordersCount.textContent = orders.length.toLocaleString("en-PH");
    if (completedCount) completedCount.textContent = completedOrders.toLocaleString("en-PH");
    if (soldCount) soldCount.textContent = totalItems.toLocaleString("en-PH");
    if (salesAmount) salesAmount.textContent = php(totalSales);
  };
  const openDetails = function (order) {
    if (!detailsModal) return;
    const content = $("#orderDetailsContent");
    if (content) {
      content.innerHTML = "<p><strong>Customer:</strong> " + esc(order.customer || "—") + "</p>" +
        "<p><strong>Date:</strong> " + esc(dateText(order)) + " · " + esc(timeText(order)) + "</p>" +
        "<p><strong>Payment:</strong> " + esc(order.payment || "—") + "</p>" +
        "<div class=\"details-items\">" + itemsOf(order).map(function (item) {
          return "<p>" + esc(item.name) + " × " + esc(item.quantity) + " — " +
            php(Number(item.unitPrice || 0) * Number(item.quantity || 0)) + "</p>";
        }).join("") + "</div><p><strong>Total:</strong> " + php(totalOf(order)) + "</p>";
    }
    detailsModal.classList.add("show");
  };
  const render = function () {
    updateSummary();
    const cards = newestOrders();
    const orders = sortedOrders();
    if (ordersGrid) {
      ordersGrid.innerHTML = cards.length ? cards.slice(0, 4).map(function (order) {
        const items = itemsOf(order);
        return '<article class="order-card"><div class="order-card-header">' +
          '<div class="order-number">' + esc(String(order.id).slice(-2)) + '</div>' +
          '<div class="order-customer"><h3>' + esc(order.customer || "—") + '</h3>' +
          '<span class="order-status ' + esc(statusClass(order.status)) + '">' + esc(order.status || "In-Process") + '</span></div></div>' +
          '<div class="order-date"><span>' + esc(dateText(order)) + '</span><span>' + esc(timeText(order)) + '</span></div>' +
          '<div class="order-items-heading"><span>Qty</span><span>Items</span><span>Price</span></div>' +
          '<div class="order-items-list">' + items.slice(0, 3).map(function (item) {
            return '<div class="order-item"><span>' + esc(item.quantity) +
              '</span><span class="order-item-name">' + esc(item.name) + '</span><span class="order-item-price">' +
              php(Number(item.unitPrice || 0) * Number(item.quantity || 0)) + '</span></div>';
          }).join("") + (items.length > 3 ? '<div class="order-item"><span></span><span class="order-item-name">+' +
            (items.length - 3) + ' more</span><span></span></div>' : "") + '</div>' +
          '<div class="order-total"><span>Subtotal</span><span>' + php(totalOf(order)) + '</span></div>' +
          '<div class="order-actions"><button class="action-button delete-button" type="button" title="Delete Order" data-action="delete" data-id="' + esc(order.id) + '">×</button>' +
          '<button class="action-button edit-button" type="button" title="View Order" data-action="details" data-id="' + esc(order.id) + '">⌕</button>' +
          (order.status === "Completed" ? "" : '<button class="complete-button" type="button" data-action="complete" data-id="' + esc(order.id) + '">Complete Order</button>') +
          '</div></article>';
      }).join("") : '<p class="empty-state">No orders yet. Click New Order to create one.</p>';
    }
    if (ordersTable) {
      ordersTable.innerHTML = orders.length ? orders.slice(0, 5).map(function (order) {
        return "<tr><td>" + esc(order.customer || "—") + "</td><td>" + php(totalOf(order)) + "</td><td>" +
          esc(quantityOf(order)) + '</td><td><span class="order-status ' + esc(statusClass(order.status)) + '">' +
          esc(order.status || "In-Process") + "</span></td><td>" + esc(dateText(order)) + " · " + esc(timeText(order)) + "</td></tr>";
      }).join("") : '<tr><td colspan="5" class="empty-state">No orders yet. Click New Order to create one.</td></tr>';
    }
    const count = $("#tableCount");
    if (count) count.textContent = "Showing " + Math.min(orders.length, 5) + " of " + orders.length + " orders";
  };
  const actionButton = $("#orderCardsGrid");
  if (actionButton) {
    actionButton.addEventListener("click", function (event) {
      const button = event.target.closest("button[data-action]");
      if (!button) return;
      const id = button.getAttribute("data-id");
      const action = button.getAttribute("data-action");
      if (action === "details") {
        const order = Store.getOrder(id);
        if (order) openDetails(order);
      } else if (action === "complete") {
        window.THUI.confirm({
          message: "Mark this order as completed?",
          tone: "green",
          onConfirm: function () {
            const result = Store.updateOrderStatus(id, "Completed");
            if (!result.ok) window.alert(result.error);
            else render();
          }
        });
      } else if (action === "delete") {
        window.THUI.confirm({
          message: "Are you sure you want to delete this order?",
          tone: "red",
          onConfirm: function () {
            const result = Store.deleteOrder(id);
            if (!result.ok) window.alert(result.error);
            else render();
          }
        });
      }
    });
  }
  $$(".close-modal, [data-close-modal]").forEach(function (button) {
    button.addEventListener("click", function () {
      const modal = button.closest(".modal-overlay");
      if (modal) modal.classList.remove("show");
    });
  });
  $$(".view-all-orders").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      location.href = "../pages/sales-management-view-all-orders.html";
    });
  });
  ["viewAllOrdersButton"].forEach(function (id) {
    const button = $("#" + id);
    if (button) button.addEventListener("click", function () {
      location.href = "../pages/sales-management-view-all-orders.html";
    });
  });
  const newOrderButton = $("#newOrderButton");
  if (newOrderButton) newOrderButton.addEventListener("click", function () {
    location.href = "../pages/sales-management-new-order.html";
  });
  const sortButton = $("#sortButton");
  if (sortButton) sortButton.addEventListener("click", function () {
    window.THUI.sortMenu(sortButton, [
      { value: "newest", label: "Newest to Oldest" },
      { value: "price", label: "Price: Highest to Lowest" }
    ], recentSort, function (value) {
      recentSort = value;
      render();
    });
  });
  render();
});
