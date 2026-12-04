// Scales the fixed 1920px design canvas to fit desktop browser widths.
(function () {
  var DESIGN_WIDTH = 2048;
  var DESIGN_HEIGHT = 1244;
  var MIN_WIDTH = 761;
  var usesViewportHeight =
    /\/pages\/(?:sales-management-(?:new-order|completed-orders|order-details)|settings-(?:edit-staff|user-manager-add-user))\.html$/i.test(
      window.location.pathname,
    );

  function fitScreen() {
    var html = document.documentElement;
    var body = document.body;

    if (window.innerWidth < MIN_WIDTH) {
      html.style.zoom = "";
      html.style.overflowX = "";
      html.style.removeProperty("--screen-height");
      body.style.minHeight = "";
      return;
    }

    var scale = window.innerWidth / DESIGN_WIDTH;
    html.style.zoom = scale;
    html.style.overflowX = "hidden";
    if (html.clientWidth < window.innerWidth) {
      scale = html.clientWidth / DESIGN_WIDTH;
      html.style.zoom = scale;
    }
    var screenHeight = usesViewportHeight
      ? window.innerHeight / scale
      : DESIGN_HEIGHT;
    html.style.setProperty("--screen-height", screenHeight + "px");
    body.style.minHeight = screenHeight + "px";
  }

  fitScreen();
  window.addEventListener("load", fitScreen);
  window.addEventListener("resize", fitScreen);
})();
