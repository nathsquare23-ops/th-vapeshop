document.addEventListener("DOMContentLoaded", function () {
  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const $$ = function (selector, root) { return Array.from((root || document).querySelectorAll(selector)); };
  const ordersGrid = $("#orderCardsGrid");
  const ordersTable = $("#recentOrdersTable");
  let recentSort = "newest";
  let latestOrders = [];
  let latestRenderVersion = 0;
  let latestLayoutQueued = false;
  let pageResourcesLoaded = document.readyState === "complete";
  let latestLayoutPending = false;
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
    }).filter(function (order) {
      if (recentSort === "completed") {
        return String(order.status || "").toLowerCase() === "completed";
      }
      if (recentSort === "in-process") {
        return String(order.status || "In-Process").toLowerCase() === "in-process";
      }
      return true;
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
  const isCompactLayout = function () {
    return window.matchMedia("(max-width: 1100px), (max-height: 900px)").matches;
  };
  const orderCardMarkup = function (order) {
    const items = itemsOf(order);
    const orderLabel = Store.formatOrderId(order.id);
    return '<article class="order-card"><div class="order-card-header">' +
      '<div class="order-number" title="' + esc(orderLabel) + '">' + esc(orderLabel) + '</div>' +
      '<div class="order-customer"><h3>' + esc(order.customer || "—") + '</h3>' +
      '<span class="order-status ' + esc(statusClass(order.status)) + '">' + esc(order.status || "In-Process") + '</span></div></div>' +
      '<div class="order-date"><span>' + esc(dateText(order)) + '</span><span>' + esc(timeText(order)) + '</span></div>' +
      '<div class="order-items-heading"><span>Qty</span><span>Items</span><span>Price</span></div>' +
      '<div class="order-items-list">' + items.slice(0, 2).map(function (item) {
        return '<div class="order-item"><span>' + esc(item.quantity) +
          '</span><span class="order-item-name">' + esc(item.name) + '</span><span class="order-item-price">' +
          php(Number(item.unitPrice || 0) * Number(item.quantity || 0)) + '</span></div>';
      }).join("") + (items.length > 2 ? '<div class="order-item order-item-more"><span></span><span class="order-item-name">+' +
        (items.length - 2) + ' more items</span><span></span></div>' : "") + '</div>' +
      '<div class="order-total"><span>Subtotal</span><span>' + php(totalOf(order)) + '</span></div>' +
      '<div class="order-actions"><button class="action-button delete-button" type="button" title="Delete Order" aria-label="Delete order" data-action="delete" data-id="' + esc(order.id) + '">×</button>' +
      '<button class="action-button edit-button" type="button" title="View Order" aria-label="View order details" data-action="details" data-id="' + esc(order.id) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg></button>' +
      (order.status === "Completed" ? "" : '<button class="complete-button" type="button" data-action="complete" data-id="' + esc(order.id) + '"><span aria-hidden="true">✓</span> Complete Order</button>') +
      '</div></article>';
  };
  const renderLatestCardSet = function (cards, limit) {
    if (!ordersGrid) return;
    const visibleCards = cards.slice(0, limit);
    ordersGrid.innerHTML = visibleCards.length
      ? visibleCards.map(orderCardMarkup).join("")
      : '<p class="empty-state">No orders yet. Click New Order to create one.</p>';

    const renderVersion = latestRenderVersion;
    window.requestAnimationFrame(function () {
      if (renderVersion !== latestRenderVersion || isCompactLayout() ||
          ordersGrid.classList.contains("orders-scroll-fallback")) return;
      const displayedCards = Array.from(ordersGrid.querySelectorAll(".order-card"));
      if (!displayedCards.length) return;
      const styles = window.getComputedStyle(ordersGrid);
      const columns = Math.max(1, styles.gridTemplateColumns.split(/\s+/).filter(Boolean).length);
      const paddingBottom = Number.parseFloat(styles.paddingBottom) || 0;
      const visibleBottom = ordersGrid.getBoundingClientRect().bottom - paddingBottom;
      const lastRowStart = Math.floor((displayedCards.length - 1) / columns) * columns;
      const lastRowBottom = Math.max.apply(null, displayedCards.slice(lastRowStart).map(function (card) {
        return card.getBoundingClientRect().bottom;
      }));
      if (lastRowBottom > visibleBottom + 1) {
        const completeRowsLimit = Math.max(Math.min(4, cards.length), lastRowStart);
        if (completeRowsLimit < displayedCards.length) {
          renderLatestCardSet(cards, completeRowsLimit);
        } else if (!ordersGrid.classList.contains("orders-compact")) {
          ordersGrid.classList.add("orders-compact");
          renderLatestCardSet(cards, displayedCards.length);
        } else {
          ordersGrid.classList.add("orders-scroll-fallback");
          ordersGrid.scrollTop = 0;
        }
      }
    });
  };
  const layoutLatestOrders = function () {
    if (!ordersGrid) return;
    ordersGrid.classList.remove("orders-scroll-fallback");
    ordersGrid.classList.remove("orders-compact");
    if (isCompactLayout()) {
      renderLatestCardSet(latestOrders, Math.min(4, latestOrders.length));
      return;
    }
    if (!latestOrders.length) {
      renderLatestCardSet(latestOrders, 0);
      return;
    }

    const styles = window.getComputedStyle(ordersGrid);
    const sampleCard = ordersGrid.querySelector(".order-card");
    const cardHeight = sampleCard ? sampleCard.getBoundingClientRect().height : 0;
    const rowGap = Number.parseFloat(styles.rowGap);
    const padding = (Number.parseFloat(styles.paddingTop) || 0) + (Number.parseFloat(styles.paddingBottom) || 0);
    const areaHeight = ordersGrid.clientHeight - padding;
    const columns = styles.gridTemplateColumns.split(/\s+/).filter(Boolean).length;
    let visibleCount;
    if (!Number.isFinite(areaHeight) || areaHeight <= 0 ||
        !Number.isFinite(cardHeight) || cardHeight <= 0 ||
        !Number.isFinite(rowGap) || columns < 1) {
      visibleCount = 4;
    } else {
      visibleCount = Math.max(4, columns * Math.floor((areaHeight + rowGap) / (cardHeight + rowGap)));
    }
    renderLatestCardSet(latestOrders, Math.min(latestOrders.length, visibleCount));
  };
  const scheduleLatestLayout = function () {
    if (!pageResourcesLoaded) {
      latestLayoutPending = true;
      return;
    }
    if (latestLayoutQueued) return;
    latestLayoutQueued = true;
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(function () {
      window.requestAnimationFrame(function () {
        latestLayoutQueued = false;
        latestLayoutPending = false;
        layoutLatestOrders();
      });
    });
  };
  const updateSummary = function () {
    const orders = Store.getOrders();
    const completedOrders = orders.filter(function (order) { return order.status === "Completed"; }).length;
    const totalItems = orders.reduce(function (sum, order) { return sum + quantityOf(order); }, 0);
    const totalSales = orders.reduce(function (sum, order) { return sum + totalOf(order); }, 0);
    const headingDate = $("#ordersDate");
    if (headingDate) headingDate.textContent = new Date().toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
    const ordersCount = $("#totalOrders");
    const completedCount = $("#completedOrders");
    const soldCount = $("#totalItemsSold");
    const salesAmount = $("#totalSales");
    if (ordersCount) ordersCount.textContent = orders.length.toLocaleString("en-PH");
    if (completedCount) completedCount.textContent = completedOrders.toLocaleString("en-PH");
    if (soldCount) soldCount.textContent = totalItems.toLocaleString("en-PH");
    if (salesAmount) salesAmount.textContent = php(totalSales);
  };
  const completeDetails = function (id, trigger) {
    window.THUI.confirm({
      message: "Mark this order as completed?",
      tone: "green",
      onConfirm: function () {
        const result = Store.updateOrderStatus(id, "Completed");
        if (!result.ok) window.alert(result.error);
        else {
          render();
          const order = Store.getOrder(id);
          if (order) openDetails(order, trigger);
          else window.OrderDetailsModal.close();
        }
      }
    });
  };
  const openDetails = function (order, trigger) {
    window.OrderDetailsModal.open(order, trigger, completeDetails);
  };
  const render = function () {
    updateSummary();
    const cards = newestOrders();
    latestOrders = cards;
    latestRenderVersion += 1;
    const orders = sortedOrders();
    const recentOrders = orders.slice(0, 6);
    if (ordersGrid) {
      ordersGrid.innerHTML = cards.length
        ? orderCardMarkup(cards[0])
        : '<p class="empty-state">No orders yet. Click New Order to create one.</p>';
      ordersGrid.classList.remove("orders-scroll-fallback");
      ordersGrid.classList.remove("orders-compact");
      scheduleLatestLayout();
    }
    if (ordersTable) {
      ordersTable.innerHTML = orders.length ? recentOrders.map(function (order) {
        return "<tr><td>" + esc(order.customer || "—") + "</td><td>" + php(totalOf(order)) + "</td><td>" +
          esc(quantityOf(order)) + '</td><td><span class="order-status ' + esc(statusClass(order.status)) + '">' +
          esc(order.status || "In-Process") + "</span></td><td>" + esc(dateText(order)) + " · " + esc(timeText(order)) + "</td></tr>";
      }).join("") : '<tr><td colspan="5" class="empty-state">No orders yet. Click New Order to create one.</td></tr>';
    }
    const count = $("#tableCount");
    if (count) count.textContent = "Showing " + recentOrders.length + " of " + orders.length + " orders";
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
        openDetails(order, button);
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
      { value: "price", label: "Price: Highest to Lowest" },
      { value: "completed", label: "Completed" },
      { value: "in-process", label: "In-Process" },
      { value: "all", label: "All" }
    ], recentSort, function (value) {
      recentSort = value;
      render();
    });
  });
  render();
  window.addEventListener("load", function () {
    pageResourcesLoaded = true;
    if (latestLayoutPending) scheduleLatestLayout();
  }, { once: true });
  if (ordersGrid && typeof window.ResizeObserver === "function") {
    const latestOrdersObserver = new window.ResizeObserver(function () {
      scheduleLatestLayout();
    });
    latestOrdersObserver.observe(ordersGrid);
  } else {
    let resizeTimer;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(scheduleLatestLayout, 100);
    });
  }
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) render();
  });
});
