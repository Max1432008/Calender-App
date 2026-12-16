//*    Search input      */
const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-button");
const search_append = document.getElementById("search-append");
const search_append_container = document.getElementById(
  "search-append-container",
);

function dateForWeekday(weekday) {
  const weekdays = {
    sonntag: 0,
    montag: 1,
    dienstag: 2,
    mittwoch: 3,
    donnerstag: 4,
    freitag: 5,
    samstag: 6,
  };
  const targetDay = weekdays[weekday?.trim().toLowerCase()];
  if (targetDay === undefined) return null;

  const date = new Date();
  date.setDate(date.getDate() + ((targetDay - date.getDay() + 7) % 7));
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function positionSearchAppend() {
  const rect = searchInput.getBoundingClientRect();
  search_append.style.top = `${rect.bottom + 8}px`;
  search_append.style.left = `${rect.left - 50}px`;
}

// --- Sichtbarkeit des Such-Buttons ---

async function give_db_Events() {
  const response = await fetch("/get-event-typen");
  const data = await response.json();
  const events = data.message;
  return events;
}

async function ai_search(titleElement) {
  console.log("AI wurde Aktiviert");

  const response = await fetch("/ai-event", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: titleElement,
    }),
  });
  const data = await response.json();
  console.log("Antwort vom Backend:", data);
  return data;
}

function append_Event_search(eventData) {
  const template = document.getElementById("More-Envent-Info");
  if (!template) {
    console.error("Template #More-Envent-Info wurde nicht gefunden");
    return;
  }

  const clone = template.content.cloneNode(true);
  const popup = clone.querySelector("#more-calender-day");
  if (!popup) {
    console.error("Popup #more-calender-day fehlt im Template");
    return;
  }

  const deleteButton = clone.querySelector(".delete-sheet-btn");
  if (deleteButton) deleteButton.style.opacity = "0";

  popup.style.display = "block";
  popup.style.opacity = "1";

  document.querySelectorAll("#more-calender-day").forEach((el) => el.remove());

  document.body.appendChild(clone);

  const insertedPopup = document.getElementById("more-calender-day");
  insertedPopup.classList.add("search-event-popup");
  if (typeof select_sheet_create !== "function") {
    console.error("Die Formular-Aktionen select_sheet_create fehlen.");
    return;
  }

  // Bindet Kalenderauswahl, Schließen und Speichern für ein neues Event.
  select_sheet_create(insertedPopup, append_Event);

  // Formular nach der Initialisierung mit den KI-Daten befüllen.
  insertedPopup.querySelector(".title-input").value = eventData.title ?? "";
  insertedPopup.querySelector(".place-input").value = eventData.place ?? "";
  insertedPopup.querySelector(".time-start-input").value =
    eventData.start_time ?? "";
  insertedPopup.querySelector(".time-end-input").value =
    eventData.end_time ?? "";
  const aiDate = dateForWeekday(eventData.weekday);
  if (aiDate) {
    insertedPopup.querySelector(".day-start-input").value = aiDate;
    insertedPopup.querySelector(".day-end-input").value = aiDate;
  }
  insertedPopup.querySelector(".repeat-select").value =
    eventData.repeat ?? "Nie";
  insertedPopup.querySelector(".hole-day-checkbox").checked =
    eventData.hole_day ?? false;
  insertedPopup.querySelector(".textarea-more").value =
    eventData.content ?? "";
}

async function create_search_result(searchTerm) {
  searchButtonHide();

  const search_append_template = document.getElementById(
    "search-append-template",
  );

  const search_append_clone = search_append_template.content.cloneNode(true);

  const titleElement = search_append_clone.querySelector(
    ".search-result-title",
  );
  const Ai_button = search_append_clone.querySelector(".AI-suche");
  const search_result_title = search_append_clone.querySelector(
    ".search-result-title",
  );
  const search_answer = search_append_clone.querySelector(".search-answer");
  const create_event = search_append_clone.querySelector(".create-event");

  Ai_button.addEventListener("click", async () => {
    const text = titleElement.value;

    search_answer.textContent = "AI arbeitet...";
    try {
      const data = await ai_search(text);
      const eventData =
        typeof data.message === "string"
          ? JSON.parse(data.message)
          : data.message;

      search_answer.textContent = data.textContent = `
        Titel: ${eventData.title}
        Wochentag: ${eventData.weekday}
        Beginn: ${eventData.start_time}
        Ende: ${eventData.end_time ?? "Nicht angegeben"}
        Wiederholung: ${eventData.repeat}
        Ganztägig: ${eventData.hole_day ? "Ja" : "Nein"}
        Beschreibung: ${eventData.content ?? "Keine"}
        Ort: ${eventData.place ?? "Nicht angegeben"}
      `;
      create_event.addEventListener("click", async (event) => {
        event.stopPropagation();
        append_Event_search(eventData);
      });
    } catch (error) {
      console.error("AI-Fehler:", error);
      search_answer.textContent = "Fehler bei der AI-Suche";
    }
  });

  titleElement.value = searchTerm || "Keine Eingabe";

  document.body.appendChild(search_append_clone);
  search_append.classList.add("search-append-out");
}

