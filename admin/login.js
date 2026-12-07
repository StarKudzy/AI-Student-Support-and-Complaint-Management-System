"use strict";

const form = document.getElementById("admin-login-form");
const errorOutput = document.getElementById("login-error");
const signInButton = document.getElementById("sign-in");

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorOutput.textContent = "";
    signInButton.disabled = true;

    try {
        const response = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({
                adminId: document.getElementById("admin-id").value.trim().toUpperCase(),
                password: document.getElementById("password").value
            })
        });

        const result = await response.json();
        if (!response.ok) {
            errorOutput.textContent = result.message || "Login failed.";
            return;
        }
        window.location.replace("/admin/dashboard.html");
    } catch (error) {
        console.error("Admin login request failed:", error);
        errorOutput.textContent = "Could not reach the backend. Check that Node.js is running on port 3000.";
    } finally {
        signInButton.disabled = false;
    }
});
