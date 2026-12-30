const DATE = new Date();
const DAY = DATE.getDate();
const TODAY_MONAT = DATE.getMonth() + 1;
const TODAY_JAHR = DATE.getFullYear();

let JAHR = DATE.getFullYear();
let MONAT = DATE.getMonth() + 1;
let events = [];
let week_count = 0;

function getCalendarWeek(datum) {
  const date = new Date(datum);

  // Auf Donnerstag derselben Woche setzen
  date.setDate(date.getDate() + 4 - (date.getDay() || 7));

  const jahresanfang = new Date(date.getFullYear(), 0, 1);
  const tage = Math.floor((date - jahresanfang) / 86400000);

  return Math.ceil((tage + 1) / 7);
}

function getWeekStart(datum) {
  const weekStart = new Date(datum);
  const daysSinceMonday = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - daysSinceMonday);
  weekStart.setHours(0, 0, 0, 0);
  return weekStart;
}

let selectedWeekDate = getWeekStart(DATE);
let WEEK = getCalendarWeek(selectedWeekDate);

const monthNames = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

const prevMonthButton = document.getElementById("prev-month");
const nextMonthButton = document.getElementById("next-month");
const todayButton = document.getElementById("today");

//* Add event listeners for animation end to remove the animation classes

prevMonthButton.addEventListener("animationend", () => {
  prevMonthButton.classList.remove("nav-button-moveLeft");
});
nextMonthButton.addEventListener("animationend", () => {
  nextMonthButton.classList.remove("nav-button-moveRight");
});
todayButton.addEventListener("animationend", () => {
  todayButton.classList.remove("nav-button-moveToday");
});

//*
//*

//!     Month LOOK       */

const monthScroll = document.getElementById("month-scroll");

function createMonthOptions() {
  monthNames.forEach((name, index) => {
    const option = document.createElement("button");
    option.className = "month-option";
    option.textContent = name;

    option.dataset.month = (index % 12) + 1;

    option.addEventListener("click", async () => {
      monthScroll.querySelector(".active")?.classList.remove("active");

      option.classList.add("active");

      // JavaScript-Monate zählen von 0 bis 11.
      const selectedMonth = index + 1;
      MONAT = index + 1; // MONAT zählt von 1 bis 12
      updateMonthTitle(JAHR, MONAT);
      await create_calender_day();

      console.log("Ausgewählter Monat:", selectedMonth, name);
    });

    monthScroll.appendChild(option);
  });
}
for (let i = 0; i < 3; i++) {
  createMonthOptions();
}

let scrollTimer;

monthScroll.addEventListener("scroll", () => {
  clearTimeout(scrollTimer);

  // Kurz warten, bis das Scrollen eingerastet ist
  scrollTimer = setTimeout(() => {
    const feldMitte =
      monthScroll.getBoundingClientRect().top + monthScroll.clientHeight / 2;

    let besterMonat = null;
    let kleinsterAbstand = Infinity;

    monthScroll.querySelectorAll(".month-option").forEach((monat, index) => {
      const monatMitte =
        monat.getBoundingClientRect().top + monat.offsetHeight / 2;
      const abstand = Math.abs(feldMitte - monatMitte);

      if (abstand < kleinsterAbstand) {
        kleinsterAbstand = abstand;
        besterMonat = { element: monat, index };
      }
    });

    if (besterMonat) {
      monthScroll.querySelector(".active")?.classList.remove("active");

      besterMonat.element.classList.add("active");

      const selectedMonth = besterMonat.index + 1;
      console.log("Ausgewählter Monat:", selectedMonth);
    }
  }, 100);
});

//!     Year LOOK       */

const yearScroll = document.getElementById("year-scroll");

const yearNames = [];
const heteYear = new Date().getFullYear();

function For_scroll_year(startYear, endYear) {
  for (let year = startYear; year <= endYear; year++) {
    if (!yearNames.includes(String(year))) {
      yearNames.push(String(year));
    }
  }
}

For_scroll_year(heteYear - 10, heteYear + 10);

function createYearOptions(startIndex = 0) {
  yearNames.forEach((name, index) => {
    if (index < startIndex) {
      return;
    }

    const option = document.createElement("button");
    option.className = "year-option";
    option.textContent = name;

    option.addEventListener("click", async () => {
      yearScroll.querySelector(".active")?.classList.remove("active");

      option.classList.add("active");

      JAHR = Number(option.textContent);

      updateMonthTitle(JAHR, MONAT);

      await create_calender_day();
    });

    yearScroll.appendChild(option);
  });
}
createYearOptions();

