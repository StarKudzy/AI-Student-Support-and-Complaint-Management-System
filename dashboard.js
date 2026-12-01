// ====================================
// SAMPLE COMPLAINT DATA
// ====================================

const complaints = [

    {
        id: "GIS-1045",
        subject: "Tuition Payment Issue",
        department: "Student Finance",
        status: "action",
        date: "24 Nov 2026"
    },

    {
        id: "GIS-1044",
        subject: "Student Portal Login",
        department: "IT Support",
        status: "progress",
        date: "23 Nov 2026"
    },

    {
        id: "GIS-1043",
        subject: "Enrollment Documents",
        department: "Registry",
        status: "resolved",
        date: "21 Nov 2026"
    },

    {
        id: "GIS-1042",
        subject: "Examination Results",
        department: "Examinations",
        status: "resolved",
        date: "20 Nov 2026"
    }

];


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
// OPEN COMPLAINT DETAILS
// ====================================

function openComplaint(complaintId) {

    window.location.href =
        "complaint-details.html?id=" +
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

updateStatistics();

changeFilter("all");