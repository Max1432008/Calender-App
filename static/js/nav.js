//*
//*
//*     –––––         Ansicht von der Switchbar oben  –––––––
//*
const viewContent = document.getElementById("view-content");
const calenderLook = document.querySelector(".calender-look");
const viewButtons = document.querySelectorAll(".calender-look > button");

// aktuell im Formular ausgewählter Kalender (Farbe/Name/ID)
let draftCalendar = {
  calendarTitle: "",
  calendarTypeId: null,
  sharedWith: "",
  color: "",
};

// Daten zum Erstellen eines neuen Events (Feldnamen = Backend-Feldnamen)
let eventCreatePayload = {
  title: "",
  place: "",
  hole_day: false,
  day_start: "",
  day_end: "",
  time_start: "",
  time_end: "",
  content: "",
  color: "",
  calender_typ_id: "",
};

async function upload_event(eventCreatePayload) {
  try {
    const response = await fetch("/save-event", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(eventCreatePayload),
    });

    const data = await response.json();

    console.log("Erfolgreich gespeichert:", data);

    return data;
  } catch (error) {
    console.error("Fehler beim Speichern:", error);
    throw error;
  }
}

function saveDraftCalendarEvent(sheet, draftCalendar) {
  const titleInput = sheet.querySelector(".title-input");
  const placeInput = sheet.querySelector(".place-input");
  const holeDayCheckbox = sheet.querySelector(".hole-day-checkbox");
  const dayStartInput = sheet.querySelector(".day-start-input");
  const dayEndInput = sheet.querySelector(".day-end-input");
  const timeStartInput = sheet.querySelector(".time-start-input");
  const timeEndInput = sheet.querySelector(".time-end-input");
  const contentTextarea = sheet.querySelector(".textarea-more");
  const repeatSelect = sheet.querySelector(".repeat-select");

  if (
    titleInput.value === "" ||
    dayStartInput.value === "" ||
    dayEndInput.value === "" ||
    (!holeDayCheckbox.checked &&
      (timeStartInput.value === "" || timeEndInput.value === ""))
  ) {
    window.alert(
      "Bitte Titel und Datum ausfüllen; bei Terminen mit Uhrzeit auch Start- und Endzeit.",
    );
    return {
      success: false,
      error: "REQUIRED_FIELDS_MISSING",
      message: "Bitte fülle alle Pflichtfelder aus.",
    };
  }

  eventCreatePayload.title = titleInput.value;
  eventCreatePayload.place = placeInput.value;
  eventCreatePayload.hole_day = holeDayCheckbox.checked;
  eventCreatePayload.day_start = dayStartInput.value;
  eventCreatePayload.day_end = dayEndInput.value;
  eventCreatePayload.time_start = timeStartInput.value;
  eventCreatePayload.time_end = timeEndInput.value;
  eventCreatePayload.calender_typ_id = draftCalendar.calendarTypeId;
  eventCreatePayload.content = contentTextarea.value;
  eventCreatePayload.repeat = repeatSelect.value;
  eventCreatePayload.color = draftCalendar.color;

  return {
    success: true,
    message: eventCreatePayload,
  };
}

function setupAllDayTimeInputs(sheet) {
  const holeDayCheckbox = sheet.querySelector(".hole-day-checkbox");
  const timeInputs = [
    sheet.querySelector(".time-start-input"),
    sheet.querySelector(".time-end-input"),
  ];

  function updateTimeInputs() {
    timeInputs.forEach((input) => {
      input.disabled = holeDayCheckbox.checked;
      if (holeDayCheckbox.checked) {
        input.value = "";
      }
    });
  }

  holeDayCheckbox.addEventListener("change", updateTimeInputs);
  updateTimeInputs();
}

function moveViewContent(button, animate = true) {
  const btnRect = button.getBoundingClientRect();
  const parentRect = calenderLook.getBoundingClientRect();

  if (!animate) {
    viewContent.style.transition = "none";
  }

  viewContent.style.width = btnRect.width + 10 + "px";
  viewContent.style.height = btnRect.height + "px";
  viewContent.style.left = btnRect.left - parentRect.left - 7 + "px";
  viewContent.style.top = btnRect.top - parentRect.top - 2 + "px";

  if (!animate) {
    viewContent.getBoundingClientRect();
    viewContent.style.removeProperty("transition");
  }
}