let scrollTimer_year;

function Fast_Am_Ende() {
  console.log("Fast am Ende – weitere Jahre laden");

  const alteAnzahl = yearNames.length;
  const letztesJahr = Number(yearNames[yearNames.length - 1]);
  For_scroll_year(letztesJahr + 1, letztesJahr + 20);
  createYearOptions(alteAnzahl);
}

yearScroll.addEventListener("scroll", () => {
  clearTimeout(scrollTimer_year);

  const fastAmEnde =
    yearScroll.scrollTop + yearScroll.clientHeight >=
    yearScroll.scrollHeight - 100;

  if (fastAmEnde) {
    Fast_Am_Ende();
  }

  // Kurz warten, bis das Scrollen eingerastet ist
  scrollTimer_year = setTimeout(() => {
    const feldMitte =
      yearScroll.getBoundingClientRect().top + yearScroll.clientHeight / 2;

    let besterJahr = null;
    let kleinsterAbstand = Infinity;

    yearScroll.querySelectorAll(".year-option").forEach((jahr, index) => {
      const jahrMitte =
        jahr.getBoundingClientRect().top + jahr.offsetHeight / 2;
      const abstand = Math.abs(feldMitte - jahrMitte);

      if (abstand < kleinsterAbstand) {
        kleinsterAbstand = abstand;
        besterJahr = { element: jahr, index };
      }
    });

    if (besterJahr) {
      yearScroll.querySelector(".active")?.classList.remove("active");

      besterJahr.element.classList.add("active");

      const selectedYear = besterJahr.index + 1;
      console.log("Ausgewähltes Jahr:", selectedYear);
    }
  }, 100);
});

//*!     Scroll to current year and month       */

function current_YEAR_and_MONTH(correct_year, correct_monat) {
  // correct_year and correct_monat are already the calendar's selected values.
  const zielJahr = Number(correct_year);
  const jahrElement = [...yearScroll.children].find(
    (element) => Number(element.textContent) === zielJahr,
  );

  if (jahrElement) {
    yearScroll.querySelector(".active")?.classList.remove("active");
    jahrElement.classList.add("active");
    jahrElement.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  // Months are rendered three times to make the scroll picker loop. Select
  // the middle copy so scrolling remains possible in both directions.
  const monatIndex = 12 + Number(correct_monat) - 1;
  const monatElement = monthScroll.children[monatIndex];

  if (monatElement) {
    monthScroll.querySelector(".active")?.classList.remove("active");
    monatElement.classList.add("active");
    monatElement.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const month_view = document.getElementById("month-view");
  moveViewContent(month_view);
  current_YEAR_and_MONTH(JAHR, MONAT);
});

//! Postion Termin

function positionTermin(element, start, end) {
  if (!element) {
    console.error(`Kein Element mit der ID "${id}" gefunden`);
    return;
  }
  const toMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const startMinutes = toMinutes(start);
  const endMinutes = toMinutes(end);

  element.style.top = `${startMinutes}px`;
  element.style.height = `${endMinutes - startMinutes}px`;
}

//! positionTermin(document.querySelector("#Hochzeit"), "15:00", "18:00");

// GET EVENT DATA
function sortEventsByTime(events) {
  return events.sort((a, b) => new Date(a.day_start) - new Date(b.day_start));
}

async function upload_kalender_typen() {
  const response = await fetch("/get-event-typen");

  if (!response.ok) {
    console.error("Fehler beim Laden der Events:", response.status);
    return [];
  }

  const data_event = await response.json();

  if (!Array.isArray(data_event.message)) {
    console.error("/get-event-typen liefert kein Array:", data_event);
    return [];
  }

  return sortEventsByTime(data_event.message);
}

async function loadEvents() {
  const neueEvents = await upload_kalender_typen();

  console.log("NEUE EVENTS:", neueEvents);
  console.log("IST ARRAY:", Array.isArray(neueEvents));

  events = neueEvents;
  console.log("EVENTS GELADEN:", events);
}

function getMonday(date) {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);

  const tageSeitMontag = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - tageSeitMontag);

  return monday;
}

