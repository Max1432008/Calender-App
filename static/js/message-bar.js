const message_btn = document.getElementById("message-bar-btn");
const message_bar = document.getElementById("message-bar");
const calendar_sidebar = document.getElementById("Kalender-sidbar");
let message_bar_is_out = false;

const append_notification = document.getElementById("append_notification");
const notification_template = document.getElementById("notification-template");

function getNotifications() {
  return fetch("/get-notifications")
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Serverfehler: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      if (!data.success) {
        throw new Error(
          data.error || "Benachrichtigungen konnten nicht geladen werden.",
        );
      }
      return data.notifications;
    });
}

function renderNotifications(notifications) {
  append_notification.innerHTML = ""; // Clear existing notifications
  notifications.forEach((notification) => {
    const notificationElement = notification_template.content.cloneNode(true);
    notificationElement.querySelector(".notification-title").innerText =
      notification.title;
    notificationElement.querySelector(".notification-description").textContent =
      notification.message;
    notificationElement.querySelector(".date-notification").textContent =
      notification.date;

    append_notification.appendChild(notificationElement);
  });
}

// Siebar aufahren
function slide_message_bar_out() {
  message_bar.classList.add("sidebar-out");
  message_bar.classList.remove("sidebar-in");
  localStorage.setItem("message_bar_out", "true");

  getNotifications()
    .then((notifications) => renderNotifications(notifications))
    .catch((error) =>
      console.error("Fehler beim Abrufen der Benachrichtigungen:", error),
    );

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
