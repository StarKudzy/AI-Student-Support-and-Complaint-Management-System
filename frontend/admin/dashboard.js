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

// ====================================
// LOAD ADMIN DASHBOARD STATISTICS
// ====================================

async function loadDashboardStatistics() {

    try {

        const response = await fetch("/api/admin/statistics", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Unable to load dashboard statistics.");
        }

        const data = await response.json();

        document.getElementById("stat-complaints").textContent =
            data.totalComplaints;

        document.getElementById("stat-staff").textContent =
            data.totalStaff;

        document.getElementById("stat-pending").textContent =
            data.pendingActions;

        document.getElementById("stat-departments").textContent =
            data.totalDepartments;

    } catch (error) {

        console.error("Dashboard statistics error:", error);

    }

}

async function loadDashboardStatistics() {

    try {

        const response = await fetch("/api/admin/statistics", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Unable to load dashboard statistics.");
        }

        const data = await response.json();

        document.getElementById("stat-complaints").textContent =
            data.totalComplaints;

        document.getElementById("stat-staff").textContent =
            data.totalStaff;

        document.getElementById("stat-pending").textContent =
            data.pendingActions;

        document.getElementById("stat-departments").textContent =
            data.totalDepartments;

    } catch (error) {

        console.error("Dashboard statistics error:", error);

    }

}

function setView(view) {
    if (!Object.hasOwn(titles, view)) return;
if (pageTitle) {
    pageTitle.textContent = titles[view];
}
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
    complaint.reference || "—",
    complaint.subject || "—",
    complaint.department || "—",
    complaint.createdAt
        ? new Date(complaint.createdAt).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        })
        : "—"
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

// ====================================
// LOAD STAFF ACCOUNTS
// ====================================

async function loadStaffAccounts() {

    const loading = document.getElementById("staff-loading");
    const errorBox = document.getElementById("staff-error");
    const tableBody = document.getElementById("admin-staff-list");

    loading.hidden = false;
    errorBox.hidden = true;
    tableBody.innerHTML = "";

    try {

        const response = await fetch("/api/admin/staff", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Unable to retrieve staff accounts.");
        }

        const result = await response.json();
        const staffAccounts = result.staff || [];

        if (staffAccounts.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="4">No staff accounts found.</td>
                </tr>
            `;

            return;
        }

        staffAccounts.forEach((staff) => {

            const row = document.createElement("tr");

            const values = [
                staff.staffId,
                staff.name,
                staff.department,
                staff.active ? "Active" : "Inactive"
            ];

            values.forEach((value) => {

                const cell = document.createElement("td");
                cell.textContent = value || "—";

                row.appendChild(cell);

            });

            tableBody.appendChild(row);

        });

    } catch (error) {

        console.error("Staff loading error:", error);

        errorBox.textContent =
            "Could not load staff accounts. Please try again.";

        errorBox.hidden = false;

    } finally {

        loading.hidden = true;

    }

}


// ====================================
// CREATE STAFF ACCOUNT
// ====================================

document.getElementById("staff-form").addEventListener("submit", async (event) => {

    event.preventDefault();

    const message = document.getElementById("staff-form-message");
    const submitButton = event.target.querySelector("button[type='submit']");

    const staffData = {

        staffId: document.getElementById("staff-id").value.trim(),

        name: document.getElementById("staff-name").value.trim(),

        password: document.getElementById("staff-password").value,

        department: document.getElementById("staff-department").value

    };

    submitButton.disabled = true;
    message.textContent = "Creating staff account...";

    try {

        const response = await fetch("/api/admin/staff", {

            method: "POST",

            credentials: "same-origin",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(staffData)

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to create staff account.");
        }

        message.textContent = "Staff account created successfully.";

        event.target.reset();

        await loadStaffAccounts();

        if (typeof loadDashboardStatistics === "function") {
            await loadDashboardStatistics();
        }

    } catch (error) {

        console.error("Staff creation error:", error);

        message.textContent = error.message;

    } finally {

        submitButton.disabled = false;

    }

});

// ====================================
// DELETE STAFF ACCOUNT
// ====================================

const deleteStaffButton = document.getElementById("delete-staff-btn");

deleteStaffButton.addEventListener("click", async () => {

    const staffId = document.getElementById("staff-id").value.trim();
    const message = document.getElementById("delete-staff-message");

    if (!staffId) {
        message.textContent = "Enter the Staff ID of the account to delete.";
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to permanently delete staff account ${staffId}?`
    );

    if (!confirmed) return;

    deleteStaffButton.disabled = true;
    message.textContent = "Deleting staff account...";

    try {

        const response = await fetch(
            `/api/admin/staff/${encodeURIComponent(staffId)}`,
            {
                method: "DELETE",
                credentials: "same-origin"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to delete account.");
        }

        message.textContent = "Staff account deleted successfully.";

        document.getElementById("staff-id").value = "";

        await loadStaffAccounts();

        if (typeof loadDashboardStatistics === "function") {
            await loadDashboardStatistics();
        }

    } catch (error) {

        console.error("Delete staff error:", error);
        message.textContent = error.message;

    } finally {

        deleteStaffButton.disabled = false;

    }

});

document.querySelectorAll(".nav").forEach((button) => {
    button.addEventListener("click", () => {

        const view = button.dataset.view;

        setView(view);

        if (view === "complaints") {
            loadAdminComplaints();
        }

        if (view === "staff") {
    loadStaffAccounts();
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
loadDashboardStatistics();


