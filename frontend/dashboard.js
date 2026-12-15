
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

    } catch (error) {

        console.error("Dashboard complaints error:", error);

    }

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


    document.getElementById("total-count").textContent =
        total;

    document.getElementById("progress-count").textContent =
        progress;

    document.getElementById("resolved-count").textContent =
        resolved;

    document.getElementById("action-count").textContent =
        action;

}


// ====================================
// DISPLAY COMPLAINTS
// ====================================

function displayComplaints() {

    const searchText =
        searchInput.value.toLowerCase().trim();

    complaintsBody.innerHTML = "";


    // Filter complaints
    const filteredComplaints = complaints.filter((complaint) => {

        const matchesStatus =
            currentFilter === "all" ||
            complaint.status === currentFilter;

        const matchesSearch =
            complaint.id.toLowerCase().includes(searchText) ||
            complaint.subject.toLowerCase().includes(searchText) ||
            complaint.department.toLowerCase().includes(searchText);

        return matchesStatus && matchesSearch;

    });


    // Show or hide empty message
    noComplaints.hidden =
        filteredComplaints.length > 0;


    // Display matching complaints
    filteredComplaints.forEach((complaint) => {

        const row = document.createElement("tr");


        // Status label
        let statusText = "";

        if (complaint.status === "action") {

            statusText = "Action Required";

        } else if (complaint.status === "progress") {

            statusText = "In Progress";

        } else {

            statusText = "Resolved";

        }


        row.innerHTML = `

            <td class="complaint-id">
                ${complaint.id}
            </td>

            <td>
                ${complaint.subject}
            </td>

            <td>
                ${complaint.department}
            </td>

            <td>
                <span class="status ${complaint.status}">
                    ${statusText}
                </span>
            </td>

            <td>
                ${complaint.date}
            </td>

            <td>
                <button
                    type="button"
                    class="view-btn"
                    aria-label="View complaint ${complaint.id}">
                    →
                </button>
            </td>

        `;


        // Clicking View opens the complaint
        row.querySelector(".view-btn")
            .addEventListener("click", () => {

                openComplaint(complaint.id);

            });


        // Clicking anywhere on the row
        row.addEventListener("click", (event) => {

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