async function find_search() {
  // Keep the dropdown outside nav, whose backdrop-filter creates a backdrop root.
  document.body.appendChild(search_append);
  search_append.classList.add("glass");
  positionSearchAppend();

  const searchTerm = searchInput.value.trim();
  if (searchTerm === "") {
    search_append_container.innerHTML = "";
    return;
  }

  search_append_container.innerHTML = "";

  let foundEvent = false;
  const events = await give_db_Events();
  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    const eventTitle = event.title.toLowerCase();
    const eventPlace = event.place.toLowerCase();
    const eventDescription = event.content.toLowerCase();

    const searchResultTemplate = document.getElementById(
      "search-result-template",
    );

    if (
      eventTitle.includes(searchTerm.toLowerCase()) ||
      eventDescription.includes(searchTerm.toLowerCase()) ||
      eventPlace.includes(searchTerm.toLowerCase())
    ) {
      const searchResultClone = searchResultTemplate.content.cloneNode(true);
      const titleElement = searchResultClone.querySelector(
        ".search-result-title",
      );
      const descriptionElement = searchResultClone.querySelector(
        ".search-result-description",
      );
      const dateElement = searchResultClone.querySelector(
        ".search-result-date",
      );
      const timeStartElement = searchResultClone.querySelector(
        ".search-result-time-start",
      );
      const timeEndElement = searchResultClone.querySelector(
        ".search-result-time-end",
      );
      const search_button_event =
        searchResultClone.querySelector(".search-result");

      foundEvent = true;
      const timeStart = event.day_start.split("T")[1].slice(0, 5);
      const timeEnd = event.day_end.split("T")[1].slice(0, 5);
      const date = event.day_start.split("T")[0].replace(/^20/, "");

      titleElement.textContent = event.title;
      if (eventDescription.includes(searchTerm.toLowerCase())) {
        const eventContent = event.content
          .toLowerCase()
          .split(" ")
          .slice(0, 5)
          .join(" ");
        descriptionElement.textContent = eventContent;
      } else {
        const eventPlace = event.place.split(" ").slice(0, 3).join(" ");
        descriptionElement.textContent = eventPlace;
      }
      dateElement.textContent = date;
      timeStartElement.textContent = event.hole_day ? "Ganztägig" : timeStart;
      timeEndElement.textContent = event.hole_day ? "" : timeEnd;

      search_button_event.addEventListener("click", async () => {
        console.log("Clicked on event:", event.title);

        const date = event.day_start.split("T")[0];
        const [year, month] = date.split("-");

        if (JAHR !== Number(year) || MONAT !== Number(month)) {
          JAHR = Number(year);
          MONAT = Number(month);
          updateMonthTitle(JAHR, MONAT);
          await create_calender_day();
          current_YEAR_and_MONTH(JAHR, MONAT);
        }

        const gefundenesEvent = events.find(
          (eventAusArray) => eventAusArray.id === event.id,
        );
        if (gefundenesEvent) {
          const eventElement = document.querySelector(
            `.event[data-event-id="${gefundenesEvent.id}"]`,
          );
          if (eventElement) {
            const scrollY = window.scrollY;

            eventElement.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });

            window.scrollTo({
              top: scrollY,
            });
            eventElement.classList.add("highlight");
            setTimeout(() => {
              eventElement.classList.remove("highlight");
            }, 2000);
          }
        }
      });

      search_append_container.appendChild(searchResultClone);
    }
  }
  if (!foundEvent) {
    search_append_container.innerHTML = "<p>Keine Ergebnisse gefunden</p><hr>";
    const button_ai = document.createElement("button");
    button_ai.innerText = " „Soll ich daraus einen Termin machen?“ ";
    button_ai.innerHTML =
      "<p>Kalender AI</p>  <p>„Soll ich daraus einen Termin machen?“</p> ";
    search_append_container.appendChild(button_ai);
    search_append_container.style.height = "auto";
    button_ai.classList.add("button-ai");

    button_ai.addEventListener("click", () => {
      create_search_result(searchTerm);
    });
  }
}

searchInput.addEventListener("input", () => {
  find_search();
});

searchButton.addEventListener("click", () => {
  find_search();
});

async function searchButtonShow() {
  searchButton.classList.add("search-input-focus");
  search_append.classList.add("search-append-out");
}

async function searchButtonHide() {
  searchButton.classList.remove("search-input-focus");
  searchButton.classList.remove("search-click-animation");
  search_append.classList.remove("search-append-out");
  search_append_container.innerHTML = "";
}

function searchButtonClickAnimation() {
  searchButton.classList.add("search-click-animation");
}

/*
searchButton.addEventListener("mousedown", () => {
  clickingButton = true;
});

searchButton.addEventListener("click", () => {
  searchButtonShow();
  searchButtonClickAnimation();
  searchInput.focus(); // optional: Fokus zurück ins Suchfeld
});
*/

searchInput.addEventListener("focus", () => {
  searchButtonClickAnimation();

  if (searchInput.value.trim() !== "") {
    searchButtonShow();
    find_search();
  }
});

window.addEventListener("resize", positionSearchAppend);
window.addEventListener("scroll", positionSearchAppend, true);

searchInput.addEventListener("input", () => {
  searchButtonClickAnimation();

  if (searchInput.value.trim() !== "") {
    searchButtonShow();
  } else {
    searchButtonHide();
  }
});

/*
searchInput.addEventListener("focusout", () => {
  if (clickingButton) {
    // Klick auf den Button war der Grund für den Fokusverlust -> nicht verstecken
    clickingButton = false;
    return;
  }
  searchButtonHide();
});*/

document.addEventListener("click", (event) => {
  if (
    !search_append_container.contains(event.target) &&
    !searchButton.contains(event.target) &&
    !searchInput.contains(event.target)
  ) {
    searchButtonHide();
  }
});
