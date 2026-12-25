const DATE = new Date();
const DAY = DATE.getDate();
const TODAY_MONAT = DATE.getMonth() + 1;
const TODAY_JAHR = DATE.getFullYear();

let JAHR = DATE.getFullYear();
let MONAT = DATE.getMonth() + 1;
let events = [];
let week_count = 0;

function getMonday(datum) {
  const tag = datum.getDay(); // 0 = Sonntag
  const seitMontag = (tag + 6) % 7; // 👉 du: der Trick mit + 6 und % 7
  const montag = new Date(datum);
  // 👉 du: seitMontag Tage abziehen (setDate)
  montag.setDate(montag.getDate() - seitMontag);
  const montag_date = montag.toLocaleDateString("de-DE");
  return montag_date;
}

const WEEK = getMonday(DATE);
window.alert(WEEK);

function getCalendarWeek(datum) {
  const date = new Date(datum);

  // Auf Donnerstag derselben Woche setzen
  date.setDate(date.getDate() + 4 - (date.getDay() || 7));

  const jahresanfang = new Date(date.getFullYear(), 0, 1);
  const tage = Math.floor((date - jahresanfang) / 86400000);

  return Math.ceil((tage + 1) / 7);
}

const woche = getCalendarWeek(DATE);
console.log(`KW ${woche}`);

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

// --- Event Listener: Button ---

//!!!       ––––––––

async function next_month() {
  WEEK += 1;
  if (WEEK > 7) {
    WEEK = 1;
    MONAT += 1;
  }
  current_YEAR_and_MONTH(JAHR, WEEK);
  //await create_calender_day();
}

async function prev_month() {
  WEEK -= 1;
  MONAT;
  if (WEEK < 1) {
    WEEK = 12;
    MONAT -= 1;
  }
  current_YEAR_and_MONTH(JAHR, WEEK);
  //await create_calender_day();
}

async function today_month() {
  const heute = new Date();
  //!const heute = new Date("2026-10-10");

  const aktuellerMonat = heute.getMonth() + 1;
  const aktuellesJahr = heute.getFullYear();

  WEEK = aktuellerMonat;
  JAHR = aktuellesJahr;
  console.log(aktuellerMonat);
  console.log(aktuellesJahr);

  current_YEAR_and_MONTH(JAHR, WEEK);
  //await create_calender_day();
}

prevMonthButton.addEventListener("click", () => {
  // Logic to go to the previous month
  prevMonthButton.classList.add("nav-button-moveLeft");

  prev_month();
});

nextMonthButton.addEventListener("click", () => {
  // Logic to go to the next month
  nextMonthButton.classList.add("nav-button-moveRight");

  next_month();
});

todayButton.addEventListener("click", () => {
  // Logic to go to today's date
  todayButton.classList.add("nav-button-moveToday");

  today_month();
});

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
