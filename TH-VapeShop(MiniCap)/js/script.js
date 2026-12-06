// =====================================================================
//  TH Vapeshop - script.js
//  ONE file for ALL pages. It checks which page is open and only runs
//  the code for that page.
//  Load store.js before this file; page logic runs after the shared app shell.
// =====================================================================
(function () {
  "use strict";

  // Set to false if you want to open any page directly without logging in.
  var REQUIRE_LOGIN = true;

  // ---------------------------------------------------------------
  // 1. SMALL HELPERS
  // ---------------------------------------------------------------
  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  // which page is open? (e.g. "dashboard.html")
  var page = location.pathname.split("/").pop() || "index.html";

  // "logged in" flag (forgotten when the tab is closed)
  function isLoggedIn() {
    return window.Store && window.Store.isLoggedIn();
  }

  function setLoggedIn(on) {
    try {
      if (on && window.Store && window.Store.isLoggedIn()) return;
      if (!on && window.Store) window.Store.logout();
    } catch (e) {}
  }

  // stop people from opening inner pages without logging in
  if (REQUIRE_LOGIN && page !== "index.html" && !isLoggedIn()) {
    location.replace("../index.html");
    return;
  }

  // make text safe to put inside HTML
  function esc(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatActivityText(text) {
    return String(text || "").replace(/\border-[a-z0-9-]+/gi, function (id) {
      return window.Store.formatOrderId(id);
    });
  }

  // Strip currency symbols and grouping separators before formatting.
  function parseNumber(text) {
    var n = parseFloat(String(text).replace(/[^0-9.]/g, ""));
    return isNaN(n) ? 0 : n;
  }

  // 5000.6 -> "₱5,000.60"
  function peso(n) {
    var value = Number(n);
    return "₱" + (Number.isFinite(value) ? value : 0).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function todayText() {
    return new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }

  function plural(n, word) {
    return n + " " + word + (n === 1 ? "" : "s") + " ago";
  }

  // 1700000000000 -> "5 min ago"
  function timeAgo(ms) {
    var secs = Math.floor((Date.now() - ms) / 1000);
    if (secs < 60) return plural(Math.max(secs, 1), "sec");
    var mins = Math.floor(secs / 60);
    if (mins < 60) return mins + " min ago";
    var hours = Math.floor(mins / 60);
    if (hours < 24) return plural(hours, "hour");
    var days = Math.floor(hours / 24);
    if (days < 30) return plural(days, "day");
    return new Date(ms).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }

  // alternate row shading (every 2nd row gets the "shade" class)
  function reshade(items) {
    items.forEach(function (el, i) {
      el.classList.toggle("shade", i % 2 === 1);
    });
  }

  // small message at the bottom of the screen
  function toast(message) {
    var box = document.createElement("div");
    box.textContent = message;
    box.style.cssText =
      "position:fixed;left:50%;bottom:40px;transform:translateX(-50%);" +
      "background:#232323;color:#fff;padding:14px 26px;border-radius:10px;" +
      "font:500 18px Inter,sans-serif;z-index:9999;max-width:90%;text-align:center;" +
      "box-shadow:0 6px 20px rgba(0,0,0,.35);";
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 2600);
  }

  // ---------------------------------------------------------------
  // 2. POP-UP BOXES (used by the bell and the Filters buttons)
  // ---------------------------------------------------------------
  var openPopover = null;

  function closePopover() {
    if (openPopover) {
      openPopover.remove();
      openPopover = null;
    }
  }

  // shows a white box under a button; clicking the button again hides it
  function togglePopover(anchor, build, width) {
    if (openPopover && openPopover._anchor === anchor) {
      closePopover();
      return;
    }
    closePopover();

    var container = anchor.parentElement;
    if (window.getComputedStyle(container).position === "static") {
      container.style.position = "relative";
    }

    var pop = document.createElement("div");
    pop._anchor = anchor;
    pop.style.cssText =
      "position:absolute;z-index:500;background:#fff;color:#222;" +
      "border:1px solid #d4d4d4;border-radius:10px;padding:18px;" +
      "box-shadow:0 8px 24px rgba(0,0,0,.25);font:400 18px Inter,sans-serif;";
    pop.style.width = width + "px";
    pop.style.top = "calc(100% + 6px)";
    pop.style.right = "0";
    pop.style.left = "auto";

    build(pop);
    container.appendChild(pop);
    openPopover = pop;
  }

  // click anywhere else = close the pop-up
  document.addEventListener("click", function (e) {
    if (openPopover && !openPopover.contains(e.target) && !openPopover._anchor.contains(e.target)) {
      closePopover();
    }
  });

  // Filters button: dropdown boxes that change what rows are shown.
  // fields = [{ name: "Category", options: ["All", "Juice", ...] }, ...]
  // onChange(state) runs every time a dropdown changes.
  function makeFilter(button, fields, onChange) {
    var state = {};
    fields.forEach(function (f) { state[f.name] = f.options[0]; });

    function markActive() {
      var active = fields.some(function (f) { return state[f.name] !== f.options[0]; });
      button.style.borderColor = active ? "#1565d8" : "";
      button.style.color = active ? "#1565d8" : "";
    }

    button.addEventListener("click", function () {
      togglePopover(button, function (pop) {
        var html = "";
        fields.forEach(function (f) {
          html += '<div style="font-size:16px;color:#555;margin-bottom:6px;">' + esc(f.name) + "</div>";
          html += '<select data-field="' + esc(f.name) + '" style="width:100%;height:40px;margin-bottom:14px;' +
                  'border:1px solid #bbb;border-radius:6px;font-size:16px;padding:0 8px;background:#fff;">';
          f.options.forEach(function (o) {
            html += '<option value="' + esc(o) + '"' + (state[f.name] === o ? " selected" : "") + ">" + esc(o) + "</option>";
          });
          html += "</select>";
        });
        html += '<div data-reset style="text-align:right;color:#1565d8;font-size:16px;cursor:pointer;">Reset filters</div>';
        pop.innerHTML = html;

        $$("select", pop).forEach(function (select) {
          select.addEventListener("change", function () {
            state[select.getAttribute("data-field")] = select.value;
            markActive();
            onChange(state);
          });
        });

        $("[data-reset]", pop).addEventListener("click", function () {
          fields.forEach(function (f) { state[f.name] = f.options[0]; });
          $$("select", pop).forEach(function (select) { select.selectedIndex = 0; });
          markActive();
          onChange(state);
        });
      }, 260);
    });

    return state;
  }

  // ---------------------------------------------------------------
  // 3. ACTIVITY LOG DATA (shared by several pages)
  //    Every change you make is remembered here.
  // ---------------------------------------------------------------
  function getActivity() {
    return window.Store.getActivity().map(function (entry) {
      return {
        type: entry.type,
        productId: entry.productId,
        product: entry.productName,
        full: formatActivityText(entry.text),
        short: formatActivityText(entry.shortText || entry.text),
        time: new Date(entry.createdAt).getTime()
      };
    });
  }

  // ---------------------------------------------------------------
  // 4. SHARED PARTS (sidebar + top bar on every page except login)
  // ---------------------------------------------------------------
  function setupSharedParts() {
    // Links that go nowhere yet + Sign Out
    document.addEventListener("click", function (e) {
      var link = e.target.closest ? e.target.closest("a") : null;
      if (!link || e.defaultPrevented) return;

      if (link.classList.contains("signout")) {
        if (confirm("Sign out of TH Vapeshop?")) {
          setLoggedIn(false);
        } else {
          e.preventDefault();
        }
        return;
      }

      if (link.getAttribute("href") === "#") {
        e.preventDefault();
        toast("This page isn't built yet.");
      }
    });
  }

  // ---------------------------------------------------------------
  // 5. LOGIN PAGE (index.html)
  // ---------------------------------------------------------------
  function loginPage() {
    var form = $("form");
    var username = $("#username");
    var password = $("#password");

    // red message under the form
    var error = document.createElement("p");
    error.style.cssText = "color:#ff6b6b;font-size:16px;text-align:center;margin:-22px 0 18px;min-height:20px;";
    $("button[type='submit']", form).before(error);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var usernameText = username.value.trim();

      if (!usernameText) {
        error.textContent = "Please enter your username.";
        username.focus();
        return;
      }
      var user = window.Store.login(usernameText, password.value);
      if (!user) {
        error.textContent = "Wrong username or password.";
        password.focus();
        return;
      }

      setLoggedIn(true);
      location.href = "pages/dashboard.html";
    });

    [username, password].forEach(function (input) {
      input.addEventListener("input", function () { error.textContent = ""; });
    });

  }

  // ---------------------------------------------------------------
  // 6. DASHBOARD (dashboard.html)
  // ---------------------------------------------------------------
  function dashboardPage() {
    var todaySales = window.Store.getSalesTotals("today");
    var stockStats = window.Store.getInventoryStats();
    var products = window.Store.getProducts();
    var formatDashboardMoney = function (value) {
      return "₱" + Number(value || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    var recentOrders = window.Store.getOrders().slice().sort(function (left, right) {
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });
    var alerts = window.Store.getLowStock().slice().sort(function (left, right) {
      return Number(left.stock) - Number(right.stock);
    });
    var sellers = window.Store.getBestSellers().filter(function (seller) {
      return products.some(function (product) {
        return String(product.id) === String(seller.productId);
      });
    }).slice(0, 6);
    var salesTotal = $("#todaySalesTotal");
    var orderCount = $("#todayOrderCount");
    var soldCount = $("#todayProductSold");
    var unitsAvailable = $("#stockUnitsAvailable");
    var lowStockCount = $("#lowStockCount");
    var outOfStockCount = $("#outOfStockCount");

    $$(".card-title").forEach(function (title) {
      if (!/Today/.test(title.textContent)) return;
      title.textContent = /\|/.test(title.textContent)
        ? title.textContent.replace(/\|.*$/, "| " + todayText())
        : title.textContent + " | " + todayText();
    });
    if (salesTotal) salesTotal.textContent = formatDashboardMoney(todaySales.totalSales || 0);
    if (orderCount) orderCount.textContent = String(todaySales.orderCount || 0);
    if (soldCount) soldCount.textContent = String(todaySales.productSold || 0);
    if (unitsAvailable) unitsAvailable.textContent = Number(stockStats.totalUnits || 0).toLocaleString("en-PH");
    if (lowStockCount) lowStockCount.textContent = String(stockStats.lowStockCount || 0);
    if (outOfStockCount) outOfStockCount.textContent = String(stockStats.outOfStockCount || 0);

    var recentOrdersBody = $("#dashboardRecentOrders");
    var recentOrdersWrap = recentOrdersBody && recentOrdersBody.closest(".orders-table-wrap");
    var recentSummary = $("#recentOrdersSummary");
    var renderRecentOrders = function () {
      if (!recentOrdersBody) return;
      var tableHead = recentOrdersWrap && recentOrdersWrap.querySelector("thead");
      var availableHeight = recentOrdersWrap
        ? recentOrdersWrap.clientHeight - (tableHead ? tableHead.getBoundingClientRect().height : 0)
        : 0;
      var rowCount = Math.max(3, Math.min(10, Math.floor(availableHeight / 60)));
      var visibleOrders = recentOrders.slice(0, rowCount);
      recentOrdersBody.innerHTML = visibleOrders.length ? visibleOrders.map(function (order) {
        var items = Array.isArray(order.items) ? order.items : [];
        var itemNames = items.map(function (item) { return item.name; }).filter(Boolean).join(", ") || "—";
        var date = new Date(order.createdAt);
        var dateText = isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric"
        }) + " · " + date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
        var status = String(order.status || "In-Process");
        var statusClass = status.toLowerCase() === "completed" ? "completed" : "in-process";
        var total = Number.isFinite(Number(order.total)) ? Number(order.total) : items.reduce(function (sum, item) {
          return sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
        }, 0);
        return '<tr><td class="order-items" title="' + esc(itemNames) + '">' + esc(itemNames) +
          '</td><td class="order-amount">' + formatDashboardMoney(total) +
          '</td><td><span class="order-status ' + statusClass + '">' + esc(status) +
          '</span></td><td class="order-date muted">' + esc(dateText) + "</td></tr>";
      }).join("") : '<tr><td colspan="4" class="muted">No orders yet</td></tr>';
      if (recentSummary) recentSummary.textContent = visibleOrders.length + " recent orders";
    };
    if (recentOrdersBody) {
      renderRecentOrders();
      if (recentOrdersWrap && typeof window.ResizeObserver === "function") {
        var recentOrdersObserver = new window.ResizeObserver(renderRecentOrders);
        recentOrdersObserver.observe(recentOrdersWrap);
      } else {
        var recentOrdersResizeTimer;
        window.addEventListener("resize", function () {
          window.clearTimeout(recentOrdersResizeTimer);
          recentOrdersResizeTimer = window.setTimeout(renderRecentOrders, 100);
        });
      }
    }

    var alertsContainer = $("#dashboardAlerts");
    if (alertsContainer) {
      alertsContainer.innerHTML = alerts.length ? alerts.map(function (product) {
        var threshold = Math.max(Number(product.lowStockThreshold) || 1, 1);
        var stock = Math.max(Number(product.stock) || 0, 0);
        var severity = stock === 0 || stock <= threshold / 2 ? "red" : "orange";
        var fill = Math.min(100, Math.round(stock / (threshold * 2) * 100));
        var image = product.image || "../assets/logo-small.png";
        return '<a class="alert-row" href="../pages/product-overview.html?id=' + encodeURIComponent(product.id) + '">' +
          '<img src="' + esc(image) + '" alt="" class="alert-img"><div class="alert-info">' +
          '<p class="alert-name">' + esc(product.name) + '</p><p class="alert-type">' + esc(product.category || product.brand || "Product") +
          '</p></div><div class="alert-bar ' + severity + '"><div class="fill" style="width: ' + fill +
          '%"></div><p>Stock Indicator</p></div><div class="alert-units ' + severity +
          '"><span class="units-badge">' + stock + ' Units</span><p>Units Left</p></div></a>';
      }).join("") : '<p class="dashboard-empty">No stock alerts</p>';
      $$("img.alert-img", alertsContainer).forEach(function (image) {
        image.addEventListener("error", function () {
          image.src = "../assets/logo-small.png";
        }, { once: true });
      });
      $$(".alert-bar .fill", alertsContainer).forEach(function (fill) {
        var width = fill.style.width;
        fill.style.width = "0%";
        fill.style.transition = "width .8s ease";
        setTimeout(function () { fill.style.width = width; }, 80);
      });
    }

    var topSellersContainer = $("#dashboardTopSellers");
    if (topSellersContainer) {
      topSellersContainer.innerHTML = sellers.length ? sellers.map(function (seller, index) {
        var product = products.find(function (entry) {
          return String(entry.id) === String(seller.productId);
        });
        var image = product && product.image ? product.image : "../assets/logo-small.png";
        var type = product ? (product.category || product.brand || "") : (seller.quantity + " sold");
        return '<a class="top-item" href="../pages/product-overview.html?id=' + encodeURIComponent(seller.productId) + '">' +
          '<span class="rank">#' + (index + 1) + '</span><img src="' + esc(image) + '" alt="">' +
          '<div><p class="top-name">' + esc(seller.name) + '</p><p class="top-type">' + esc(type) + '</p></div></a>';
      }).join("") : '<p class="dashboard-empty">No sales yet</p>';
      $$(".top-item img", topSellersContainer).forEach(function (image) {
        image.addEventListener("error", function () {
          image.src = "../assets/logo-small.png";
        }, { once: true });
      });
    }

    // search: press Enter to look the product up in the Inventory Hub
    var search = $(".search input");
    if (search) {
      search.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && search.value.trim()) {
          location.href = "../pages/inventory.html?q=" + encodeURIComponent(search.value.trim());
        }
      });
    }

  }

  // ---------------------------------------------------------------
  // 7. INVENTORY HUB (inventory.html)
  // ---------------------------------------------------------------
  function inventoryPage() {
    var tbody = $("table tbody");
    var search = $(".products-head .search input");
    var stats = $$(".hub .stat .num");
    var distributionList = $(".distribution-list");
    var distributionEmpty = $(".distribution-empty");
    var activityList = $(".activities ul");
    var products = window.Store.getProducts();
    var inventoryStats = window.Store.getInventoryStats();
    var availabilityClass = { "In-stock": "in", "Low stock": "low", "Out of stock": "out" };
    var pageSize = 10;
    var currentPage = 1;
    var filterState = { Category: "All", Availability: "All", Min: "", Max: "" };
    var noResults = document.createElement("tr");
    noResults.className = "no-results-row";
    var emptyCell = document.createElement("td");

    stats[0].textContent = inventoryStats.totalUnits.toLocaleString("en-PH");
    stats[1].textContent = inventoryStats.productCount.toLocaleString("en-PH");
    stats[2].textContent = inventoryStats.lowStockCount.toLocaleString("en-PH");
    stats[3].textContent = inventoryStats.outOfStockCount.toLocaleString("en-PH");

    function renderDistribution() {
      var totals = {};
      var totalUnits = inventoryStats.totalUnits;
      products.forEach(function (product) {
        var category = String(product.category || "Other");
        totals[category] = (totals[category] || 0) + (Number(product.stock) || 0);
      });
      var categories = Object.keys(totals);
      distributionList.innerHTML = "";
      distributionEmpty.hidden = categories.length > 0;
      categories.forEach(function (category, index) {
        var share = totalUnits ? Math.round(totals[category] / totalUnits * 100) : 0;
        var row = document.createElement("div");
        row.className = "dist-row " + ["juice", "cartridges", "pods", "mods"][index % 4];
        row.innerHTML =
          '<div class="dist-text"><span>' + esc(category) + '</span><span>' + share + '%</span></div>' +
          '<div class="bar"><div class="fill"></div></div>';
        var fill = $(".fill", row);
        fill.style.width = "0%";
        fill.style.transition = "width .8s ease";
        distributionList.appendChild(row);
        window.setTimeout(function () {
          fill.style.width = share + "%";
        }, 80);
      });
    }

    function renderRecent() {
      var entries = window.Store.getActivity().slice(0, 7);
      activityList.innerHTML = "";
      if (!entries.length) {
        var empty = document.createElement("li");
        empty.className = "activity-empty";
        empty.textContent = "No activities yet.";
        activityList.appendChild(empty);
        return;
      }
      entries.forEach(function (entry) {
        var item = document.createElement("li");
        var avatar = document.createElement("img");
        var type = document.createElement("span");
        var text = document.createElement("span");
        var date = document.createElement("span");
        avatar.src = "../assets/logo-small.png";
        avatar.alt = "";
        type.className = "who";
        type.textContent = entry.userName || "System";
        text.className = "what";
        text.textContent = formatActivityText(entry.text);
        date.className = "time";
        var createdAt = new Date(entry.createdAt);
        date.textContent = isNaN(createdAt.getTime())
          ? ""
          : createdAt.toLocaleDateString("en-US", {
            year: "numeric", month: "short", day: "numeric"
          }) + " · " + createdAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
        item.appendChild(avatar);
        item.appendChild(type);
        item.appendChild(text);
        item.appendChild(date);
        activityList.appendChild(item);
      });
      reshade($$("li", activityList));
    }

    function filteredProducts() {
      var query = search ? search.value.trim().toLowerCase() : "";
      return products.filter(function (product) {
        var category = String(product.category || "Other");
        var availability = window.Store.availability(product);
        var content = [product.name, product.brand, category, product.variation].join(" ").toLowerCase();
        return (!query || content.indexOf(query) !== -1) &&
          (filterState.Category === "All" || category === filterState.Category) &&
          (filterState.Availability === "All" || availability === filterState.Availability) &&
          (filterState.Min === "" || Number(product.price) >= Number(filterState.Min)) &&
          (filterState.Max === "" || Number(product.price) <= Number(filterState.Max));
      });
    }

    function renderProducts() {
      var matches = filteredProducts();
      var pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
      currentPage = Math.min(currentPage, pageCount);
      var start = (currentPage - 1) * pageSize;
      var visible = matches.slice(start, start + pageSize);
      var productCount = $("#inventoryProductCount");
      if (productCount) {
        productCount.textContent = matches.length.toLocaleString("en-PH");
        productCount.setAttribute("aria-label", matches.length + " products");
      }
      tbody.innerHTML = "";
      visible.forEach(function (product) {
        var availability = window.Store.availability(product);
        var image = product.image || "../assets/logo-small.png";
        var priceText = "₱" + (Number(product.price) || 0).toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
        var created = new Date(product.createdAt);
        var dateText = isNaN(created.getTime()) ? "" : created.toLocaleDateString("en-PH", {
          year: "numeric", month: "long", day: "numeric"
        });
        var row = document.createElement("tr");
        row.innerHTML =
          '<td class="left"><div class="product-cell"><img class="product-thumb" src="' + esc(image) +
          '" alt=""><a href="../pages/product-overview.html?id=' + encodeURIComponent(product.id) +
          '" class="product-link" title="' + esc(product.name) + '">' + esc(product.name) + "</a></div></td>" +
          '<td><span class="category-pill" title="' + esc(product.category) + '">' + esc(product.category) + "</span></td>" +
          '<td title="' + esc(priceText) + '">' + priceText + "</td>" +
          "<td>" + esc(product.variation || "") + "</td>" +
          "<td>" + (Number(product.stock) || 0).toLocaleString("en-PH") + "</td>" +
          '<td class="' + availabilityClass[availability] + '"><span class="availability-badge">' + availability + "</span></td>" +
          '<td class="date" title="' + esc(dateText) + '">' + dateText + "</td>";
        tbody.appendChild(row);
      });
      if (!matches.length) {
        noResults.innerHTML = "";
        emptyCell.colSpan = 7;
        emptyCell.textContent = products.length
          ? "No products match your search or filters."
          : "No products yet. Click Add Product to get started.";
        noResults.appendChild(emptyCell);
        tbody.appendChild(noResults);
      }
      var label = $(".pagination span");
      label.textContent = "Page " + currentPage + " of " + pageCount;
      var buttons = $$(".page-btn");
      buttons[0].disabled = currentPage <= 1;
      buttons[1].disabled = currentPage >= pageCount;
    }

    var categoryOptions = ["All"].concat(Array.from(new Set(products.map(function (product) {
      return String(product.category || "Other");
    }))));
    var filterButton = $(".btn-filter");
    filterButton.addEventListener("click", function () {
      togglePopover(filterButton, function (pop) {
        pop.className = "inventory-filter-panel";
        pop.innerHTML =
          '<div class="inventory-filter-field"><label for="inventoryCategory">Category</label><select id="inventoryCategory"></select></div>' +
          '<div class="inventory-filter-field"><label for="inventoryAvailability">Availability</label><select id="inventoryAvailability">' +
          '<option>All</option><option>In-stock</option><option>Low stock</option><option>Out of stock</option></select></div>' +
          '<div class="inventory-filter-field"><label>Price Range</label><div class="inventory-price-range">' +
          '<input id="inventoryMin" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Min">' +
          '<input id="inventoryMax" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Max"></div></div>' +
          '<p class="inventory-filter-error"></p>' +
          '<div class="inventory-filter-actions"><button type="button" class="inventory-filter-reset">Reset</button>' +
          '<button type="button" class="inventory-filter-apply">Apply Filters</button></div>';
        var category = $("#inventoryCategory", pop);
        category.innerHTML = categoryOptions.map(function (option) {
          return '<option value="' + esc(option) + '">' + esc(option) + "</option>";
        }).join("");
        category.value = filterState.Category;
        $("#inventoryAvailability", pop).value = filterState.Availability;
        $("#inventoryMin", pop).value = filterState.Min;
        $("#inventoryMax", pop).value = filterState.Max;
        $(".inventory-filter-apply", pop).addEventListener("click", function () {
          var minValue = $("#inventoryMin", pop).value;
          var maxValue = $("#inventoryMax", pop).value;
          var min = minValue === "" ? null : Number(minValue);
          var max = maxValue === "" ? null : Number(maxValue);
          var error = $(".inventory-filter-error", pop);
          if ((min !== null && min < 0) || (max !== null && max < 0) ||
            (min !== null && max !== null && min > max)) {
            error.textContent = "Minimum price can't be higher than the maximum.";
            return;
          }
          filterState = {
            Category: category.value,
            Availability: $("#inventoryAvailability", pop).value,
            Min: minValue,
            Max: maxValue
          };
          currentPage = 1;
          markInventoryFilters();
          renderProducts();
          closePopover();
        });
        $(".inventory-filter-reset", pop).addEventListener("click", function () {
          filterState = { Category: "All", Availability: "All", Min: "", Max: "" };
          category.value = "All";
          $("#inventoryAvailability", pop).value = "All";
          $("#inventoryMin", pop).value = "";
          $("#inventoryMax", pop).value = "";
          $(".inventory-filter-error", pop).textContent = "";
          currentPage = 1;
          markInventoryFilters();
          renderProducts();
        });
      }, 330);
    });

    function markInventoryFilters() {
      var active = filterState.Category !== "All" || filterState.Availability !== "All" ||
        filterState.Min !== "" || filterState.Max !== "";
      filterButton.classList.toggle("active", active);
      filterButton.setAttribute("aria-pressed", String(active));
    }

    if (search) {
      var query = new URLSearchParams(location.search).get("q");
      if (query) search.value = query;
      search.addEventListener("input", function () {
        currentPage = 1;
        renderProducts();
      });
    }

    var buttons = $$(".page-btn");
    buttons[0].addEventListener("click", function () {
      if (currentPage > 1) {
        currentPage--;
        renderProducts();
      }
    });
    buttons[1].addEventListener("click", function () {
      if (currentPage < Math.ceil(filteredProducts().length / pageSize)) {
        currentPage++;
        renderProducts();
      }
    });

    renderDistribution();
    renderRecent();
    markInventoryFilters();
    renderProducts();

    var inventoryUrl = new URL(window.location.href);
    if (inventoryUrl.searchParams.get("productAdded") === "1") {
      inventoryUrl.searchParams.delete("productAdded");
      window.history.replaceState(
        window.history.state,
        "",
        inventoryUrl.pathname + inventoryUrl.search + inventoryUrl.hash
      );
      toast("Product added successfully.");
    }
  }

  // ---------------------------------------------------------------
  // 8. EDIT PRODUCT LIST (edit-product-list.html)
  // ---------------------------------------------------------------
  function editProductListPage() {
    var search = $(".search input");
    var table = $(".pl-table");
    var emptyState = $(".pl-empty");
    var countChip = $("#plProductCount");
    var showingCount = $("#plShowingCount");
    var filterButton = $(".pl-filters");
    var products = window.Store.getProducts();
    var pageSize = 8;
    var currentPage = 1;
    var filterState = { Category: "All", Availability: "All" };
    var classOf = { "In-stock": "in", "Out of stock": "out", "Low stock": "low" };

    function filteredProducts() {
      var query = search ? search.value.trim().toLowerCase() : "";
      return products.filter(function (product) {
        var category = String(product.category || "Other");
        var availability = window.Store.availability(product);
        var searchable = [product.name, product.brand, category, product.variation].join(" ").toLowerCase();
        return (!query || searchable.indexOf(query) !== -1) &&
          (filterState.Category === "All" || category === filterState.Category) &&
          (filterState.Availability === "All" || availability === filterState.Availability);
      });
    }

    function render() {
      var matches = filteredProducts();
      var pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
      currentPage = Math.min(currentPage, pageCount);
      var start = (currentPage - 1) * pageSize;
      var visible = matches.slice(start, start + pageSize);
      $$(".pl-row:not(.pl-head)", table).forEach(function (row) { row.remove(); });
      emptyState.hidden = matches.length > 0;
      if (countChip) {
        countChip.textContent = matches.length.toLocaleString("en-PH") +
          (matches.length === 1 ? " product" : " products");
      }
      if (showingCount) {
        showingCount.textContent = "Showing " + visible.length.toLocaleString("en-PH") +
          " of " + matches.length.toLocaleString("en-PH") + " products";
      }
      if (!matches.length) {
        emptyState.innerHTML =
          '<div class="pl-empty-content">' +
          '<svg class="pl-empty-icon" viewBox="0 0 24 24" aria-hidden="true">' +
          '<circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5M8 10.8h5.6"></path></svg>' +
          '<p class="pl-empty-message">No products found</p>' +
          '<button class="pl-clear-filters" type="button">Clear filters</button>' +
          '</div>';
      }

      visible.forEach(function (product, index) {
        var availability = window.Store.availability(product);
        var category = String(product.category || "Other");
        var image = esc(product.image || "../assets/logo-small.png").replace(/'/g, "&#39;");
        var price = "₱" + (Number(product.price) || 0).toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
        var row = document.createElement("div");
        row.className = "pl-row";
        if (start + index === matches.length - 1) row.classList.add("last");
        row.innerHTML =
          '<div class="pl-first"><span class="pl-num">' + (start + index + 1) + '.</span></div>' +
          '<div class="pl-product"><img class="pl-product-thumb" src="' + image + '" alt=""><span class="pl-product-name">' +
          esc(product.name) + "</span></div>" +
          '<span><span class="category-pill pl-category-pill">' + esc(category) + "</span></span>" +
          '<span class="pl-price">' + price + "</span>" +
          '<span class="pl-quantity">' + (Number(product.stock) || 0).toLocaleString("en-PH") + "</span>" +
          '<span class="pl-availability ' + classOf[availability] + '"><span class="availability-badge">' +
          availability + "</span></span>" +
          '<div class="pl-action"><a href="../pages/edit-product.html?id=' + encodeURIComponent(product.id) +
          '" class="pl-edit">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4.5-1 10.2-10.2a2.1 2.1 0 0 0-3-3L5.5 15.9 4 20Z"/></svg>' +
          "<span>Edit Product</span></a></div>";
        table.appendChild(row);
        var thumbnail = $(".pl-product-thumb", row);
        thumbnail.onerror = function () {
          thumbnail.onerror = null;
          thumbnail.src = "../assets/logo-small.png";
        };
      });

      $(".pl-page-text").textContent = "Page " + currentPage + " of " + pageCount;
      var buttons = $$(".pl-page-btn");
      buttons[0].disabled = currentPage <= 1;
      buttons[1].disabled = currentPage >= pageCount;
    }

    filterState = makeFilter($(".pl-filters"), [
      { name: "Category", options: ["All"].concat(Array.from(new Set(products.map(function (product) {
        return String(product.category || "Other");
      })))) },
      { name: "Availability", options: ["All", "In-stock", "Out of stock", "Low stock"] }
    ], function (state) {
      filterState = state;
      var filtersActive = state.Category !== "All" || state.Availability !== "All";
      filterButton.classList.toggle("active", filtersActive);
      filterButton.setAttribute("aria-pressed", String(filtersActive));
      filterButton.style.borderColor = "";
      filterButton.style.color = "";
      currentPage = 1;
      render();
    });

    emptyState.addEventListener("click", function (event) {
      if (!event.target.closest(".pl-clear-filters")) return;
      if (search) search.value = "";
      filterState.Category = "All";
      filterState.Availability = "All";
      filterButton.classList.remove("active");
      filterButton.setAttribute("aria-pressed", "false");
      filterButton.style.borderColor = "";
      filterButton.style.color = "";
      currentPage = 1;
      closePopover();
      render();
      if (search) search.focus();
    });

    if (search) {
      search.addEventListener("input", function () {
        currentPage = 1;
        render();
      });
    }

    var buttons = $$(".pl-page-btn");
    buttons[0].addEventListener("click", function () {
      if (currentPage > 1) {
        currentPage--;
        render();
      }
    });
    buttons[1].addEventListener("click", function () {
      if (currentPage < Math.ceil(filteredProducts().length / pageSize)) {
        currentPage++;
        render();
      }
    });
    render();
  }

  // ---------------------------------------------------------------
  // 9. EDIT PRODUCT (edit-product.html)
  // ---------------------------------------------------------------
  function editProductPage() {
    var productId = new URLSearchParams(location.search).get("id");
    var product = productId ? window.Store.getProduct(productId) : null;
    var nameInput = $("#pname");
    var catInput = $("#pcat");
    var varInput = $("#pvar");
    var brandInput = $("#pbrand");
    var priceInput = $("#price");
    var unitsInput = $("#units");
    var alertInput = $("#alert");
    var currentValues = $$(".r-value"); // [0] = current price, [1] = current units
    var numericFields = [
      { input: priceInput, error: $("#priceError"), kind: "price", message: "Enter a valid price (0 or more)." },
      { input: unitsInput, error: $("#unitsError"), kind: "integer", message: "Enter a whole number of units (0 or more)." },
      { input: alertInput, error: $("#alertError"), kind: "integer", message: "Enter a whole low-stock threshold (0 or more)." }
    ];

    if (!product) {
      $(".ep-header h1").textContent = "Product not found";
      $(".ep-buttons").style.display = "none";
      $(".ep-body").style.display = "none";
      var notFoundMessage = $("#editProductNotFound");
      notFoundMessage.hidden = false;
      notFoundMessage.style.display = "block";
      return;
    }

    $(".ep-header h1").textContent = product.name;
    nameInput.value = product.name;
    catInput.value = product.category || "";
    varInput.value = product.variation || "";
    brandInput.value = product.brand || "";
    var currentPrice = window.NumericFieldValidation.safeNonNegative(product.price);
    var currentUnits = window.NumericFieldValidation.safeNonNegative(product.stock);
    var currentAlert = window.NumericFieldValidation.safeNonNegative(product.lowStockThreshold);
    currentValues[0].textContent = "₱" + currentPrice.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    currentValues[1].textContent = currentUnits.toLocaleString("en-PH");
    priceInput.value = currentPrice;
    unitsInput.value = currentUnits;
    alertInput.value = currentAlert;
    numericFields.forEach(function (field) {
      field.lastValid = String(field.input.value);
    });
    var overviewUrl = "../pages/product-overview.html?id=" + encodeURIComponent(product.id);
    var productListUrl = "../pages/edit-product-list.html";
    $(".ep-back").href = productListUrl;
    $(".btn-cancel").href = productListUrl;
    $(".btn-save").href = overviewUrl;

    // --- Upload / Remove photo ---
    var photo = $(".ep-photo img");
    var placeholder = "../assets/logo-small.png";
    photo.src = product.image || placeholder;
    photo.alt = product.image ? product.name : "No product image available";
    photo.onerror = function () {
      photo.onerror = null;
      photo.src = placeholder;
      photo.alt = "No product image available";
    };
    var picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif";
    var pendingImage = product.image || placeholder;
    var imageRemoved = false;

    $(".upload").addEventListener("click", function (e) {
      e.preventDefault();
      picker.value = "";
      picker.click();
    });

    picker.addEventListener("change", function () {
      var file = picker.files[0];
      if (!file) return;
      var allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (allowedTypes.indexOf(file.type) === -1) {
        toast("Please choose a JPG, JPEG, PNG, WEBP, or GIF image.");
        picker.value = "";
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        toast("The selected image exceeds the 2MB limit.");
        picker.value = "";
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        pendingImage = String(reader.result || placeholder);
        imageRemoved = false;
        photo.src = pendingImage;
        photo.alt = product.name || "Selected product image";
      };
      reader.onerror = function () {
        toast("Could not read the selected image.");
      };
      reader.readAsDataURL(file);
      picker.value = "";
    });

    $(".remove").addEventListener("click", function (e) {
      e.preventDefault();
      imageRemoved = true;
      pendingImage = placeholder;
      picker.value = "";
      photo.src = placeholder;
      photo.alt = "No product image available";
    });

    // --- Save button ---
    function bad(input, message) {
      input.style.borderColor = "#e11d1d";
      input.focus();
      toast(message);
    }

    function numericErrorMessage(field, code) {
      if (code === "negative") return "Value cannot be negative.";
      if (code === "integer") return "Enter a whole number.";
      if (code === "precision") return "Use no more than 2 decimal places.";
      return field.message;
    }

    function clearNumericError(field) {
      field.error.textContent = "";
      field.input.style.borderColor = "";
    }

    function showNumericError(field, message) {
      field.error.textContent = message;
      field.input.style.borderColor = "#e11d1d";
    }

    function syncMinusButton(input) {
      var minusButton = document.querySelector('.step[data-target="' + input.id + '"][data-step="-1"]');
      if (!minusButton) return;
      var value = Number(input.value);
      var atMinimum = !Number.isFinite(value) || value <= 0;
      minusButton.disabled = atMinimum;
      minusButton.setAttribute("aria-disabled", atMinimum ? "true" : "false");
    }

    numericFields.forEach(function (field) {
      field.input.addEventListener("keydown", function (event) {
        if (["-", "+", "e", "E"].indexOf(event.key) !== -1) event.preventDefault();
      });
      field.input.addEventListener("wheel", function (event) {
        event.preventDefault();
      }, { passive: false });
      field.input.addEventListener("paste", function (event) {
        event.preventDefault();
        var pasted = event.clipboardData ? event.clipboardData.getData("text") : "";
        field.input.value = window.NumericFieldValidation.sanitize(pasted, field.kind);
        field.input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      field.input.addEventListener("input", function () {
        if (!field.input.validity.badInput) {
          field.input.value = window.NumericFieldValidation.sanitize(field.input.value, field.kind);
        }
        var code = field.input.validity.badInput
          ? "invalid"
          : window.NumericFieldValidation.validate(field.input.value, field.kind);
        if (!code) {
          field.lastValid = field.input.value;
          clearNumericError(field);
        } else if (code !== "empty") {
          showNumericError(field, numericErrorMessage(field, code));
        } else {
          clearNumericError(field);
        }
        syncMinusButton(field.input);
      });
      field.input.addEventListener("blur", function () {
        var code = field.input.validity.badInput
          ? "invalid"
          : window.NumericFieldValidation.validate(field.input.value, field.kind);
        if (code) {
          field.input.value = field.lastValid || "0";
          showNumericError(field, numericErrorMessage(field, code));
        } else {
          field.lastValid = field.input.value;
          clearNumericError(field);
        }
        syncMinusButton(field.input);
      });
      syncMinusButton(field.input);
    });

    [nameInput, catInput, varInput, brandInput].forEach(function (input) {
      input.addEventListener("input", function () { input.style.borderColor = ""; });
    });

    document.querySelectorAll(".step").forEach(function (button) {
      button.addEventListener("click", function () {
        if (button.disabled || button.getAttribute("aria-disabled") === "true") return;
        var input = document.getElementById(button.dataset.target);
        if (!input) return;
        var current = Number(input.value);
        var base = Number.isFinite(current) && current >= 0 ? current : 0;
        var step = Number(button.dataset.step);
        if (step < 0 && base <= 0) {
          syncMinusButton(input);
          return;
        }
        var next = Math.max(0, base + step);
        input.value = input.id === "price" ? next.toFixed(2) : String(Math.round(next));
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });

    function validateNumericFields() {
      var firstInvalid = null;
      numericFields.forEach(function (field) {
        var code = field.input.validity.badInput
          ? "invalid"
          : window.NumericFieldValidation.validate(field.input.value, field.kind);
        if (code) {
          showNumericError(field, numericErrorMessage(field, code));
          firstInvalid = firstInvalid || field;
        } else {
          field.lastValid = field.input.value;
          clearNumericError(field);
        }
        syncMinusButton(field.input);
      });
      if (firstInvalid) {
        firstInvalid.input.focus();
        return false;
      }
      return true;
    }

    function saveProductChanges() {
      var name = nameInput.value.trim();

      if (!name) return bad(nameInput, "Product name can't be empty.");
      if (!validateNumericFields()) return;

      var price = Number(priceInput.value);
      var units = Number(unitsInput.value);
      var alertLevel = Number(alertInput.value);

      var changes = {
        name: name,
        category: catInput.value.trim(),
        variation: varInput.value.trim(),
        brand: brandInput.value.trim(),
        price: price,
        stock: units,
        lowStockThreshold: alertLevel,
        image: imageRemoved ? placeholder : pendingImage
      };
      var result = window.Store.updateProduct(productId, changes);
      if (!result.ok) {
        toast(result.error || "Could not update the product.");
        return;
      }
      location.href = "../pages/product-overview.html?id=" + encodeURIComponent(productId);
    }

    var saveDialog = $("#saveProductConfirmDialog");
    $(".btn-save").addEventListener("click", function (e) {
      e.preventDefault();
      if (!validateNumericFields()) return;
      saveDialog.showModal();
    });

    $("#cancelSaveProduct").addEventListener("click", function () {
      saveDialog.close();
    });

    $("#confirmSaveProduct").addEventListener("click", function () {
      saveDialog.close();
      saveProductChanges();
    });
  }

  // ---------------------------------------------------------------
  // 10. PRODUCT OVERVIEW (product-overview.html)
  // ---------------------------------------------------------------
  function productOverviewPage() {
    var productId = new URLSearchParams(location.search).get("id");
    var product = productId ? window.Store.getProduct(productId) : null;
    var overviewCard = $("#productOverviewCard");
    var notFound = $("#productNotFound");
    var removeButton = $("#removeProductButton");
    var editButton = $("#editProductButton");
    var removeModal = $("#removeProductModal");
    var confirmText = $("#removeProductConfirmText");
    var warning = $("#removeProductWarning");
    var errorMessage = $("#removeProductError");

    if (!product) {
      overviewCard.hidden = true;
      notFound.hidden = false;
      removeButton.hidden = true;
      editButton.hidden = true;
      return;
    }
    function displayValue(value) {
      return value === null || value === undefined || String(value).trim() === "" ? "—" : String(value);
    }

    overviewCard.hidden = false;
    notFound.hidden = true;
    $(".ph-title").textContent = displayValue(product.name);
    var editProductUrl = "../pages/edit-product.html?id=" + encodeURIComponent(product.id);
    $(".go-back").href = editProductUrl;
    editButton.href = editProductUrl;
    $$(".ph-tabs .tab").forEach(function (tab, index) {
      tab.href = "../pages/" + (index === 0 ? "product-overview.html" : "product-history.html") +
        "?id=" + encodeURIComponent(product.id);
    });

    var currentUser = window.Store.currentUser();
    removeButton.hidden = !currentUser || currentUser.role !== "Admin";

    $$(".ov-list .item").forEach(function (item) {
      var key = $(".k", item).textContent.trim();
      var value = $(".v", item);

      if (key === "Product name") value.textContent = displayValue(product.name);
      if (key === "Product Category") value.textContent = displayValue(product.category);
      if (key === "Variation") value.textContent = displayValue(product.variation);
      if (key === "Date Added") {
        var created = product.createdAt ? new Date(product.createdAt) : null;
        value.textContent = !created || isNaN(created.getTime()) ? "—" :
          created.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" }) +
          " | " + created.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
      }
      if (key === "Product Brand") value.textContent = displayValue(product.brand);
      if (key === "Last Updated") {
        var updated = product.updatedAt ? new Date(product.updatedAt) : null;
        value.textContent = !updated || isNaN(updated.getTime()) ? "—" :
          updated.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" }) +
          " | " + updated.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
      }
    });

    $$(".side-row").forEach(function (row) {
      var key = $(".k", row).textContent.trim();
      var value = $(".v", row);
      if (key === "Price") {
        var price = product.price;
        value.textContent = price === null || price === undefined ||
          (typeof price === "string" && price.trim() === "") || !Number.isFinite(Number(price))
          ? "—"
          : "₱" + Number(price).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      }
      if (key === "In-Stock") {
        var stock = product.stock;
        value.textContent = stock === null || stock === undefined ||
          (typeof stock === "string" && stock.trim() === "") || !Number.isFinite(Number(stock))
          ? "—"
          : Number(stock).toLocaleString("en-PH");
      }
    });

    var image = $("#productImage");
    var placeholder = "../assets/logo-small.png";
    var hasProductImage = typeof product.image === "string" && product.image.trim();
    image.src = hasProductImage ? product.image : placeholder;
    image.alt = hasProductImage ? (product.name || "Product image") : "No product image available";
    image.onerror = function () {
      image.onerror = null;
      image.src = placeholder;
      image.alt = "No product image available";
    };

    removeButton.addEventListener("click", function () {
      var user = window.Store.currentUser();
      if (!user || user.role !== "Admin") {
        removeButton.hidden = true;
        return;
      }
      var hasUnfinishedOrder = window.Store.getOrders().some(function (order) {
        return order && String(order.status || "").toLowerCase() === "in-process" &&
          Array.isArray(order.items) && order.items.some(function (item) {
            return item && String(item.productId) === String(product.id);
          });
      });
      confirmText.textContent = "Remove " + (product.name || "—") + "? This cannot be undone.";
      warning.hidden = !hasUnfinishedOrder;
      errorMessage.hidden = true;
      errorMessage.textContent = "";
      removeModal.hidden = false;
      $("#cancelRemoveProduct").focus();
    });

    function closeRemoveModal() {
      removeModal.hidden = true;
      removeButton.focus();
    }

    $("#cancelRemoveProduct").addEventListener("click", closeRemoveModal);
    removeModal.addEventListener("click", function (event) {
      if (event.target === removeModal) closeRemoveModal();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !removeModal.hidden) {
        event.preventDefault();
        closeRemoveModal();
      }
    });
    $("#confirmRemoveProduct").addEventListener("click", function () {
      var result = window.Store.deleteProduct(product.id);
      if (!result.ok) {
        errorMessage.textContent = result.error || "Could not remove the product.";
        errorMessage.hidden = false;
        return;
      }
      removeModal.hidden = true;
      toast("Product removed: " + (result.productName || product.name));
      window.setTimeout(function () {
        location.href = "../pages/inventory.html";
      }, 900);
    });
  }

  // ---------------------------------------------------------------
  // 11. PRODUCT HISTORY (product-history.html)
  // ---------------------------------------------------------------
  function productHistoryPage() {
    var productId = new URLSearchParams(location.search).get("id");
    var product = productId ? window.Store.getProduct(productId) : null;
    var list = $(".history-box");
    list.innerHTML = "";
    if (!product) {
      $(".ph-title").textContent = "Product not found";
      return;
    }

    $(".ph-title").textContent = product.name;
    $$(".ph-tabs .tab").forEach(function (tab, index) {
      tab.href = "../pages/" + (index === 0 ? "product-overview.html" : "product-history.html") +
        "?id=" + encodeURIComponent(product.id);
    });

    getActivity()
      .filter(function (entry) { return String(entry.productId) === String(product.id); })
      .forEach(function (entry) {
        var li = document.createElement("li");
        var user = document.createElement("div");
        user.className = "h-user";
        var avatar = document.createElement("img");
        avatar.src = "../assets/logo-small.png";
        avatar.alt = "";
        var actor = document.createElement("span");
        actor.textContent = entry.type || "Activity";
        user.appendChild(avatar);
        user.appendChild(actor);
        var text = document.createElement("p");
        text.className = "h-text";
        text.textContent = entry.short || entry.full || "";
        var date = document.createElement("span");
        date.className = "h-time";
        var createdAt = new Date(entry.time);
        date.textContent = isNaN(createdAt.getTime()) ? "" : createdAt.toLocaleDateString("en-PH", {
          year: "numeric", month: "long", day: "numeric"
        });
        li.appendChild(user);
        li.appendChild(text);
        li.appendChild(date);
        list.appendChild(li);
      });

    if (!list.children.length) {
      var empty = document.createElement("li");
      empty.textContent = "No product activity yet.";
      list.appendChild(empty);
    }
    reshade($$("li", list));
  }

  // ---------------------------------------------------------------
  // 12. ACTIVITY LOG (activity-log.html)
  // ---------------------------------------------------------------
  function activityLogPage() {
    var list = $(".al-list");
    var search = $(".al-search input");
    var countChip = $(".al-count-chip");
    var showingCount = $(".al-showing");
    var dateRangeControl = $(".date-range-control");
    var dateRangeButton = $("#dateRangeButton");
    var dateRangeLabel = $("#dateRangeLabel");
    var clearDateRangeButton = $("#clearDateRangeButton");
    var dateFrom = "";
    var dateTo = "";
    var dateRangePanel = null;

    function appendEmphasizedText(container, text, productName) {
      var matches = [];
      var orderIds = /#[A-Z0-9-]+/gi;
      var match;

      while ((match = orderIds.exec(text)) !== null) {
        matches.push({ start: match.index, end: match.index + match[0].length });
      }

      var name = String(productName || "");
      if (name) {
        var nameIndex = text.indexOf(name);
        while (nameIndex !== -1) {
          matches.push({ start: nameIndex, end: nameIndex + name.length });
          nameIndex = text.indexOf(name, nameIndex + name.length);
        }
      }

      matches.sort(function (a, b) {
        return a.start - b.start || b.end - a.end;
      });

      var position = 0;
      matches.forEach(function (item) {
        if (item.start < position) return;
        container.appendChild(document.createTextNode(text.slice(position, item.start)));
        var strong = document.createElement("strong");
        strong.textContent = text.slice(item.start, item.end);
        container.appendChild(strong);
        position = item.end;
      });
      container.appendChild(document.createTextNode(text.slice(position)));
    }

    var actionIcons = {
      created: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
      updated: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/></svg>',
      added: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
      completed: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
      deleted: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
      neutral: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/></svg>'
    };

    function formatDateRangeValue(value) {
      return new Date(value + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
    }

    function updateDateRangeControl() {
      var hasDateRange = Boolean(dateFrom || dateTo);
      var label = "Date Range";
      if (dateFrom && dateTo && dateFrom === dateTo) {
        label = formatDateRangeValue(dateFrom);
      } else if (hasDateRange) {
        label = (dateFrom ? formatDateRangeValue(dateFrom) : "Any date") + " – " +
          (dateTo ? formatDateRangeValue(dateTo) : "Any date");
      }
      dateRangeControl.classList.toggle("has-clear", hasDateRange);
      dateRangeButton.classList.toggle("is-active", hasDateRange);
      dateRangeButton.setAttribute("aria-expanded", String(Boolean(dateRangePanel)));
      dateRangeLabel.textContent = label;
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
      var startInput = panel.querySelector("#dateRangeStart");
      var endInput = panel.querySelector("#dateRangeEnd");
      var error = panel.querySelector(".date-range-error");
      var applyButton = panel.querySelector(".date-range-apply");
      var invalid = Boolean(startInput.value && endInput.value && startInput.value > endInput.value);
      error.textContent = invalid ? "Start date can't be after end date." : "";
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
      dateRangePanel.setAttribute("aria-label", "Select date range");
      dateRangePanel.innerHTML =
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
        var presetButton = event.target.closest("[data-preset]");
        if (presetButton) {
          var today = new Date();
          today.setHours(0, 0, 0, 0);
          var start = "";
          var end = "";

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
              var weekStart = new Date(today);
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
          applyFilters();
          closeDateRangePanel();
        } else if (event.target.closest(".date-range-apply")) {
          if (!updateDateRangeValidation(dateRangePanel)) return;
          dateFrom = dateRangePanel.querySelector("#dateRangeStart").value;
          dateTo = dateRangePanel.querySelector("#dateRangeEnd").value;
          applyFilters();
          closeDateRangePanel();
        }
      });

      document.addEventListener("click", onDateRangeOutsideClick);
      document.addEventListener("keydown", onDateRangeKeydown);
      dateRangePanel.querySelector(".date-range-preset").focus();
    }

    var rows = document.createDocumentFragment();
    window.Store.getActivity().forEach(function (entry) {
      var row = document.createElement("div");
      row.className = "al-row";
      row.dataset.createdAt = entry.createdAt || "";
      var user = document.createElement("div");
      user.className = "c-user";
      var avatar = document.createElement("img");
      avatar.setAttribute("width", "40");
      avatar.setAttribute("height", "40");
      avatar.loading = "eager";
      avatar.decoding = "async";
      avatar.onerror = function () {
        avatar.onerror = null;
        avatar.src = "../assets/logo-big.png";
      };
      avatar.src = "../assets/logo-small.png";
      avatar.alt = "";
      var actor = document.createElement("span");
      actor.className = "al-user-name";
      actor.textContent = entry.userName || "System";
      actor.title = actor.textContent;
      user.appendChild(avatar);

      var sourceText = String(entry.text || "");
      var actionType = "neutral";
      if (/\bcompleted\b/i.test(sourceText)) actionType = "completed";
      else if (/\bcreated\b/i.test(sourceText)) actionType = "created";
      else if (/\bupdated\b/i.test(sourceText)) actionType = "updated";
      else if (/\badded\b/i.test(sourceText)) actionType = "added";
      else if (/\bdeleted\b|\bremoved\b/i.test(sourceText)) actionType = "deleted";
      row.classList.add("action-" + actionType);

      var activity = document.createElement("p");
      activity.className = "c-activity";
      var formattedText = formatActivityText(sourceText);
      activity.title = formattedText;
      var activityIcon = document.createElement("span");
      activityIcon.className = "al-action-icon";
      activityIcon.setAttribute("aria-hidden", "true");
      activityIcon.innerHTML = actionIcons[actionType];
      var activityCopy = document.createElement("span");
      activityCopy.className = "al-activity-copy";
      appendEmphasizedText(activityCopy, formattedText, entry.productName);
      activity.append(activityIcon, activityCopy);
      var content = document.createElement("div");
      content.className = "al-entry-content";
      var meta = document.createElement("div");
      meta.className = "al-entry-meta";
      var date = document.createElement("span");
      date.className = "c-date";
      var createdAt = new Date(entry.createdAt);
      date.textContent = isNaN(createdAt.getTime()) ? "—" : createdAt.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
      }) + " · " + createdAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      date.title = date.textContent;
      meta.append(actor, document.createTextNode(" · "), date);
      content.append(activity, meta);
      row.append(user, content);
      rows.appendChild(row);
    });
    list.appendChild(rows);

    var noResults = document.createElement("div");
    noResults.className = "al-empty";
    noResults.style.display = "none";
    var emptyIcon = document.createElement("span");
    emptyIcon.className = "al-empty-icon";
    emptyIcon.setAttribute("aria-hidden", "true");
    emptyIcon.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    var emptyMessage = document.createElement("p");
    emptyMessage.className = "al-empty-message";
    emptyMessage.textContent = "No activities found";
    var clearFilters = document.createElement("button");
    clearFilters.type = "button";
    clearFilters.className = "al-clear-filters";
    clearFilters.textContent = "Clear filters";
    clearFilters.addEventListener("click", function () {
      search.value = "";
      dateFrom = "";
      dateTo = "";
      if (dateRangePanel) closeDateRangePanel();
      else updateDateRangeControl();
      applyFilters();
    });
    noResults.append(emptyIcon, emptyMessage, clearFilters);
    list.appendChild(noResults);
    var totalCount = $$(".al-row", list).length;
    countChip.textContent = totalCount + " " + (totalCount === 1 ? "activity" : "activities");

    function applyFilters() {
      var q = search.value.trim().toLowerCase();
      var shown = [];
      var startTime = dateFrom ? new Date(dateFrom + "T00:00:00").getTime() : null;
      var endTime = dateTo ? new Date(dateTo + "T23:59:59.999").getTime() : null;

      $$(".al-row", list).forEach(function (row) {
        var timestamp = new Date(row.dataset.createdAt).getTime();
        var validDate = !isNaN(timestamp);
        var matchesDate = startTime === null && endTime === null ||
          validDate && (startTime === null || timestamp >= startTime) &&
          (endTime === null || timestamp <= endTime);
        var okSearch = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
        var show = okSearch && matchesDate;
        row.style.display = show ? "" : "none";
        if (show) shown.push(row);
      });

      reshade(shown);
      noResults.style.display = shown.length === 0 ? "flex" : "none";
      countChip.textContent = shown.length + " " + (shown.length === 1 ? "activity" : "activities");
      showingCount.textContent = "Showing " + shown.length + " of " + totalCount +
        " " + (totalCount === 1 ? "activity" : "activities");
    }

    dateRangeButton.addEventListener("click", openDateRangePanel);
    clearDateRangeButton.addEventListener("click", function () {
      dateFrom = "";
      dateTo = "";
      if (dateRangePanel) closeDateRangePanel();
      else {
        updateDateRangeControl();
        dateRangeButton.focus();
      }
      applyFilters();
    });

    search.addEventListener("input", applyFilters);
    updateDateRangeControl();
    applyFilters();
  }

  // ---------------------------------------------------------------
  // 13. START: run the code for the page that is open
  // ---------------------------------------------------------------
  function startPage() {
    if (page === "index.html") {
      loginPage();
    } else {
      setupSharedParts();
    }

    if (page === "dashboard.html") dashboardPage();
    if (page === "inventory.html") inventoryPage();
    if (page === "edit-product-list.html") editProductListPage();
    if (page === "edit-product.html") editProductPage();
    if (page === "product-overview.html") productOverviewPage();
    if (page === "product-history.html") productHistoryPage();
    if (page === "activity-log.html") activityLogPage();
  }

  if (page === "index.html" || document.body.classList.contains("app-view")) {
    startPage();
  } else {
    document.addEventListener("DOMContentLoaded", startPage, { once: true });
  }
})();
