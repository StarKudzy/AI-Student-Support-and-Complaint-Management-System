"use strict";

const pageTitle = document.getElementById("page-title");
const sidebar = document.getElementById("sidebar");
const titles = {
    overview: "Administrator Dashboard",
    staff: "Staff Management",
    departments: "Departments",
    complaints: "All Complaints"
};

async function initializeAdmin() {
    try {
        const response = await fetch("/api/admin/me", { credentials: "same-origin" });
        if (!response.ok) {
            window.location.replace("/admin/login.html");
            return;
        }
        const result = await response.json();
        document.getElementById("admin-name").textContent = result.user.name;
    } catch (error) {
        console.error("Administrator session check failed:", error);
        window.location.replace("/admin/login.html");
    }
}

function setView(view) {
    if (!Object.hasOwn(titles, view)) return;
    pageTitle.textContent = titles[view];
    document.querySelectorAll(".view").forEach((section) => {
        section.hidden = section.id !== `${view}-view`;
    });
    document.querySelectorAll(".nav").forEach((button) => {
        button.classList.toggle("active", button.dataset.view === view);
    });
    sidebar.classList.remove("open");
}

document.querySelectorAll(".nav").forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.view));
});

document.getElementById("menu-toggle").addEventListener("click", () => {
    sidebar.classList.toggle("open");
});

document.getElementById("logout").addEventListener("click", async () => {
    try {
        const response = await fetch("/api/admin/logout", {
            method: "POST",
            credentials: "same-origin"
        });
        if (!response.ok) throw new Error("Logout failed");
        window.location.replace("/admin/login.html");
    } catch (error) {
        alert("Could not log out. Please try again.");
    }
});

initializeAdmin();
