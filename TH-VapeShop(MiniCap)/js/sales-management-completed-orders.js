(function () {
  "use strict";

  const tableBody = document.getElementById("ordersTableBody");
  const searchInput = document.getElementById("searchInput");
  const pageSize = 10;
  let currentPage = 1;
  let newestFirst = true;

  const escapeHtml = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  };
  const formatMoney = function (value) {
    return "₱" + Number(value || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const formatDateTime = function (value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" }) +
      " | " + date.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
  };
  const getTotal = function (order) {
    if (Number.isFinite(Number(order.total))) return Number(order.total);
    const items = Array.isArray(order.items) ? order.items : [];
    return items.reduce(function (sum, item) {
      return sum + Number(item.quantity || 0) * Number(item.unitPrice || 0);
    }, 0);
  };
  const getFilteredOrders = function () {
    const query = searchInput.value.trim().toLowerCase();
    return Store.getOrders().filter(function (order) {
      return order.status === "Completed" && String(order.customer || "").toLowerCase().includes(query);
    }).sort(function (left, right) {
      const difference = new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
      return newestFirst ? difference : -difference;
    });
  };
  const render = function () {
    const orders = getFilteredOrders();
    const pageCount = Math.max(1, Math.ceil(orders.length / pageSize));
    currentPage = Math.min(currentPage, pageCount);
    const pageOrders = orders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    tableBody.innerHTML = pageOrders.length ? pageOrders.map(function (order) {
      const quantity = (order.items || []).reduce(function (sum, item) { return sum + Number(item.quantity || 0); }, 0);
      return '<tr data-order-id="' + escapeHtml(order.id) + '"><td>' + escapeHtml(order.customer || "—") +
        '</td><td>' + formatMoney(getTotal(order)) + '</td><td>' + quantity + '</td><td>' +
        escapeHtml(order.payment || "—") + '</td><td>' + escapeHtml(formatDateTime(order.createdAt)) +
        '</td><td><div class="order-action-buttons"><button class="view-order-button" type="button" data-order-id="' +
        escapeHtml(order.id) + '">View</button><button class="delete-order-button" type="button" data-order-id="' +
        escapeHtml(order.id) + '">Delete</button></div></td></tr>';
    }).join("") : '<tr><td colspan="6" class="empty-state">' +
      (Store.getOrders().length
        ? (searchInput.value.trim() ? "No completed orders match your search." : "No completed orders yet.")
        : 'No orders yet. <a href="sales-management-new-order.html">Click New Order to create one.</a>') +
      '</td></tr>';

    document.getElementById("currentPage").textContent = String(currentPage);
    document.getElementById("totalPages").textContent = String(pageCount);
    document.getElementById("previousPageButton").disabled = currentPage <= 1;
    document.getElementById("nextPageButton").disabled = currentPage >= pageCount;
  };

  searchInput.addEventListener("input", function () {
    currentPage = 1;
    render();
  });
  tableBody.addEventListener("click", function (event) {
    const button = event.target.closest(".view-order-button, .delete-order-button");
    if (!button) return;
    if (button.classList.contains("delete-order-button")) {
      window.THUI.confirm({
        message: "Are you sure you want to delete this order?",
        tone: "red",
        onConfirm: function () {
          const result = Store.deleteOrder(button.dataset.orderId);
          if (!result.ok) window.alert(result.error);
          else render();
        }
      });
      return;
    }
    window.location.href = "sales-management-order-details.html?id=" + encodeURIComponent(button.dataset.orderId);
  });
  document.getElementById("goBackButton").addEventListener("click", function () {
    if (window.history.length > 1) window.history.back();
    else window.location.href = "sales-management.html";
  });
  document.getElementById("viewAllOrdersButton").addEventListener("click", function () {
    window.location.href = "sales-management-view-all-orders.html";
  });
  document.getElementById("sortOrdersButton").addEventListener("click", function () {
    newestFirst = !newestFirst;
    render();
  });
  document.getElementById("previousPageButton").addEventListener("click", function () {
    if (currentPage > 1) currentPage -= 1;
    render();
  });
  document.getElementById("nextPageButton").addEventListener("click", function () {
    currentPage += 1;
    render();
  });
  render();
}());
