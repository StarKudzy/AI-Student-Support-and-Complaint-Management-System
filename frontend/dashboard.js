
// ====================================
// STUDENT COMPLAINT DATA
// ====================================

let complaints = [];


// ====================================
// LOAD STUDENT COMPLAINTS FROM DATABASE
// ====================================

async function loadDashboardComplaints() {

    try {

        const response = await fetch("/api/student/complaints", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Unable to load complaints.");
        }

        const data = await response.json();

        complaints = data.complaints || [];

updateStatistics();

displayComplaints();

updateAIInsights();

    } catch (error) {

        console.error("Dashboard complaints error:", error);

    }

}

// ====================================
// DYNAMIC AI SUPPORT INSIGHTS
// ====================================

function updateAIInsights() {

    const insightStatus =
        document.getElementById("insight-status");

    const insightMessage =
        document.getElementById("insight-message");

    const viewActionButton =
        document.getElementById("view-action-btn");

    const insightReference =
        document.getElementById("insight-reference");

    if (!insightStatus || !insightMessage || !viewActionButton) {
        return;
    }

    // Prioritise complaints requiring attention
    const priorityOrder = [
        "action",
        "progress",
        "submitted",
        "resolved"
    ];

    let selectedComplaint = null;

    for (const status of priorityOrder) {

        selectedComplaint = complaints.find(
            complaint => complaint.status === status
        );

        if (selectedComplaint) break;
    }

    // No complaints available
    if (!selectedComplaint) {

        insightStatus.textContent = "ALL CLEAR";

        insightMessage.textContent =
            "You haven't submitted any complaints yet. We're here if you need support.";

        viewActionButton.hidden = true;

        insightReference.textContent = "";

        return;
    }

    const { id, subject, department, status } = selectedComplaint;

    const messages = {

        action: {
            label: "ACTION REQUIRED",
            message: `${department} needs your response regarding "${subject}". Please check your complaint for the next steps.`
        },

        progress: {
            label: "IN PROGRESS",
            message: `Your complaint "${subject}" is currently being reviewed by ${department}.`
        },

        submitted: {
            label: "SUBMITTED",
            message: `Your complaint "${subject}" has been received and is awaiting review by ${department}.`
        },

        resolved: {
            label: "RESOLVED",
            message: `Your complaint "${subject}" has been marked as resolved.`
        }

    };

    const insight = messages[status] || messages.submitted;

    insightStatus.textContent = insight.label;

    insightMessage.textContent = insight.message;

    insightReference.textContent = `Reference: ${id}`;

    // Open the actual complaint
    viewActionButton.hidden = false;

    viewActionButton.onclick = () => {
        openComplaint(id);
    };

}

// ====================================
// SELECT ELEMENTS
// ====================================

const complaintsBody =
    document.getElementById("complaints-body");

const searchInput =
    document.getElementById("global-search");

const statCards =
    document.querySelectorAll(".stat-card");

const noComplaints =
    document.getElementById("no-complaints");


// Current complaint filter
let currentFilter = "all";


// ====================================
// HEADER SEARCH TOGGLE
// ====================================

const searchToggle = document.getElementById("search-toggle");
const searchContainer = document.getElementById("search-container");

searchToggle?.addEventListener("click", () => {

    const isOpen = searchContainer.classList.toggle("search-open");

    searchToggle.setAttribute(
        "aria-expanded",
        String(isOpen)
    );

    if (isOpen) {
        searchInput.focus();
    } else {
        searchInput.value = "";
        displayComplaints();
    }

});


// ====================================
// UPDATE STATISTICS
// ====================================

// ====================================
// UPDATE STATISTICS
// ====================================

function updateStatistics() {

    const total = complaints.length;

    const progress = complaints.filter(
        complaint => complaint.status === "progress"
    ).length;

    const resolved = complaints.filter(
        complaint => complaint.status === "resolved"
    ).length;

    const action = complaints.filter(
        complaint => complaint.status === "action"
    ).length;

    document.getElementById("total-count").textContent = total;

    document.getElementById("progress-count").textContent = progress;

    document.getElementById("resolved-count").textContent = resolved;

    document.getElementById("action-count").textContent = action;

}


// ====================================
// DISPLAY COMPLAINTS
// ====================================

