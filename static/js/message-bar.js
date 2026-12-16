const message_btn = document.getElementById("message-bar-btn");
const message_bar = document.getElementById("message-bar");
const calendar_sidebar = document.getElementById("Kalender-sidbar");
let message_bar_is_out = false;

// Siebar aufahren
function slide_message_bar_out() {
  message_bar.classList.add("sidebar-out");
  message_bar.classList.remove("sidebar-in");
  localStorage.setItem("message_bar_out", "true");

  //    Sibar einfahren
  calendar_sidebar.classList.add("sidebar-in");
  calendar_sidebar.classList.remove("sidebar-out");
  localStorage.setItem("sidebar_out", "false");
}

// Siebar enfahren
function slide_message_bar_in() {
  message_bar.classList.add("sidebar-in");
  message_bar.classList.remove("sidebar-out");
  localStorage.setItem("message_bar_out", "false");
}

message_btn.addEventListener("click", () => {
  message_bar_is_out = !message_bar.classList.contains("sidebar-out");
  if (message_bar_is_out) slide_message_bar_out();
  else slide_message_bar_in();
  console.log("sidebar_out:", message_bar_is_out);
});

document.addEventListener("DOMContentLoaded", () => {
  const savedMessageBarState = localStorage.getItem("message_bar_out");

  if (savedMessageBarState === "true") {
    message_bar_is_out = true;
    slide_message_bar_out();
  } else {
    message_bar_is_out = false;
    slide_message_bar_in();
  }
});
