(function () {
  "use strict";

  const ordersGrid = document.getElementById("ordersGrid");
  const categoryTabs = Array.from(document.querySelectorAll(".category-tab"));
  const ordersCountChip = document.getElementById("ordersCountChip");
  const ordersGridFooter = document.getElementById("ordersGridFooter");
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
  const dateRangeControl = document.querySelector(".date-range-control");
  const dateRangeButton = document.getElementById("dateRangeButton");
  const dateRangeLabel = document.getElementById("dateRangeLabel");
  const clearDateRangeButton = document.getElementById("clearDateRangeButton");
  const getTotal = function (order) {
    if (Number.isFinite(Number(order.total))) return Number(order.total);
    const items = Array.isArray(order.items) ? order.items : [];
    return items.reduce(function (sum, item) {
      return sum + Number(item.quantity || 0) * Number(item.unitPrice || 0);
    }, 0);
  };
  let activeFilter = "all";
  let dateFrom = "";
  let dateTo = "";
  let dateRangePanel = null;

  function formatDateRangeValue(value) {
    return new Date(value + "T00:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function updateDateRangeControl() {
    const hasDateRange = Boolean(dateFrom || dateTo);
    dateRangeControl.classList.toggle("has-clear", hasDateRange);
    dateRangeButton.classList.toggle("is-active", hasDateRange);
    dateRangeButton.setAttribute("aria-expanded", String(Boolean(dateRangePanel)));
    dateRangeLabel.textContent = hasDateRange
      ? (dateFrom ? formatDateRangeValue(dateFrom) : "Any date") + " – " +
        (dateTo ? formatDateRangeValue(dateTo) : "Any date")
      : "Date Range";
    clearDateRangeButton.hidden = !hasDateRange;
  }

  function closeDateRangePanel() {
    if (!dateRangePanel) return;
    dateRangePanel.remove();
    dateRangePanel = null;
    document.removeEventListener("click", onDateRangeOutsideClick);
    document.removeEventListener("keydown", onDateRangeKeydown);
    updateDateRangeControl();
    dateRangeButton.focus();
  }

  function onDateRangeOutsideClick(event) {
    if (dateRangeControl.contains(event.target)) return;
    closeDateRangePanel();
  }

  function onDateRangeKeydown(event) {
    if (event.key === "Escape") closeDateRangePanel();
  }

  function updateDateRangeValidation(panel) {
    const startInput = panel.querySelector("#dateRangeStart");
    const endInput = panel.querySelector("#dateRangeEnd");
    const error = panel.querySelector(".date-range-error");
    const applyButton = panel.querySelector(".date-range-apply");
    const invalid = Boolean(startInput.value && endInput.value && startInput.value > endInput.value);
    error.textContent = invalid ? "Start date can't be after the end date." : "";
    startInput.setAttribute("aria-invalid", String(invalid));
    endInput.setAttribute("aria-invalid", String(invalid));
    applyButton.disabled = invalid;
    return !invalid;
  }

  function openDateRangePanel() {
    if (dateRangePanel) {
      closeDateRangePanel();
      return;
    }

    dateRangePanel = document.createElement("div");
    dateRangePanel.className = "date-range-panel";
    dateRangePanel.id = "dateRangePanel";
    dateRangePanel.setAttribute("role", "dialog");
    dateRangePanel.setAttribute("aria-labelledby", "dateRangeDialogTitle");
    dateRangePanel.innerHTML =
      '<h2 class="date-range-title" id="dateRangeDialogTitle">Select date range</h2>' +
      '<div class="date-range-presets">' +
        '<button type="button" class="date-range-preset" data-preset="today">Today</button>' +
        '<button type="button" class="date-range-preset" data-preset="yesterday">Yesterday</button>' +
        '<button type="button" class="date-range-preset" data-preset="last-7-days">Last 7 Days</button>' +
        '<button type="button" class="date-range-preset" data-preset="this-month">This Month</button>' +
        '<button type="button" class="date-range-preset" data-preset="last-month">Last Month</button>' +
        '<button type="button" class="date-range-preset" data-preset="all-time">All Time</button>' +
      '</div>' +
      '<div class="date-range-fields">' +
        '<label class="date-range-field" for="dateRangeStart">Start date' +
          '<input id="dateRangeStart" type="date"></label>' +
        '<label class="date-range-field" for="dateRangeEnd">End date' +
          '<input id="dateRangeEnd" type="date"></label>' +
      '</div>' +
      '<p class="date-range-error" role="status" aria-live="polite"></p>' +
      '<div class="date-range-actions">' +
        '<button type="button" class="date-range-clear-action">Clear</button>' +
        '<button type="button" class="date-range-apply">Apply</button>' +
      '</div>';
    dateRangePanel.querySelector("#dateRangeStart").value = dateFrom;
    dateRangePanel.querySelector("#dateRangeEnd").value = dateTo;
    dateRangeControl.appendChild(dateRangePanel);
    updateDateRangeControl();

    dateRangePanel.addEventListener("input", function (event) {
      if (event.target.matches("input[type='date']")) {
        dateRangePanel.querySelectorAll(".date-range-preset").forEach(function (preset) {
          preset.classList.remove("is-selected");
        });
        updateDateRangeValidation(dateRangePanel);
      }
    });
    dateRangePanel.addEventListener("change", function (event) {
      if (event.target.matches("input[type='date']")) {
        updateDateRangeValidation(dateRangePanel);
      }
    });
    dateRangePanel.addEventListener("click", function (event) {
      const presetButton = event.target.closest("[data-preset]");
      if (presetButton) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        let start = "";
        let end = "";

        function toInputDate(date) {
          return date.getFullYear() + "-" +
            String(date.getMonth() + 1).padStart(2, "0") + "-" +
            String(date.getDate()).padStart(2, "0");
        }

        switch (presetButton.dataset.preset) {
          case "today":
            start = end = toInputDate(today);
            break;
          case "yesterday":
            today.setDate(today.getDate() - 1);
            start = end = toInputDate(today);
            break;
          case "last-7-days":
            const weekStart = new Date(today);
            weekStart.setDate(weekStart.getDate() - 6);
            start = toInputDate(weekStart);
            end = toInputDate(today);
            break;
          case "this-month":
            start = toInputDate(new Date(today.getFullYear(), today.getMonth(), 1));
            end = toInputDate(today);
            break;
          case "last-month":
            start = toInputDate(new Date(today.getFullYear(), today.getMonth() - 1, 1));
            end = toInputDate(new Date(today.getFullYear(), today.getMonth(), 0));
            break;
          case "all-time":
            break;
        }

        dateRangePanel.querySelector("#dateRangeStart").value = start;
        dateRangePanel.querySelector("#dateRangeEnd").value = end;
        dateRangePanel.querySelectorAll(".date-range-preset").forEach(function (preset) {
          preset.classList.toggle("is-selected", preset === presetButton);
        });
        updateDateRangeValidation(dateRangePanel);
        return;
      }

      if (event.target.closest(".date-range-clear-action")) {
        dateFrom = "";
        dateTo = "";
        renderOrders();
        closeDateRangePanel();
      } else if (event.target.closest(".date-range-apply")) {
        if (!updateDateRangeValidation(dateRangePanel)) return;
        dateFrom = dateRangePanel.querySelector("#dateRangeStart").value;
        dateTo = dateRangePanel.querySelector("#dateRangeEnd").value;
        renderOrders();
        closeDateRangePanel();
      }
    });

    document.addEventListener("click", onDateRangeOutsideClick);
    document.addEventListener("keydown", onDateRangeKeydown);
    dateRangePanel.querySelector(".date-range-preset").focus();
  }

  function renderOrders() {
    const startTime = dateFrom ? new Date(dateFrom + "T00:00:00").getTime() : null;
    const endTime = dateTo ? new Date(dateTo + "T23:59:59.999").getTime() : null;
    const allOrders = Store.getOrders();
    const orders = allOrders.slice().sort(function (left, right) {
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    }).filter(function (order) {
      return activeFilter === "all" || String(order.status || "").toLowerCase() === activeFilter;
    }).filter(function (order) {
      if (startTime === null && endTime === null) return true;
      const createdTime = new Date(order.createdAt).getTime();
      if (!Number.isFinite(createdTime)) return false;
      if (startTime !== null && createdTime < startTime) return false;
      if (endTime !== null && createdTime > endTime) return false;
      return true;
    });

    if (ordersCountChip) {
      ordersCountChip.textContent = orders.length.toLocaleString("en-PH") +
        (orders.length === 1 ? " order" : " orders");
    }
    if (ordersGridFooter) {
      ordersGridFooter.textContent = "Showing " + orders.length.toLocaleString("en-PH") +
        " of " + allOrders.length.toLocaleString("en-PH") + " orders";
    }

    if (!orders.length) {
      ordersGrid.innerHTML =
        '<div class="empty-state"><div class="empty-state-content">' +
        '<svg class="empty-state-icon" viewBox="0 0 24 24" aria-hidden="true">' +
        '<circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5M8 10.8h5.6"></path></svg>' +
        '<p>No orders found</p>' +
        '<button class="empty-clear-filter" type="button" data-action="clear-all-filters">Clear filters</button>' +
        '</div></div>';
      updateDateRangeControl();
      return;
    }

    ordersGrid.innerHTML = orders.map(function (order) {
      const items = Array.isArray(order.items) ? order.items : [];
      const status = String(order.status || "In-Process").toLowerCase() === "completed" ? "completed" : "in-process";
      const itemMarkup = items.slice(0, 2).map(function (item) {
        return '<div class="order-item"><span>' + escapeHtml(item.quantity) +
          '</span><span class="order-item-name">' + escapeHtml(item.name) + '</span><span class="order-item-price">' +
          formatMoney(Number(item.unitPrice || 0) * Number(item.quantity || 0)) + '</span></div>';
      }).join("");

      const orderLabel = Store.formatOrderId(order.id);
      return '<article class="order-card"><div class="order-card-header">' +
        '<div class="order-number" title="' + escapeHtml(orderLabel) + '">' + escapeHtml(orderLabel) + '</div>' +
        '<div class="order-customer"><h3>' + escapeHtml(order.customer || "—") + '</h3>' +
        '<span class="order-status ' + status + '">' + (status === "completed" ? "Completed" : "In-Process") + '</span></div></div>' +
        '<div class="order-date"><span>' + escapeHtml(formatDate(order.createdAt)) + '</span><span>' +
        escapeHtml(formatTime(order.createdAt)) + '</span></div>' +
        '<div class="order-items-heading"><span>Qty</span><span>Items</span><span>Price</span></div>' +
        '<div class="order-items-list">' + (itemMarkup || '<div class="order-item"><span></span><span class="order-item-name">No items</span><span></span></div>') +
        (items.length > 2 ? '<div class="order-item order-item-more"><span></span><span class="order-item-name">+' +
          (items.length - 2) + ' more items</span><span></span></div>' : "") + '</div>' +
        '<div class="order-total"><span>Subtotal</span><span>' + formatMoney(getTotal(order)) + '</span></div>' +
        '<div class="order-actions"><button class="action-button delete-button" type="button" title="Delete Order" aria-label="Delete order" data-action="delete" data-id="' +
        escapeHtml(order.id) + '">×</button><button class="action-button edit-button" type="button" title="View Order" aria-label="View order details" data-action="view" data-id="' +
        escapeHtml(order.id) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg></button>' +
        (status === "completed" ? "" : '<button class="complete-button" type="button" data-action="complete" data-id="' +
          escapeHtml(order.id) + '"><span aria-hidden="true">✓</span> Complete Order</button>') + '</div></article>';
    }).join("");
    updateDateRangeControl();
  }

  categoryTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      categoryTabs.forEach(function (item) { item.classList.remove("active"); });
      tab.classList.add("active");
      activeFilter = tab.dataset.filter || "all";
      categoryTabs.forEach(function (item) {
        item.setAttribute("aria-pressed", String(item === tab));
      });
      renderOrders();
    });
  });
  dateRangeButton.addEventListener("click", openDateRangePanel);
  clearDateRangeButton.addEventListener("click", function () {
    dateFrom = "";
    dateTo = "";
    renderOrders();
    closeDateRangePanel();
    dateRangeButton.focus();
  });

  ordersGrid.addEventListener("click", function (event) {
    const clearFilterButton = event.target.closest("button[data-action='clear-all-filters']");
    if (clearFilterButton) {
      activeFilter = "all";
      dateFrom = "";
      dateTo = "";
      categoryTabs.forEach(function (tab) {
        const isAllTab = tab.dataset.filter === "all";
        tab.classList.toggle("active", isAllTab);
        tab.setAttribute("aria-pressed", String(isAllTab));
      });
      renderOrders();
      dateRangeButton.focus();
      return;
    }
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.getAttribute("data-id");
    const action = button.getAttribute("data-action");
    if (action === "view") {
      window.OrderDetailsModal.open(Store.getOrder(id), button, function (orderId) {
        window.THUI.confirm({
          message: "Mark this order as completed?",
          tone: "green",
          onConfirm: function () {
            const result = Store.updateOrderStatus(orderId, "Completed");
            if (!result.ok) window.alert(result.error);
            else {
              renderOrders();
              window.OrderDetailsModal.close();
            }
          }
        });
      });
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
