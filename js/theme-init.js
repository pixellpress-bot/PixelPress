// Runs before first paint so the saved theme does not flash. Light is the default.
try {
  if (localStorage.getItem("pp_theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
  }
} catch (e) { /* storage blocked: keep light */ }
