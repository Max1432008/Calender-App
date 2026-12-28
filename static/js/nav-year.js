document.addEventListener("DOMContentLoaded", () => {
  const week_view = document.getElementById("year-view");
  document.fonts.ready.then(() => {
    requestAnimationFrame(() => moveViewContent(year_view, false));
  });
});
