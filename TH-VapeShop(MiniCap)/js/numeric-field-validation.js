(function () {
  function sanitize(value) {
    var characters = String(value == null ? "" : value).replace(/[^0-9.]/g, "");
    return characters;
  }

  function validate(value, kind) {
    var rawValue = String(value == null ? "" : value).trim();
    if (!rawValue) return "empty";
    var numericValue = Number(rawValue);
    if (Number.isFinite(numericValue) && numericValue < 0) return "negative";
    if (!Number.isFinite(numericValue)) return "invalid";
    if (kind === "integer") {
      return /^\d+$/.test(rawValue) ? "" : "integer";
    }
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(rawValue)) return "invalid";
    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(rawValue)) {
      return /^\d+\.\d+$/.test(rawValue) ? "precision" : "invalid";
    }
    return "";
  }

  function safeNonNegative(value, fallback) {
    var numericValue = Number(value);
    return Number.isFinite(numericValue) && numericValue >= 0
      ? numericValue
      : (fallback == null ? 0 : fallback);
  }

  window.NumericFieldValidation = {
    sanitize: sanitize,
    validate: validate,
    safeNonNegative: safeNonNegative
  };
})();
