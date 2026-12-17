const siebar_btn = document.getElementById("Kalender-siebar-btn");
const Kalender_siedbar = document.getElementById("Kalender-sidbar");
let sidebar_out;

// Siebar aufahren
function Sidbar_out_funk() {
  Kalender_siedbar.classList.add("sidebar-out");
  Kalender_siedbar.classList.remove("sidebar-in");
  localStorage.setItem("sidebar_out", "true");

  //  message_bar ausfahren
  message_bar.classList.add("sidebar-in");
  message_bar.classList.remove("sidebar-out");
  localStorage.setItem("message_bar_out", "false");
}

// Siebar enfahren
function Sibar_in_funk() {
  Kalender_siedbar.classList.add("sidebar-in");
  Kalender_siedbar.classList.remove("sidebar-out");
  localStorage.setItem("sidebar_out", "false");
}

siebar_btn.addEventListener("click", () => {
  sidebar_out = !Kalender_siedbar.classList.contains("sidebar-out");
  if (sidebar_out) {
    Sidbar_out_funk();
  } else {
    Sibar_in_funk();
  }
  console.log("sidebar_out:", sidebar_out);
});

//*      ______   Kalender Typen    ________       */

//*
//*
//*
//*___________________________________________
//* New Kalender ....

const add_kalender = document.getElementById("add-kalender");
const template_new_calender = document.getElementById(
  "template-new-kalender-side",
);
const new_kalender_color = document.getElementById("new-kalender-color");

const sheet = document.getElementById("sheet");
const sheet_append = document.getElementById("sheet-append");

const Back_button = document.getElementById("back-button");
const Save_button = document.getElementById("save-btn");

let sheet_out = false;
let sheet_visible = false;
let sheet_mode = "create"; //* Ob neu erstellt oder updatet
let draftKalender = {
  id: null,
  name: "",
  color: "",
  shared_with: "",
  aktiv: true,
};

let currentKalenderId = null;

const close_sheet_btn = document.querySelector(".close-sheet-btn");
const check_btn = document.querySelector(".check-btn");

function create_container_kalender() {
  close_sheet_btn.addEventListener("click", () => {
    hidden_sheet(sheet_append, sheet);
  });

  check_btn.addEventListener("click", async () => {
    if (
      !draftKalender.name ||
      draftKalender.name.trim() === "" ||
      !draftKalender.color ||
      draftKalender.color.trim() === ""
    ) {
      alert("Bitte geben Sie einen Namen und eine Farbe für den Kalender ein.");
      return;
    }

    try {
      if (sheet_mode === "create") {
        await save_Kalender();
      } else if (sheet_mode === "update") {
        await update_Kalender();
      }

      await upload_kalender_liste();
      hidden_sheet(sheet_append, sheet);
      await create_calender_day();
    } catch (error) {
      console.error("Kalender konnte nicht gespeichert werden:", error);
      alert(error.message);
    }
  });
}

function give_save_data() {
  const name_input = document.querySelector(".kalender-name") || { value: "" };
  const write_color = document.querySelector(".write-color") || {
    textContent: "",
  };
  const shared_with = document.querySelector(".shared-with") || { value: "" };

  return {
    id: currentKalenderId,
    name: name_input.value,
    shared_with: shared_with.value,
    color: write_color.textContent,
    aktiv: true,
  };
}

//*   __________    LOKAL SPEICHERN     ________
function local_save() {
  localStorage.setItem("kalender", JSON.stringify(give_save_data()));
}

function Back_btn() {
  local_save();
  sheet_append.innerHTML = "";
  create_tmp_kalender_side();
}

function color_kalender() {
  sheet_append.innerHTML = "";
  Back_button.style.display = "block";
  Save_button.style.opacity = "0";

  Back_button.addEventListener("click", (event) => {
    event.stopPropagation();
    Back_btn();
  });

  calendarColors.forEach((color) => {
    const klon = new_kalender_color.content.cloneNode(true);

    const circle = klon.querySelector(".circle");
    const name = klon.querySelector(".color-name");
    const btn = klon.querySelector(".color-btn");
    circle.style.background = `var(${color.var})`;

    name.textContent = color.name;

    btn.addEventListener("click", (event) => {
      event.stopPropagation();

      // Alte Eingaben speichern

      // Formular neu erstellen
      create_tmp_kalender_side();

      // Eingaben wieder einsetzen

      // Farbe setzen
      const write_color = document.querySelector(".write-color");
      const dot = document.querySelector(".dot");

      draftKalender.color = color.name;

      if (write_color) {
        write_color.textContent = color.name;
      }

      console.log(dot, color.var);
      dot.style.backgroundColor = `var(${color.var})`;
    });

    sheet_append.appendChild(klon);
  });
}

