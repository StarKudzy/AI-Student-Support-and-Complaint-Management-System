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

async function loadAdminComplaints() {

    const loading = document.getElementById("complaints-loading");
    const errorBox = document.getElementById("complaints-error");
    const tableBody = document.getElementById("admin-complaints-list");
    const count = document.getElementById("complaints-count");

    loading.hidden = false;
    errorBox.hidden = true;
    tableBody.innerHTML = "";

    try {
        const response = await fetch("/api/admin/complaints", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Unable to load complaints.");
        }

        const result = await response.json();
        const complaints = result.complaints || [];

        count.textContent = `${complaints.length} complaints`;

        if (complaints.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5">No complaints found.</td>
                </tr>
            `;
            return;
        }

        complaints.forEach((complaint) => {

            const row = document.createElement("tr");

          const values = [
    complaint.id,
    complaint.subject,
    complaint.department,
    complaint.date
];

values.forEach((value) => {
    const cell = document.createElement("td");
    cell.textContent = value || "—";
    row.appendChild(cell);
});

// Status badge
const statusCell = document.createElement("td");
const badge = document.createElement("span");

const statusNames = {
    submitted: "Submitted",
    progress: "Under Review",
    action: "Awaiting Student",
    resolved: "Resolved"
};

badge.className = `status-badge status-${complaint.status}`;
badge.textContent = statusNames[complaint.status] || complaint.status;

statusCell.appendChild(badge);
row.appendChild(statusCell);
            tableBody.appendChild(row);

        });

    } catch (error) {
        console.error("Complaint loading failed:", error);
        errorBox.textContent = "Could not load complaints. Please try again.";
        errorBox.hidden = false;

    } finally {
        loading.hidden = true;
    }
}

document.querySelectorAll(".nav").forEach((button) => {
    button.addEventListener("click", () => {

        const view = button.dataset.view;

        setView(view);

        if (view === "complaints") {
            loadAdminComplaints();
        }

    });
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


