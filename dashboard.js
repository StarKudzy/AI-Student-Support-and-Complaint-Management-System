// ====================================
// SAMPLE STUDENT COMPLAINTS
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
// SELECT HTML ELEMENTS
// ====================================

const complaintsBody =
    document.getElementById("complaints-body");

const searchInput =
    document.getElementById("complaint-search");

const statusFilter =
    document.getElementById("status-filter");

const actionCard =
    document.getElementById("action-card");

const actionSummary =
    document.getElementById("action-summary");


// ====================================
// UPDATE STATISTICS
// ====================================

function updateStatistics() {

    document.getElementById("total-count").textContent =
        complaints.length;

    document.getElementById("progress-count").textContent =
        complaints.filter(c => c.status === "progress").length;

    document.getElementById("resolved-count").textContent =
        complaints.filter(c => c.status === "resolved").length;

    document.getElementById("action-count").textContent =
        complaints.filter(c => c.status === "action").length;
}


// ====================================
// DISPLAY COMPLAINTS
// ====================================


// Display recent complaints
function displayComplaints() {

    complaintsBody.innerHTML = "";

    // Show only the latest three complaints
    const recentComplaints = complaints.slice(0, 3);

    recentComplaints.forEach((complaint) => {

        const row = document.createElement("tr");

        let statusText = "";

        if (complaint.status === "action") {
            statusText = "Action Required";
        } else if (complaint.status === "progress") {
            statusText = "In Progress";
        } else {
            statusText = "Resolved";
        }

        row.innerHTML = `
            <td class="complaint-id">${complaint.id}</td>
            <td>${complaint.subject}</td>
            <td>${complaint.department}</td>

            <td>
                <span class="status ${complaint.status}">
                    ${statusText}
                </span>
            </td>

            <td>${complaint.date}</td>

            <td>
                <button class="view-btn">
                    View →
                </button>
            </td>
        `;

        row.addEventListener("click", () => {
            openComplaint(complaint.id);
        });

        complaintsBody.appendChild(row);
    });
}

// ====================================
// OPEN COMPLAINT
// ====================================

function openComplaint(complaintId) {

    window.location.href =
        "complaint-details.html?id=" +
        encodeURIComponent(complaintId);

}


// ====================================
// SEARCH AND FILTER
// ====================================




// ====================================
// ACTION REQUIRED SUMMARY
// ====================================

function toggleActionSummary() {

    const isVisible = actionSummary.classList.toggle("show");

    actionCard.setAttribute("aria-expanded", String(isVisible));
}

actionCard.addEventListener("click", toggleActionSummary);

document.getElementById("view-action-complaint")
    .addEventListener("click", () => {

        openComplaint("GIS-1045");
    });


// ====================================
// NEW COMPLAINT BUTTONS
// ====================================

function newComplaint() {

    alert(
        "New Complaint Form\n\n" +
        "This feature will be connected " +
        "in the next development stage."
    );
}

document.getElementById("new-complaint-btn")
    .addEventListener("click", newComplaint);

document.getElementById("table-new-complaint")
    .addEventListener("click", newComplaint);

document.getElementById("sidebar-new-complaint")
    .addEventListener("click", (event) => {

        event.preventDefault();
        newComplaint();
    });


// ====================================
// INITIALIZE DASHBOARD
// ====================================

updateStatistics();
displayComplaints();