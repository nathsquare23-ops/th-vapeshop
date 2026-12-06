// Shared sign-in, navigation, and logout behavior for the whole demo.
(function () {
  "use strict";

  var currentFile = window.location.pathname.split("/").pop() || "index.html";
  var isLoginPage = currentFile === "index.html";
  var isPagesFolder = /\/pages\/[^/]+$/i.test(window.location.pathname);
  var rootPath = isPagesFolder ? "../" : "./";

  // Keep the demo pages private until the login form has been used.
  if (!isLoginPage && (!window.Store || !window.Store.isLoggedIn())) {
    window.location.replace(rootPath + "index.html");
    return;
  }

  if (isLoginPage) {
    return;
  }

  var loggedInUser = window.Store.currentUser();
  var isAdmin = loggedInUser && String(loggedInUser.role).toLowerCase() === "admin";

  if (!isAdmin && /^settings(?:-|\.)/.test(currentFile)) {
    window.location.replace(rootPath + "pages/dashboard.html");
    return;
  }

  var logoPreload = document.createElement("link");
  logoPreload.rel = "preload";
  logoPreload.as = "image";
  logoPreload.href = rootPath + "assets/logo-small.png";
  logoPreload.setAttribute("fetchpriority", "high");
  document.head.appendChild(logoPreload);

  var fontPreload = document.createElement("link");
  fontPreload.rel = "preload";
  fontPreload.as = "font";
  fontPreload.type = "font/woff2";
  fontPreload.href = "https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfAZ9hiA.woff2";
  fontPreload.crossOrigin = "anonymous";
  document.head.appendChild(fontPreload);

  function esc(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  window.THUI = {
    confirm: function (options) {
      options = options || {};
      var old = document.querySelector(".thui-confirm-overlay");
      if (old) old.remove();
      var tone = options.tone === "green" || options.tone === "blue" ? options.tone : "red";
      var returnFocus = options.returnFocus;
      var overlay = document.createElement("div");
      overlay.className = "thui-confirm-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-labelledby", "thui-confirm-message");
      overlay.innerHTML =
        '<div class="thui-confirm-card"><div class="thui-confirm-message" id="thui-confirm-message"></div>' +
        '<div class="thui-confirm-actions"><button type="button" class="thui-confirm-cancel">Cancel</button>' +
        '<button type="button" class="thui-confirm-ok thui-confirm-' + tone + '">Confirm</button></div></div>';
      overlay.querySelector(".thui-confirm-message").textContent = options.message || "";
      document.body.appendChild(overlay);
      var cancel = overlay.querySelector(".thui-confirm-cancel");
      var ok = overlay.querySelector(".thui-confirm-ok");
      var closed = false;
      function close() {
        if (closed) return;
        closed = true;
        overlay.remove();
        document.removeEventListener("keydown", onKey);
        if (typeof options.onClose === "function") options.onClose();
        if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
      }
      function onKey(event) {
        if (event.key === "Escape") close();
      }
      cancel.addEventListener("click", close);
      ok.addEventListener("click", function () {
        if (closed) return;
        cancel.disabled = true;
        ok.disabled = true;
        close();
        if (typeof options.onConfirm === "function") options.onConfirm();
      });
      overlay.addEventListener("click", function (event) {
        if (event.target === overlay) close();
      });
      document.addEventListener("keydown", onKey);
      (options.focusConfirm ? ok : cancel).focus();
    },
    sortMenu: function (button, options, current, onSelect) {
      var parent = button.parentElement;
      var existing = parent.querySelector(".thui-sort-menu");
      if (existing) {
        existing.remove();
        return;
      }
      if (window.getComputedStyle(parent).position === "static") parent.style.position = "relative";
      document.querySelectorAll(".thui-sort-menu").forEach(function (menu) { menu.remove(); });
      var menu = document.createElement("div");
      menu.className = "thui-sort-menu";
      menu.innerHTML = (options || []).map(function (option) {
        var active = String(option.value) === String(current);
        return '<button type="button" class="thui-sort-item' + (active ? " active" : "") +
          '" data-value="' + esc(option.value) + '"><span>' + esc(option.label) + '</span>' +
          (active ? '<span aria-hidden="true">✓</span>' : "") + "</button>";
      }).join("");
      parent.appendChild(menu);
      function close() {
        menu.remove();
        document.removeEventListener("click", outside);
        document.removeEventListener("keydown", keydown);
      }
      function outside(event) {
        if (!menu.contains(event.target) && !button.contains(event.target)) close();
      }
      function keydown(event) {
        if (event.key === "Escape") close();
      }
      menu.querySelectorAll("[data-value]").forEach(function (item) {
        item.addEventListener("click", function () {
          var value = item.getAttribute("data-value");
          if (typeof onSelect === "function") onSelect(value);
          close();
        });
      });
      document.addEventListener("click", outside);
      document.addEventListener("keydown", keydown);
    }
  };

  function pageLink(file, label, icon, active) {
    var link = document.createElement("a");
    link.href = rootPath + "pages/" + file;
    link.innerHTML = icon + "<span>" + label + "</span>";
    if (active) {
      link.setAttribute("aria-current", "page");
    }
    return link;
  }

  function activeSection() {
    if (currentFile === "dashboard.html") return "dashboard";
    if (/^(inventory|inventory-hub|edit-product|product-)/.test(currentFile))
      return "inventory";
    if (/^(sales-management|new-order|view-all-orders)/.test(currentFile))
      return "sales";
    if (/^sales-report/.test(currentFile)) return "reports";
    if (/^settings/.test(currentFile)) return "settings";
    if (currentFile === "activity-log.html") return "activity";
    return "";
  }

  function addAppShell() {
    var oldNotification = document.querySelector(
      "body > header.topbar .notification-button, body > header.topbar #notificationButton, body > header.topbar .bell",
    );
    var oldShell = document.querySelectorAll(
      "body > aside.sidebar, body > header.topbar",
    );
    Array.prototype.forEach.call(oldShell, function (element) {
      element.remove();
    });

    var content = document.createElement("div");
    content.className = "app-content";
    Array.prototype.slice
      .call(document.body.childNodes)
      .forEach(function (node) {
        if (node.nodeType === 1 && node.tagName.toLowerCase() === "script") {
          return;
        }
        content.appendChild(node);
      });

    var sidebar = document.createElement("aside");
    sidebar.className = "app-sidebar";
    sidebar.setAttribute("aria-label", "Main navigation");

    var brand = document.createElement("a");
    brand.className = "app-brand";
    brand.href = rootPath + "pages/dashboard.html";
    brand.innerHTML =
      '<img src="' +
      rootPath +
      'assets/logo-small.png" alt="" width="58" height="58"><span>TH Vapeshop</span>';
    sidebar.appendChild(brand);

    var nav = document.createElement("nav");
    nav.className = "app-nav";
    nav.setAttribute("aria-label", "Pages");
    var icons = {
      dashboard:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h7V4H4zM15 20h5v-9h-5zM4 20h7v-3H4zM15 8h5V4h-5z"/></svg>',
      sales:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18l-2 12H5L3 7zM3 7l-1-3h4l2 3M8 11v4m4-4v4m4-4v4M7 19l-1 2m11-2 1 2"/></svg>',
      inventory:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4m-9 4v10"/></svg>',
      reports:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10m6 10V4m6 16v-7m6 7H2"/></svg>',
      settings:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4L5.5 15a8 8 0 0 1 0-1.9l-1.4-1.2 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.2a8 8 0 0 1-.1 1.9z"/></svg>',
      activity:
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
      logout:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></svg>',
    };
    var section = activeSection();
    var navItems = [
      { file: "dashboard.html", label: "Dashboard", key: "dashboard" },
      {
        file: "sales-management.html",
        label: "Sales Management",
        key: "sales",
      },
      { file: "inventory.html", label: "Inventory Hub", key: "inventory" },
      { file: "sales-report.html", label: "Sales Report", key: "reports" },
      {
        file: "activity-log.html",
        label: "Recent Activities",
        key: "activity",
      },
    ];
    if (isAdmin) {
      navItems.splice(4, 0, { file: "settings.html", label: "Settings", key: "settings" });
    }
    navItems.forEach(function (item) {
      nav.appendChild(
        pageLink(item.file, item.label, icons[item.key], section === item.key),
      );
    });
    sidebar.appendChild(nav);

    var topbar = document.createElement("header");
    topbar.className = "app-topbar";
    var menuButton = document.createElement("button");
    menuButton.className = "app-menu-toggle";
    menuButton.type = "button";
    menuButton.setAttribute("aria-label", "Toggle navigation menu");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.textContent = "Menu";
    menuButton.addEventListener("click", function () {
      var isOpen = document.body.classList.toggle("app-menu-open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
    });
    topbar.appendChild(menuButton);

    var notificationWrapper = document.createElement("div");
    notificationWrapper.className = "app-dropdown";
    if (oldNotification) {
      oldNotification.id = oldNotification.id || "notificationButton";
      oldNotification.classList.add("app-notifications", "bell");
      notificationWrapper.appendChild(oldNotification);
    } else {
      var notificationButton = document.createElement("button");
      notificationButton.className = "app-notifications bell";
      notificationButton.id = "notificationButton";
      notificationButton.type = "button";
      notificationButton.setAttribute("aria-label", "Notifications");
      var notificationIcon = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      notificationIcon.setAttribute("viewBox", "0 0 24 24");
      notificationIcon.setAttribute("aria-hidden", "true");
      var notificationPath = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      notificationPath.setAttribute(
        "d",
        "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
      );
      notificationIcon.appendChild(notificationPath);
      notificationButton.appendChild(notificationIcon);
      var notificationDot = document.createElement("span");
      notificationDot.className = "notification-dot";
      notificationDot.setAttribute("aria-hidden", "true");
      notificationButton.appendChild(notificationDot);
      notificationWrapper.appendChild(notificationButton);
    }
    var bellButton = notificationWrapper.querySelector(".bell");
    bellButton.setAttribute("aria-expanded", "false");
    var notificationPanel = document.createElement("div");
    notificationPanel.className = "app-dropdown-panel app-notification-panel";
    notificationWrapper.appendChild(notificationPanel);
    topbar.appendChild(notificationWrapper);

    var userWrapper = document.createElement("div");
    userWrapper.className = "app-dropdown";
    var user = document.createElement("button");
    user.type = "button";
    user.className = "app-user-label";
    user.setAttribute("aria-expanded", "false");
    var displayName = loggedInUser ? loggedInUser.fullName : "User";
    var displayRole = loggedInUser ? loggedInUser.role : "Staff";
    user.innerHTML =
      '<img src="' +
      rootPath +
      'assets/logo-small.png" alt="" width="60" height="60">' +
      "<span><strong>" + esc(displayName) + "</strong><small>" + esc(displayRole) + "</small></span>" +
      '<span class="app-user-chevron" aria-hidden="true">⌄</span>';
    userWrapper.appendChild(user);
    var userPanel = document.createElement("div");
    userPanel.className = "app-dropdown-panel app-profile-panel";
    var userItems = "";
    if (isAdmin) {
      userItems += '<a href="' + rootPath + 'pages/settings-admin-account-information.html">Account Settings</a>';
    }
    userItems += '<button type="button" class="app-signout">' + icons.logout + '<span>Sign Out</span></button>';
    userPanel.innerHTML = userItems;
    userWrapper.appendChild(userPanel);
    topbar.appendChild(userWrapper);

    document.body.classList.add("app-view");
    document.body.insertBefore(content, document.body.firstChild);
    document.body.insertBefore(topbar, content);
    document.body.insertBefore(sidebar, topbar);

    content.addEventListener("click", function (event) {
      if (
        window.innerWidth <= 760 &&
        document.body.classList.contains("app-menu-open")
      ) {
        document.body.classList.remove("app-menu-open");
        menuButton.setAttribute("aria-expanded", "false");
      }
    });

    function closeTopbarDropdowns(except) {
      [notificationPanel, userPanel].forEach(function (panel) {
        if (panel !== except) panel.classList.remove("open");
      });
      if (except !== notificationPanel) bellButton.setAttribute("aria-expanded", "false");
      if (except !== userPanel) {
        user.setAttribute("aria-expanded", "false");
        user.classList.remove("open");
      }
    }
    bellButton.addEventListener("click", function () {
      closeTopbarDropdowns(notificationPanel);
      var opening = !notificationPanel.classList.contains("open");
      if (opening) {
        var alerts = window.Store.getLowStock().slice().sort(function (a, b) {
          var sa = Math.max(Number(a.stock) || 0, 0);
          var sb = Math.max(Number(b.stock) || 0, 0);
          if (sa === 0 && sb !== 0) return -1;
          if (sb === 0 && sa !== 0) return 1;
          return sa - sb;
        });
        var dot = bellButton.querySelector(".notification-dot");
        if (dot) dot.hidden = true;
        notificationPanel.innerHTML =
          '<div class="app-notification-header"><strong>Notifications</strong><span class="app-notification-count">' + alerts.length + '</span></div>' +
          (alerts.length ? alerts.map(function (product) {
            var stock = Math.max(Number(product.stock) || 0, 0);
            var status = stock === 0
              ? '<span class="app-alert-out">Out of stock</span>'
              : '<span class="app-alert-low">' + stock + ' units left</span>';
            return '<a class="app-notification-row" href="' + rootPath + 'pages/product-overview.html?id=' + encodeURIComponent(product.id) +
              '"><span>' + esc(product.name) + '</span>' + status + '</a>';
          }).join("") : '<div class="app-notification-empty">No stock alerts</div>') +
          '<a class="app-notification-footer" href="' + rootPath + 'pages/inventory.html">Go to Inventory Hub →</a>';
        notificationPanel.classList.add("open");
      } else {
        notificationPanel.classList.remove("open");
      }
      bellButton.setAttribute("aria-expanded", String(opening));
    });
    user.addEventListener("click", function () {
      closeTopbarDropdowns(userPanel);
      var opening = !userPanel.classList.contains("open");
      userPanel.classList.toggle("open", opening);
      user.classList.toggle("open", opening);
      user.setAttribute("aria-expanded", String(opening));
    });
    userPanel.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { closeTopbarDropdowns(); });
    });
    var signout = userPanel.querySelector(".app-signout");
    if (signout) signout.addEventListener("click", function () {
      window.Store.logout();
      window.location.href = rootPath + "index.html";
    });
    document.addEventListener("click", function (event) {
      if (!notificationWrapper.contains(event.target) && !userWrapper.contains(event.target)) closeTopbarDropdowns();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeTopbarDropdowns();
    });

    var initialAlerts = window.Store.getLowStock();
    var dot = bellButton.querySelector(".notification-dot");
    if (dot) dot.hidden = initialAlerts.length === 0;
  }

  addAppShell();
})();
