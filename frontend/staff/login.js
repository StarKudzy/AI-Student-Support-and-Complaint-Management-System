"use strict";

// ====================================
// STAFF LOGIN
// ====================================

const loginForm =
    document.getElementById("staff-login-form");

const loginError =
    document.getElementById("login-error");


loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    loginError.textContent = "";

    const department =
        document.getElementById("department").value;

    const staffId =
        document.getElementById("staff-id")
            .value.trim().toUpperCase();

    const password =
        document.getElementById("password").value;

    if (!department || !staffId || !password) {

        loginError.textContent =
            "Please complete all fields.";

        return;

    }

    const submitButton =
        loginForm.querySelector('button[type="submit"]');

    submitButton.disabled = true;

    try {

        const response = await fetch("/api/staff/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            credentials: "same-origin",

            body: JSON.stringify({
                staffId,
                department,
                password
            })

        });

        const data = await response.json();

        if (!response.ok) {

            loginError.textContent =
                data.message || "Login failed.";

            return;

        }

        // Successful login
        window.location.href = "/staff/dashboard.html";

    } catch (error) {

        console.error("Login request failed:", error);

        loginError.textContent =
            "Cannot connect to the server.";

    } finally {

        submitButton.disabled = false;

    }

});