"use strict";

// Staff authentication will be implemented in the backend.

const loginForm = document.getElementById("staff-login-form");
const loginError = document.getElementById("login-error");

loginForm.addEventListener("submit", (event) => {

    event.preventDefault();

    const department =
        document.getElementById("department").value;

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    if (!department || !email || !password) {
        loginError.textContent = "Please complete all fields.";
        return;
    }

    loginError.textContent =
        "Staff authentication is not connected yet. " +
        "Accounts must be verified by the backend before access is granted.";

});