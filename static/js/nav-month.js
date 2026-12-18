document.addEventListener("DOMContentLoaded", () => {
  const month_view = document.getElementById("month-view");
  document.fonts.ready.then(() => {
    requestAnimationFrame(() => moveViewContent(month_view, false));
  });
});