const termine = [
  {
    id: "termin-1",
    wochentag: "Montag",
    name: "Zahnarzt",
    start: "15:00",
    ende: "18:00",
  },
  {
    id: "termin-2",
    wochentag: "Montag",
    name: "Montag",
    start: "09:00",
    ende: "10:00",
  },
  {
    id: "termin-3",
    wochentag: "Dienstag",
    name: "Zahnarzt",
    start: "15:00",
    ende: "18:00",
  },
  {
    id: "termin-4",
    wochentag: "Mittwoch",
    name: "Zahnarzt",
    start: "15:00",
    ende: "18:00",
  },
  {
    id: "termin-5",
    wochentag: "Donnerstag",
    name: "Zahnarzt",
    start: "15:00",
    ende: "18:00",
  },
  {
    id: "termin-6",
    wochentag: "Freitag",
    name: "Hochzeit",
    start: "15:00",
    ende: "18:00",
  },
  {
    id: "termin-7",
    wochentag: "Samstag",
    name: "Hochzeit",
    start: "10:00",
    ende: "18:00",
  },
  {
    id: "termin-8",
    wochentag: "Sonntag",
    name: "Hochzeit",
    start: "15:00",
    ende: "18:00",
  },
  {
    id: "termin-9",
    wochentag: "Sonntag",
    name: "Hochzeit",
    start: "11:00",
    ende: "16:00",
  },
];

const tage = [
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
  "Sonntag",
];

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function positionTermin(element, start, end) {
  const toMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const startMinutes = toMinutes(start);
  const endMinutes = toMinutes(end);

  element.style.top = `${startMinutes}px`;
  element.style.height = `${endMinutes - startMinutes}px`;
}

async function create_calendar_week() {
  await loadEvents();

  const monday = getMonday(selectedWeekDate);
  const weekGrid = document.querySelector("#grid-container .week-grid");

  if (!weekGrid) {
    console.error("Das Element .week-grid wurde nicht gefunden.");
    return;
  }

  const columns = weekGrid.querySelectorAll(".day-column");

  for (let i = 0; i < 7; i++) {
    const datum = new Date(monday);
    datum.setDate(monday.getDate() + i);

    const column = columns[i];
    if (!column) continue;

    // Alte Termine dieser Spalte entfernen, Spalte selbst behalten
    column.replaceChildren();
    column.dataset.date = dateKey(datum);

    const passendeEvents = events.filter((event) => {
      // Das API-Datum hat das Format "YYYY-MM-DDT00:00:00"
      const start = new Date(event.day_start);
      const ende = new Date(event.day_end || event.day_start);
      const tag = new Date(datum);

      start.setHours(0, 0, 0, 0);
      ende.setHours(0, 0, 0, 0);
      tag.setHours(0, 0, 0, 0);

      if (event.repeat === "Jährlich") {
        return (
          start.getMonth() === datum.getMonth() &&
          start.getDate() === datum.getDate()
        );
      }

      return datum >= start && datum <= ende;
    });

    passendeEvents.forEach((event) => {
      const element = document.createElement("div");
      element.className = "termin";
      element.id = `termin-${event.id}`;
      element.textContent = event.title;

      const startzeit = event.day_start.slice(11, 16);
      const endzeit = event.day_end.slice(11, 16);

      positionTermin(element, startzeit, endzeit);

      column.appendChild(element);
    });
  }
}

// --- Event Listener: Button ---

//!!!       ––––––––

async function changeWeek(offset) {
  selectedWeekDate.setDate(selectedWeekDate.getDate() + offset * 7);
  WEEK = getCalendarWeek(selectedWeekDate);
  JAHR = selectedWeekDate.getFullYear();
  MONAT = selectedWeekDate.getMonth() + 1;

  current_YEAR_and_MONTH(JAHR, MONAT);
  await create_calendar_week();
}

function next_week() {
  changeWeek(1);
}

function prev_week() {
  changeWeek(-1);
}

async function today_week() {
  selectedWeekDate = getWeekStart(new Date());
  WEEK = getCalendarWeek(selectedWeekDate);
  JAHR = selectedWeekDate.getFullYear();
  MONAT = selectedWeekDate.getMonth() + 1;
  current_YEAR_and_MONTH(JAHR, MONAT);

  await create_calendar_week();
}

prevMonthButton.addEventListener("click", () => {
  // Zur vorherigen Woche wechseln
  prevMonthButton.classList.add("nav-button-moveLeft");

  prev_week();
});

nextMonthButton.addEventListener("click", () => {
  // Zur nächsten Woche wechseln
  nextMonthButton.classList.add("nav-button-moveRight");

  next_week();
});

todayButton.addEventListener("click", () => {
  // Zur aktuellen Woche zurückkehren
  todayButton.classList.add("nav-button-moveToday");

  today_week();
});

document.addEventListener("DOMContentLoaded", () => {
  create_calendar_week();
});