function create_tmp_kalender_side() {
  Back_button.style.display = "none";
  Save_button.style.opacity = "1";
  sheet_append.innerHTML = "";
  const klon = template_new_calender.content.cloneNode(true);
  const button_color = klon.querySelector(".button-color");
  const name_input = klon.querySelector(".kalender-name");
  const shared_with = klon.querySelector(".shared-with");

  const delete_button = klon.querySelector(".delete-kalender");

  name_input.value = draftKalender.name;
  shared_with.value = draftKalender.shared_with;

  delete_button.addEventListener("click", () => {
    if (draftKalender.id == null) {
      alert("Bitte öffne zuerst einen bestehenden Kalender.");
      return;
    }

    fetch("/delete-kalender", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ kalender_id: draftKalender.id }),
    })
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || `Serverfehler ${response.status}`);
        }

        await upload_kalender_liste();
        hidden_sheet(sheet_append, sheet);
      })
      .catch((error) => {
        console.error("Kalender konnte nicht gelöscht werden:", error);
        alert(error.message);
      });
  });

  button_color.addEventListener("click", (event) => {
    event.stopPropagation();
    color_kalender();
  });

  name_input.addEventListener(
    "input",
    () => (draftKalender.name = name_input.value),
  );
  shared_with.addEventListener(
    "input",
    () => (draftKalender.shared_with = shared_with.value),
  );
  sheet_append.appendChild(klon);
}

const calendar_list = document.getElementById("calendar-list");
const calender_item_template = document.getElementById(
  "calender-item-template",
);
let calender_rounds = 10;
let kalenderListe = [];

function show_details_calender(klon, kalenderId) {
  const name_input = sheet_append.querySelector(".kalender-name");
  const write_color = sheet_append.querySelector(".write-color");
  const shared_with = sheet_append.querySelector(".shared-with");
  const button_color = sheet_append.querySelector(".button-color");
  const dot = sheet_append.querySelector(".dot");

  const kalender = kalenderListe.find(
    (eintrag) => String(eintrag.id) === String(kalenderId),
  );

  if (!kalender) {
    console.error("Kalender nicht gefunden.", {
      gesuchteId: kalenderId,
      verfügbareKalender: kalenderListe.map((eintrag) => ({
        id: eintrag.id,
        titel: eintrag.titel,
      })),
    });
    return;
  }

  currentKalenderId = kalender.id;
  sheet_mode = "update";

  name_input.value = kalender.titel;
  write_color.textContent = kalender.color;
  button_color.style.backgroundColor = kalender.color;

  const passendeFarbe = calendarColors.find(
    (color) => color.name.trim() === kalender.color.trim(),
  );

  if (passendeFarbe) {
    dot.style.backgroundColor = `var(${passendeFarbe.var})`;
  }

  shared_with.value = (kalender.shared_with || [])
    .map((user) => user.email)
    .join(", ");

  draftKalender = {
    id: kalender.id,
    name: kalender.titel,
    color: kalender.color,
    shared_with: shared_with.value,
    aktiv: kalender.aktiv,
  };
}

function createCalenderItem(name, colorId, kalenderId, shared_with, active) {
  const klon = calender_item_template.content.cloneNode(true);

  const item = klon.querySelector(".sidebar-item");
  const text = klon.querySelector(".text");
  const details = klon.querySelector(".details-around");
  const checkbox = item.querySelector("input[type='checkbox']");
  checkbox.checked = active;

  item.dataset.kalenderId = kalenderId;

  item.style.setProperty("--item-bg", `var(--entry-${colorId})`);
  item.style.setProperty("--item-border", `var(--entry-${colorId})`);
  text.textContent = name;
  details.style.background = `var(--entry-${colorId})`;

  calendar_list.appendChild(klon);

  details.addEventListener("click", (event) => {
    event.stopPropagation();

    const kalenderId = item.dataset.kalenderId;

    console.log("Kalender:", kalenderId);

    see_sheet();
    show_details_calender(klon, kalenderId);
  });
}

