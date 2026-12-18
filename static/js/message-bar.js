const message_btn = document.getElementById("message-bar-btn");
const message_bar = document.getElementById("message-bar");
const calendar_sidebar = document.getElementById("Kalender-sidbar");
let message_bar_is_out = false;

async function ladeMitteilungsAnzahl() {
  try {
    const response = await fetch("/number-messages");
    const data = await response.json();

    if (!response.ok) {
      console.error("Number Nachriten", data.erro);
      return;
    }

    console.log("Ungelesene Mitteilungen:", data.count);

    // Beispiel: Anzahl in ein HTML-Element schreiben
    document.querySelector("#number-messages").textContent = data.count;
  } catch (error) {
    console.error("Mitteilungsanzahl konnte nicht geladen werden:", error);
  }
}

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

function DeleteNotification(notificationId, notificationCard) {
  console.log("Löschen der Benachrichtigung mit ID:", notificationId);
  fetch(`/delete-notification/${notificationId}`, {
    method: "DELETE",
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Serverfehler: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      if (!data.success) {
        throw new Error(
          data.error || "Benachrichtigung konnte nicht gelöscht werden.",
        );
      }
      notificationCard.remove(); // Remove the notification from the DOM
      ladeMitteilungsAnzahl();
    })
    .then(() => getNotifications())
    .then((notifications) => renderNotifications(notifications))

    .catch((error) =>
      console.error("Fehler beim Löschen der Benachrichtigung:", error),
    );
}
function check_chare_kalender(notificationId, notificationCard) {
  fetch(`/check-notification/${notificationId}`, {
    method: "PATCH",
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Serverfehler: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      if (!data.success) {
        throw new Error(
          data.error || "Benachrichtigung konnte nicht geprüft werden.",
        );
      }
      notificationCard.remove();
      ladeMitteilungsAnzahl();
    })
    .then(() => getNotifications())
    .then((notifications) => renderNotifications(notifications))
    .catch((error) =>
      console.error("Fehler beim Prüfen der Kalenderbenachrichtigung:", error),
    );
}

function renderNotifications(notifications) {
  append_notification.innerHTML = ""; // Clear existing notifications
  notifications.forEach((notification) => {
    const notificationElement = notification_template.content.cloneNode(true);
    const notificationCard = notificationElement.querySelector(".notification");
    notificationElement.querySelector(".notification-title").innerText =
      notification.title;
    notificationElement.querySelector(".notification-description").textContent =
      notification.message;

    const delete_mesage = notificationElement.querySelector("#delete-mesage");
    const check_new_event =
      notificationElement.querySelector("#check-new-event");

    delete_mesage.addEventListener("click", () => {
      DeleteNotification(notification.id, notificationCard);
    });
    check_new_event.addEventListener("click", () => {
      check_chare_kalender(notification.id, notificationCard);
    });

    const kalenderFarbe = calendarColors.find(
      (color) => color.name.trim() === (notification.color ?? "").trim(),
    );

    notificationCard.style.setProperty(
      "--border-color",
      kalenderFarbe ? `var(${kalenderFarbe.var})` : "#ffa358",
    );
    notificationElement.querySelector(".date-notification").textContent =
      new Intl.DateTimeFormat("de-DE", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(notification.create_at));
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

  updateSidebarMarker();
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

  updateSidebarMarker();
});

document.addEventListener("DOMContentLoaded", () => {
  ladeMitteilungsAnzahl();
  const savedMessageBarState = localStorage.getItem("message_bar_out");

  if (savedMessageBarState === "true") {
    message_bar_is_out = true;
    slide_message_bar_out();
  } else {
    message_bar_is_out = false;
    slide_message_bar_in();
  }
});