function displayComplaints() {

    const searchText =
        searchInput.value.toLowerCase().trim();

    complaintsBody.innerHTML = "";

    const statusLabels = {
        submitted: "Submitted",
        action: "Action Required",
        progress: "In Progress",
        resolved: "Resolved"
    };

    const filteredComplaints = complaints.filter(complaint => {

        const status = String(complaint.status || "submitted")
            .toLowerCase();

        const matchesStatus =
            currentFilter === "all" ||
            status === currentFilter;

        const matchesSearch =
            String(complaint.id || "").toLowerCase().includes(searchText) ||
            String(complaint.subject || "").toLowerCase().includes(searchText) ||
            String(complaint.department || "").toLowerCase().includes(searchText);

        return matchesStatus && matchesSearch;

    });

    noComplaints.hidden = filteredComplaints.length > 0;

    filteredComplaints.forEach(complaint => {

        const row = document.createElement("tr");

        const status = String(complaint.status || "submitted")
            .toLowerCase();

        const statusText = statusLabels[status] || "Submitted";

    

        const cells = [
    complaint.id,
    complaint.subject,
    complaint.department
];

cells.forEach((value, index) => {

    const cell = document.createElement("td");
    cell.textContent = value || "";

    if (index === 0) {
        cell.className = "complaint-id";
    }

    row.appendChild(cell);

});

// Status column
const statusCell = document.createElement("td");
const badge = document.createElement("span");

badge.className = "status " + status;
badge.textContent = statusText;

statusCell.appendChild(badge);
row.appendChild(statusCell);

// Date column
const dateCell = document.createElement("td");
dateCell.textContent = complaint.date || "";
row.appendChild(dateCell);

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.type = "button";
        viewButton.className = "view-btn";
        viewButton.textContent = "→";

        viewButton.setAttribute(
            "aria-label",
            `View complaint ${complaint.id}`
        );

        viewButton.addEventListener("click", () => {
            openComplaint(complaint.id);
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        row.addEventListener("click", event => {

            if (!event.target.closest(".view-btn")) {
                openComplaint(complaint.id);
            }

        });

        complaintsBody.appendChild(row);

    });

}


// ====================================
// FILTER COMPLAINTS
// ====================================

function changeFilter(filter) {

    currentFilter = filter;


    // Highlight selected card
    statCards.forEach((card) => {

        const isSelected =
            card.dataset.filter === filter;

        card.classList.toggle("selected", isSelected);

        card.setAttribute(
            "aria-pressed",
            String(isSelected)
        );

    });


    // Display filtered complaints
    displayComplaints();

}


// ====================================
// STATISTICS CARD EVENTS
// ====================================

statCards.forEach((card) => {

    card.addEventListener("click", () => {

        changeFilter(card.dataset.filter);

    });

});


// ====================================
// SEARCH FUNCTION
// ====================================

searchInput.addEventListener("input", () => {

    displayComplaints();

});


// ====================================
// OPEN COMPLAINT CONVERSATION
// ====================================

function openComplaint(complaintId) {

    window.location.href =
        "complaints.html?id=" +
        encodeURIComponent(complaintId);

}

// ====================================
// AI SUPPORT INSIGHTS
// ====================================

document.getElementById("view-action-btn")
    .addEventListener("click", () => {

        openComplaint("GIS-1045");

    });
// ====================================
// INITIALIZE DASHBOARD
// ====================================

loadDashboardComplaints();


// ====================================
// LOAD LOGGED-IN STUDENT ACCOUNT
// ====================================

async function loadStudentAccount() {

    try {

        const response = await fetch("/api/student/me", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            window.location.replace("/");
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load student account.");
        }

        const data = await response.json();
        const student = data.user;

        if (!student || student.role !== "student") {
            window.location.replace("/");
            return;
        }

        // Display actual student name
        document.getElementById("student-name").textContent =
            student.name;

        // Display Student ID
        document.getElementById("student-role").textContent =
            `Student ID: ${student.studentId}`;

        // Generate initials automatically
        const initials = student.name
            .trim()
            .split(/\s+/)
            .map(part => part.charAt(0))
            .join("")
            .substring(0, 2)
            .toUpperCase();

        document.getElementById("student-avatar").textContent =
            initials;

    } catch (error) {

        console.error("Student account error:", error);

    }

}


// ====================================
// STUDENT LOGOUT
// ====================================

document.getElementById("logout-link")
    ?.addEventListener("click", async event => {

        event.preventDefault();

        const logoutLink = event.currentTarget;

        logoutLink.textContent = "Logging out...";

        try {

            const response = await fetch("/api/student/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error("Logout failed.");
            }

            window.location.replace("/");

        } catch (error) {

            console.error("Logout error:", error);

            logoutLink.textContent = "↪ Log Out";

            alert("Unable to log out. Please try again.");

        }

    });


// ====================================
// INITIALIZE STUDENT ACCOUNT
// ====================================

loadStudentAccount();

// ADMIN AND STAFF DROPDOWN MENU

const accountMenuToggle = document.getElementById("account-menu-toggle");
const accountDropdown = document.getElementById("account-dropdown");

if (accountMenuToggle && accountDropdown) {

    accountMenuToggle.addEventListener("click", function (event) {
        event.stopPropagation();

        const isOpen = accountDropdown.classList.toggle("show");

        accountMenuToggle.setAttribute("aria-expanded", isOpen);
    });

    document.addEventListener("click", function (event) {
        if (!event.target.closest(".account-menu")) {
            accountDropdown.classList.remove("show");
            accountMenuToggle.setAttribute("aria-expanded", "false");
        }
    });
}