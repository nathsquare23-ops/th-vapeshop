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
        full: entry.text,
        short: entry.shortText || entry.text,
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
    }).slice(0, 3);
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
    if (recentOrdersBody) {
      recentOrdersBody.innerHTML = recentOrders.length ? recentOrders.map(function (order) {
        var items = Array.isArray(order.items) ? order.items : [];
        var itemNames = items.map(function (item) { return item.name; }).filter(Boolean).join(", ") || "—";
        var quantity = items.reduce(function (sum, item) { return sum + (Number(item.quantity) || 0); }, 0);
        var date = new Date(order.createdAt);
        var dateText = isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
        var status = String(order.status || "In-Process");
        var badge = status === "Completed" ? "approved" : "pending";
        var total = Number.isFinite(Number(order.total)) ? Number(order.total) : items.reduce(function (sum, item) {
          return sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
        }, 0);
        return "<tr><td class=\"muted\">" + esc(order.id) + "</td><td>" + esc(itemNames) + "</td><td>" +
          quantity + "</td><td class=\"muted\">" + esc(dateText) + "</td><td>" + formatDashboardMoney(total) +
          "</td><td><span class=\"badge " + badge + "\">" + esc(status) + "</span></td></tr>";
      }).join("") : '<tr><td colspan="6" class="muted">No orders yet. Create one from New Order.</td></tr>';
    }
    var recentSummary = $("#recentOrdersSummary");
    if (recentSummary) recentSummary.textContent = recentOrders.length + " recent orders";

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
        text.textContent = entry.text || "";
        date.className = "time";
        var createdAt = new Date(entry.createdAt);
        date.textContent = isNaN(createdAt.getTime())
          ? ""
          : createdAt.toLocaleString("en-PH", {
            year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit"
          });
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
      tbody.innerHTML = "";
      visible.forEach(function (product) {
        var availability = window.Store.availability(product);
        var created = new Date(product.createdAt);
        var dateText = isNaN(created.getTime()) ? "" : created.toLocaleDateString("en-PH", {
          year: "numeric", month: "long", day: "numeric"
        });
        var row = document.createElement("tr");
        row.innerHTML =
          '<td class="left"><a href="../pages/product-overview.html?id=' + encodeURIComponent(product.id) + '" class="product-link">' + esc(product.name) + "</a></td>" +
          "<td>" + esc(product.category) + "</td>" +
          "<td>₱" + (Number(product.price) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "</td>" +
          "<td>" + esc(product.variation || "") + "</td>" +
          "<td>" + (Number(product.stock) || 0).toLocaleString("en-PH") + "</td>" +
          '<td class="' + availabilityClass[availability] + '">' + availability + "</td>" +
          '<td class="date">' + dateText + "</td>";
        tbody.appendChild(row);
      });
      if (!matches.length) {
        noResults.innerHTML = "";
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
      filterButton.style.borderColor = active ? "#1565d8" : "";
      filterButton.style.color = active ? "#1565d8" : "";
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
  }

  // ---------------------------------------------------------------
  // 8. EDIT PRODUCT LIST (edit-product-list.html)
  // ---------------------------------------------------------------
  function editProductListPage() {
    var search = $(".search input");
    var table = $(".pl-table");
    var emptyState = $(".pl-empty");
    var products = window.Store.getProducts();
    var pageSize = 5;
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
      $$(".pl-row:not(.pl-head)", table).forEach(function (row) { row.remove(); });
      emptyState.hidden = matches.length > 0;
      if (!matches.length) {
        emptyState.textContent = products.length ? "No products match the selected filters." : "No products yet.";
      }

      matches.slice((currentPage - 1) * pageSize, currentPage * pageSize).forEach(function (product, index) {
        var availability = window.Store.availability(product);
        var row = document.createElement("div");
        row.className = "pl-row";
        if ((currentPage - 1) * pageSize + index === matches.length - 1) row.classList.add("last");
        row.innerHTML =
          '<div class="pl-first"><span class="pl-num">' + ((currentPage - 1) * pageSize + index + 1) + '.</span><img src="../assets/logo-small.png" alt=""></div>' +
          "<span>" + esc(product.name) + "</span>" +
          "<span>" + esc(product.category) + "</span>" +
          "<span>₱" + (Number(product.price) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "</span>" +
          "<span>" + (Number(product.stock) || 0).toLocaleString("en-PH") + "</span>" +
          '<span class="' + classOf[availability] + '">' + availability + "</span>" +
          '<div class="pl-action"><a href="../pages/edit-product.html?id=' + encodeURIComponent(product.id) + '" class="pl-edit">Edit Product</a></div>';
        table.appendChild(row);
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
      currentPage = 1;
      render();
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
    currentValues[0].textContent = "₱" + (Number(product.price) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    currentValues[1].textContent = (Number(product.stock) || 0).toLocaleString("en-PH");
    priceInput.value = Number(product.price) || 0;
    unitsInput.value = Number(product.stock) || 0;
    alertInput.value = product.lowStockThreshold === null || product.lowStockThreshold === undefined ||
      !Number.isFinite(Number(product.lowStockThreshold)) ? "" : Number(product.lowStockThreshold);
    var overviewUrl = "../pages/product-overview.html?id=" + encodeURIComponent(product.id);
    $(".btn-cancel").href = overviewUrl;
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
    picker.accept = "image/*";

    $(".upload").addEventListener("click", function (e) {
      e.preventDefault();
      picker.click();
    });

    picker.addEventListener("change", function () {
      var file = picker.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () { photo.src = reader.result; };
      reader.readAsDataURL(file);
    });

    $(".remove").addEventListener("click", function (e) {
      e.preventDefault();
      photo.src = "data:image/svg+xml;utf8," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="110" height="110"><rect width="110" height="110" fill="#e5e5e5"/></svg>'
      );
    });

    // --- Save button ---
    function bad(input, message) {
      input.style.borderColor = "#e11d1d";
      input.focus();
      toast(message);
    }

    [nameInput, priceInput, unitsInput, alertInput].forEach(function (input) {
      input.addEventListener("input", function () { input.style.borderColor = ""; });
    });

    $(".btn-save").addEventListener("click", function (e) {
      e.preventDefault();

      var name = nameInput.value.trim();
      var price = parseFloat(priceInput.value);
      var units = parseInt(unitsInput.value, 10);
      var alertLevel = parseInt(alertInput.value, 10);

      if (!name) return bad(nameInput, "Product name can't be empty.");
      if (isNaN(price) || price < 0) return bad(priceInput, "Please enter a valid price (0 or more).");
      if (isNaN(units) || units < 0) return bad(unitsInput, "Units can't be negative.");
      if (isNaN(alertLevel) || alertLevel < 0) return bad(alertInput, "Low stock level can't be negative.");

      var changes = {
        name: name,
        category: catInput.value.trim(),
        variation: varInput.value.trim(),
        brand: brandInput.value.trim(),
        price: price,
        stock: units,
        lowStockThreshold: alertLevel
      };
      var result = window.Store.updateProduct(productId, changes);
      if (!result.ok) {
        toast(result.error || "Could not update the product.");
        return;
      }
      location.href = "../pages/product-overview.html?id=" + encodeURIComponent(productId);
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
    editButton.href = "../pages/edit-product.html?id=" + encodeURIComponent(product.id);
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
    var filterState = { Date: "All" };

    window.Store.getActivity().forEach(function (entry) {
      var row = document.createElement("div");
      row.className = "al-row";
      row.dataset.createdAt = entry.createdAt || "";
      var user = document.createElement("div");
      user.className = "c-user";
      var avatar = document.createElement("img");
      avatar.src = "../assets/logo-small.png";
      avatar.alt = "";
      var actor = document.createElement("span");
      actor.textContent = entry.userName || "System";
      user.append(avatar, actor);
      var activity = document.createElement("p");
      activity.className = "c-activity";
      activity.textContent = entry.text || "";
      var date = document.createElement("span");
      date.className = "c-date";
      var createdAt = new Date(entry.createdAt);
      date.textContent = isNaN(createdAt.getTime()) ? "—" : createdAt.toLocaleString("en-PH", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
      });
      row.append(user, activity, date);
      list.appendChild(row);
    });

    var noResults = document.createElement("div");
    noResults.textContent = "No activity found.";
    noResults.style.cssText = "display:none;padding:40px;text-align:center;font-size:22px;color:#777;";
    list.appendChild(noResults);

    function applyFilters() {
      var q = search.value.trim().toLowerCase();
      var shown = [];
      var now = new Date();
      var today = new Date(now);
      today.setHours(0, 0, 0, 0);
      var tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      var sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

      $$(".al-row", list).forEach(function (row) {
        var timestamp = new Date(row.dataset.createdAt).getTime();
        var validDate = !isNaN(timestamp);
        var matchesDate = filterState.Date === "All" ||
          (filterState.Date === "Today" && validDate && timestamp >= today.getTime() && timestamp < tomorrow.getTime()) ||
          (filterState.Date === "Last 7 days" && validDate && timestamp >= sevenDaysAgo && timestamp <= now.getTime()) ||
          (filterState.Date === "Older" && validDate && timestamp < sevenDaysAgo);
        var okSearch = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
        var show = okSearch && matchesDate;
        row.style.display = show ? "" : "none";
        if (show) shown.push(row);
      });

      reshade(shown);
      noResults.style.display = shown.length === 0 ? "block" : "none";
    }

    filterState = makeFilter($(".al-filters"), [
      { name: "Date", options: ["All", "Today", "Last 7 days", "Older"] }
    ], function (state) {
      filterState = state;
      applyFilters();
    });

    search.addEventListener("input", applyFilters);
    applyFilters();
  }

  // ---------------------------------------------------------------
  // 13. START: run the code for the page that is open
  // ---------------------------------------------------------------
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
})();