viewButtons.forEach((btn) => {
  btn.addEventListener("click", () => moveViewContent(btn));
});
const add_Event_btn = document.getElementById("add-Event");
const append_Event = document.getElementById("append-Event");
const More_Envent_Info = document.getElementById("More-Envent-Info");

function update_selet_btn(sheet, draftCalendar) {
  const select_button = sheet.querySelector(".select-button");
  const circle = sheet.querySelector(".circle");
  const hole_day_checkbox = sheet.querySelector(".hole-day-checkbox");

  select_button.textContent = draftCalendar.calendarTitle;
  const farbe = calendarColors.find(
    (color) => color.name.trim() === draftCalendar.color.trim(),
  );
  circle.style.background = `var(${farbe.var})`;
  circle.dataset.color = farbe.id;
  hole_day_checkbox.style.background = `var(${farbe.var})`;
}

function color_button_click(sheet, kalender_btn, kalender, farbe) {
  kalender_btn.addEventListener("click", (event) => {
    event.stopPropagation();
    draftCalendar.calendarTypeId = kalender.id;
    draftCalendar.color = kalender.color;
    draftCalendar.calendarTitle = kalender.titel;
    draftCalendar.sharedWith = kalender.shared_with;
    update_selet_btn(sheet, draftCalendar);

    sheet.style.setProperty("--kalender-farbe", `var(${farbe.var})`);
    console.log("sheeeeet", sheet);
  });
}

function upload_kalender_color(sheet, select_append) {
  fetch("/get-kalneder-typen")
    .then((response) => response.json())
    .then((data) => {
      select_append.innerHTML = "";
      data.message.forEach((kalender) => {
        const new_kalender_color =
          document.getElementById("new-kalender-color");
        const color_klon = new_kalender_color.content.cloneNode(true);

        color_klon.querySelector(".color-name").textContent = kalender.titel;

        const farbe = calendarColors.find(
          (color) => color.name.trim() === kalender.color.trim(),
        );

        const circle = color_klon.querySelector(".circle");
        circle.dataset.color = farbe.id;
        circle.style.background = `var(${farbe.var})`;
        const color_hr = color_klon.querySelector(".color-hr");
        color_hr.style.display = "none";
        const kalender_btn = color_klon.querySelector(".kalender-btn");

        color_button_click(sheet, kalender_btn, kalender, farbe);

        select_append.appendChild(color_klon);
      });
    });
}

function differenz_day(start, end) {
  const startDate = new Date(start);
  const endDate = new Date(end);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return 0;
  }

  return Math.round((endDate - startDate) / (1000 * 60 * 60 * 24));
}

function change_time(hours, minutes, time_end_input) {
  const date = new Date();
  date.setHours(hours, minutes);
  date.setHours(date.getHours() + 1);

  time_end_input.value =
    String(date.getHours()).padStart(2, "0") +
    ":" +
    String(date.getMinutes()).padStart(2, "0");
}

