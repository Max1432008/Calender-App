document.addEventListener("DOMContentLoaded", () => {
  const week_view = document.getElementById("week-view");
  document.fonts.ready.then(() => {
    requestAnimationFrame(() => moveViewContent(week_view, false));
  });
});
