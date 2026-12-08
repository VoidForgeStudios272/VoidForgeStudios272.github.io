/* Shared local-calendar keys for daily and weekly VoidForge missions. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VoidForgeMissionCalendar = api;
})(typeof globalThis !== "undefined" ? globalThis : null, function () {
  "use strict";

  function formatLocalDate(date) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  }

  function getDateKeys(value) {
    const date = value instanceof Date
      ? new Date(value.getTime())
      : new Date(value == null ? Date.now() : value);

    if (!Number.isFinite(date.getTime())) {
      throw new TypeError("Mission date must be a valid date.");
    }

    const weekStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));

    return Object.freeze({
      dailyDate: formatLocalDate(date),
      weekDate: formatLocalDate(weekStart)
    });
  }

  return Object.freeze({ getDateKeys });
});