function select_sheet_create(sheet, container) {
  const select_button = sheet.querySelector(".select-button");
  const select_append = sheet.querySelector(".select-append");
  const placeInput = sheet.querySelector(".place-input");
  const placeMap = sheet.querySelector("#place-map");

  const save_event_btn = sheet.querySelector(".save-event-btn");
  const close_sheet_btn = sheet.querySelector(".close-sheet-btn");
  const day_start_input = sheet.querySelector(".day-start-input");
  const day_end_input = sheet.querySelector(".day-end-input");
  const time_start_input = sheet.querySelector(".time-start-input");
  const time_end_input = sheet.querySelector(".time-end-input");

  setupAllDayTimeInputs(sheet);

  time_start_input.addEventListener("change", () => {
    const [hours, minutes] = time_start_input.value.split(":").map(Number);
    change_time(hours, minutes, time_end_input);
  });

  //!   hier wird die Funktion aufgerufen
  Kard_and_List(sheet);

  // Anfangsdatum setzen
  const heute = new Date();
  const heuteStringDay = heute.toISOString().split("T")[0];
  const heuteStringTime = heute.toTimeString().slice(0, 5);
  let event_day_difference = 0;

  day_start_input.value = heuteStringDay;
  day_end_input.value = heuteStringDay;

  time_start_input.value = heuteStringTime;
  time_end_input.value = heuteStringTime;

  event_day_difference = differenz_day(
    day_start_input.value,
    day_end_input.value,
  );

  day_start_input.addEventListener("change", () => {
    const start = new Date(day_start_input.value);

    if (Number.isNaN(start.getTime())) {
      return;
    }

    const end = new Date(start);
    end.setDate(end.getDate() + event_day_difference);

    day_end_input.value = end.toISOString().split("T")[0];
  });

  day_end_input.addEventListener("change", () => {
    event_day_difference = differenz_day(
      day_start_input.value,
      day_end_input.value,
    );
  });

  select_button.addEventListener("click", (event) => {
    event.stopPropagation();

    if (select_append.parentElement !== document.body) {
      document.body.appendChild(select_append);
    }

    const rect = select_button.getBoundingClientRect();

    select_append.style.position = "fixed";
    select_append.style.left = rect.left - 120 + "px";
    select_append.style.top = rect.bottom - 100 + "px";
    select_append.style.display = "block";
    select_append.style.opacity = "1";
    select_append.style.zIndex = "99999";

    upload_kalender_color(sheet, select_append);
  });

  save_event_btn.addEventListener("click", async (event) => {
    event.stopPropagation();

    const result = saveDraftCalendarEvent(sheet, draftCalendar);

    // Schritt 1: Eingaben überprüfen
    if (!result.success) {
      alert(result.message);
      return;
    }

    // Schritt 2: Daten an das Backend senden
    const response = await upload_event(result.message);

    if (!response.success) {
      alert(response.error || "Speichern fehlgeschlagen.");
      return;
    }

    // Schritt 3: Kalender aktualisieren
    await create_calender_day(events);

    hidden_sheet(select_append, sheet);
    selectedNavButton = null;
  });

  close_sheet_btn.addEventListener("click", (event) => {
    event.stopPropagation();
    console.log("close sheet");
    hidden_sheet(select_append, sheet);
  });

  document.addEventListener("click", (event) => {
    const placeResult = event.target.closest(".place-result-container");

    if (
      !select_append.contains(event.target) &&
      !select_button.contains(event.target) &&
      !placeResult
    ) {
      console.log("close sheet");
      updateSidebarMarker();

      hidden_sheet(select_append, select_append);
      document
        .querySelectorAll(".place-result-container")
        .forEach((container) => {
          container.remove();
        });
    }
  });
}

add_Event_btn.addEventListener("click", (event) => {
  console.log("hier klick");
  event.stopPropagation();
  updateSidebarMarker();
  if (!document.getElementById("more-calender-day")) {
    const klon = More_Envent_Info.content.cloneNode(true);
    const popup = klon.querySelector("#more-calender-day");

    const delete_button = klon.querySelector(".delete-sheet-btn");
    delete_button.style.opacity = "0";

    popup.style.display = "block";
    popup.style.opacity = "1";

    document.body.appendChild(klon);

    const rect = add_Event_btn.getBoundingClientRect();
    popup.style.left = rect.left + "px";
    popup.style.top = rect.bottom + "px";

    select_sheet_create(popup, append_Event);
  } else {
    document.getElementById("more-calender-day").remove();
    selectedNavButton = null;
    updateSidebarMarker();
    return;
  }
});

document.addEventListener("click", (event) => {
  const popup = document.getElementById("more-calender-day");
  const placeResult = event.target.closest(".place-result-container");

  if (
    popup &&
    !popup.contains(event.target) &&
    !add_Event_btn.contains(event.target) &&
    !placeResult
  ) {
    popup.remove();
  }
});

//! SEITE NEU LADEN !!!!
document.addEventListener("DOMContentLoaded", () => {
  const monthView = document.getElementById("month-view");
  const heute = new Date();

  document.documentElement.classList.add("sidebar-no-transition");
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("sidebar-no-transition");
    });
  });

  //const heute = new Date("2026-10-31");

  const kalenderContainer = document.querySelector(".scroll-calender-day");
  if (!kalenderContainer) {
    console.error(".scroll-calender-day wurde nicht gefunden.");
    return;
  }

  if (heute.getDay() === 0 || heute.getDay() === 6) {
    console.log("Es ist Wochenende!");

    kalenderContainer.scrollTo({
      left: 520,
      top: kalenderContainer.scrollHeight + 1,
      behavior: "instant",
    });
    console.log({
      left: kalenderContainer.scrollLeft,
      overflowX: getComputedStyle(kalenderContainer).overflowX,
      direction: getComputedStyle(kalenderContainer).direction,
      width: kalenderContainer.getBoundingClientRect().width,
      scrollWidth: kalenderContainer.scrollWidth,
    });

    console.log(
      kalenderContainer,
      getComputedStyle(kalenderContainer).overflowX,
      kalenderContainer.scrollWidth,
      kalenderContainer.clientWidth,
    );
  }
});

