const form = document.getElementById("registerForm");
const registerForm = document.getElementById("registerForm");
const message = document.getElementById("message");
const message_register = document.getElementById("message-register");
const login_button = document.getElementById("login-button");
const login_btn_pos = document.querySelector(".btn-pos");
const loading_circle = document.getElementById("login-loader");

function loading_animation() {
  //login_button.style.display = "none";
  login_button.hidden = true;
  loading_circle.hidden = false;
}

async function showStartButton() {
  login_button.hidden = false;
  loading_circle.hidden = true;
  message.innerText = "";

  login_button.innerText = "Zur Startseite";
  login_button.classList.add("home-page-style");

  login_button.addEventListener("click", () => {
    console.log("WEiter gehts");
    window.location.href = "/month-look";
  });
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  loading_animation();

  const username = document.getElementById("username").value;
  const eMail = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const response = await fetch("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, eMail, password }),
  });

  const data = await response.json();
  if (data.success) {
    showStartButton();
  } else {
    message.textContent = data.error;
    login_button.hidden = false;
    loading_circle.hidden = true;
  }
});

//!   Animation von switch Regs. & Anmelden

const registerLink = document.getElementById("register-link");
const div_anmeldung = document.getElementById("div-anmelde-wrapper");

registerLink.addEventListener("click", () => {
  div_anmeldung.classList.remove("move-down");
  div_anmeldung.classList.add("move-up");

  setTimeout(() => {
    window.location.href = "/register";
  }, 300); // 300 ms warten
});

document.addEventListener("DOMContentLoaded", () => {
  div_anmeldung.classList.remove("move-up");
  div_anmeldung.classList.add("move-down");

  const welcomeText = document.getElementById("welcome-text");
  const loginH2 = document.getElementById("login-h2");
  const loginContent = document.getElementById("login-content");
  typeText(welcomeText, "Welcome Back", 50);
  typeText(loginH2, "Dein Kalender, ganz nach deinem Rhythmus.", 40);
});

//!   Kopieren verhindern
const password = document.getElementById("password");

password.addEventListener("copy", (event) => {
  event.preventDefault();
});