function kalenderItemClick() {
  const kalenderItems = document.querySelectorAll(
    "#calendar-list .sidebar-item",
  );

  kalenderItems.forEach((item) => {
    item.addEventListener("click", () => {
      const checkbox = item.querySelector("input[type='checkbox']");
      const kalenderId = item.dataset.kalenderId;

      const button_aktiv = !checkbox.checked;

      const kalender = kalenderListe.find(
        (kalender) => kalender.id == kalenderId,
      );

      return fetch("/update-kalender-aktiv", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          kalender_id: kalender.id,
          aktiv: button_aktiv,
        }),
      }).then(async (response) => {
        const text = await response.text();
        if (!response.ok) {
          throw new Error(`Serverfehler ${response.status}: ${text}`);
        }
        console.log("Server Antwort:", text);
        await create_calender_day();
        return JSON.parse(text);
      });
    });
  });
}

function upload_kalender_liste() {
  return fetch("/get-kalneder-typen")
    .then((response) => response.json())
    .then((data) => {
      kalenderListe = data.message;
      calendar_list.innerHTML = "";

      data.message.forEach((kalender) => {
        const farbe = calendarColors.find(
          (color) => color.name.trim() === kalender.color.trim(),
        );

        createCalenderItem(
          kalender.titel,
          farbe.id,
          kalender.id,
          kalender.shared_with,
          kalender.aktiv,
        );
      });
      kalenderItemClick();
    });
}

function save_Kalender() {
  const kalender_data = give_save_data();

  console.log("kalneder daten", kalender_data);

  return fetch("/save-new-kalender", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ kalender_data }),
  }).then(async (response) => {
    const text = await response.text();

    console.log("Server Antwort:", text);

    if (!response.ok) {
      throw new Error(`Serverfehler ${response.status}: ${text}`);
    }

    const data = JSON.parse(text);
    if (!data.success) {
      throw new Error(data.error || "Kalender konnte nicht gespeichert werden.");
    }
    return data;
  });
}

function update_Kalender() {
  const kalender_data = give_save_data();

  console.log("Kalender wird aktualisiert:", kalender_data);

  return fetch("/update-kalender", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ kalender_data }),
  }).then(async (response) => {
    const text = await response.text();

    console.log("Server Antwort:", text);

    if (!response.ok) {
      throw new Error(`Serverfehler ${response.status}: ${text}`);
    }

    const data = JSON.parse(text);
    if (!data.success) {
      throw new Error(data.error || "Kalender konnte nicht aktualisiert werden.");
    }
    return data;
  });
}

function see_sheet() {
  sheet.style.display = "block";
  sheet.style.opacity = "1";
  sheet_visible = true;

  create_tmp_kalender_side();
}

add_kalender.addEventListener("click", (event) => {
  event.stopPropagation();

  if (!sheet_visible) {
    sheet_mode = "create";
    currentKalenderId = null;
    draftKalender = {
      id: null,
      name: "",
      color: "",
      shared_with: "",
      aktiv: true,
    };

    see_sheet();
  } else {
    hidden_sheet(sheet_append, sheet);
  }
});

document.addEventListener("click", (event) => {
  if (!sheet.contains(event.target) && !add_kalender.contains(event.target)) {
    hidden_sheet(sheet_append, sheet);
  }
});

//*
//*
//*
//*   _______________       Neustart Funktion     ____________
//*

document.addEventListener("DOMContentLoaded", () => {
  upload_kalender_liste();

  const sidebarOut = localStorage.getItem("sidebar_out");
  create_container_kalender();

  if (sidebarOut === "true") {
    sidebar_out = true;
    hidden_sheet(sheet_append, sheet);
    Sidbar_out_funk();
  } else {
    sidebar_out = false;
    Sibar_in_funk();
  }
});