const month_view = document.getElementById("month-view");
const week_view = document.getElementById("week-view");
const day_view = document.getElementById("day-view");
const year_view = document.getElementById("year-view");

const grid_container = document.querySelector(".grid-container");

month_view.addEventListener("click", () => {
  moveViewContent(month_view);
  grid_container.classList.add("move-to-left");
  setTimeout(() => {
    window.location.href = "/month-look";
  }, 300);
});

week_view.addEventListener("click", () => {
  moveViewContent(week_view);
  grid_container.classList.add("move-to-left");

  setTimeout(() => {
    window.location.href = "/week-look";
  }, 300);
});

day_view.addEventListener("click", () => {
  moveViewContent(day_view);
  grid_container.classList.add("move-to-left");

  setTimeout(() => {
    window.location.href = "/day-look";
  }, 300);
});

year_view.addEventListener("click", () => {
  moveViewContent(year_view);
  grid_container.classList.add("move-to-left");

  setTimeout(() => {
    window.location.href = "/year-look";
  }, 300);
});

const navLeft = document.querySelector(".nav-left");
const leftNavMarker = document.querySelector("#view-left-nav");

function moveLeftNavMarker(button) {
  const buttonRect = button.getBoundingClientRect();
  const navRect = navLeft.getBoundingClientRect();

  leftNavMarker.style.width = `${buttonRect.width}px`;
  leftNavMarker.style.height = `${buttonRect.height}px`;
  leftNavMarker.style.left = `${buttonRect.left - navRect.left - 3}px`;

  leftNavMarker.style.top = `${buttonRect.top - navRect.top - 5} px`;
}

document.querySelectorAll(".nav-left > button").forEach((button) => {
  button.addEventListener("click", () => moveLeftNavMarker(button));
});

// Beim Laden und nach Größenänderung am aktuellen Button ausrichten
const initialButton = document.querySelector("#Kalender-siebar-btn");
moveLeftNavMarker(initialButton);

//! ÄNDERUNG DER SEITEN GRÖßE  !!!!
window.addEventListener("resize", () => {
  const activeButton =
    document.querySelector(".nav-left > button.active") || initialButton;
  moveLeftNavMarker(activeButton);
  moveViewContent(month_view);
});

let selectedNavButton = null;

function updateSidebarMarker() {
  const calendarOpen = localStorage.getItem("sidebar_out") === "true";
  const messagesOpen = localStorage.getItem("message_bar_out") === "true";

  if (messagesOpen) {
    leftNavMarker.style.opacity = "1";
    moveLeftNavMarker(document.getElementById("message-bar-btn"));
  } else if (calendarOpen) {
    leftNavMarker.style.opacity = "1";
    moveLeftNavMarker(document.getElementById("Kalender-siebar-btn"));
  } else {
    leftNavMarker.style.opacity = "0";
  }
}

function updateSidebarMarker() {
  const calendarOpen = localStorage.getItem("sidebar_out") === "true";
  const messagesOpen = localStorage.getItem("message_bar_out") === "true";

  if (messagesOpen) {
    leftNavMarker.style.opacity = "1";
    moveLeftNavMarker(document.getElementById("message-bar-btn"));
  } else if (calendarOpen) {
    leftNavMarker.style.opacity = "1";
    moveLeftNavMarker(document.getElementById("Kalender-siebar-btn"));
  } else {
    leftNavMarker.style.opacity = "0";
  }
}

document.querySelectorAll(".nav-left > button").forEach((button) => {
  button.addEventListener("click", () => {
    if (selectedNavButton === button && button.id !== "add-Event") {
      leftNavMarker.style.opacity = "0";
      selectedNavButton = null;
      return;
    }

    selectedNavButton = button;
    leftNavMarker.style.opacity = "1";
    moveLeftNavMarker(button);
  });
});
