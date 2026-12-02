
// SAMPLE COMPLAINT DATA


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



// SELECT HTML ELEMENTS


const complaintsBody = document.getElementById("complaints-body");

const complaintSearch = document.getElementById("complaint-search");

const statusFilter = document.getElementById("status-filter");

const departmentFilter = document.getElementById("department-filter");

const resultsCount = document.getElementById("results-count");

const noComplaints = document.getElementById("no-complaints");



// DISPLAY COMPLAINTS


function displayComplaints() {

    const searchText = complaintSearch.value.toLowerCase().trim();

    const selectedStatus = statusFilter.value;

    const selectedDepartment = departmentFilter.value;

    // Filter complaints based on user selections
    const filteredComplaints = complaints.filter((complaint) => {

        const matchesSearch =
            complaint.id.toLowerCase().includes(searchText) ||
            complaint.subject.toLowerCase().includes(searchText) ||
            complaint.department.toLowerCase().includes(searchText);

        const matchesStatus =
            selectedStatus === "all" ||
            complaint.status === selectedStatus;

        const matchesDepartment =
            selectedDepartment === "all" ||
            complaint.department === selectedDepartment;

        return matchesSearch && matchesStatus && matchesDepartment;
    });

    // Clear existing table
    complaintsBody.innerHTML = "";

    // Update complaint count
    resultsCount.textContent =
        filteredComplaints.length +
        (filteredComplaints.length === 1 ? " complaint" : " complaints");

    // Show empty message if no records match
    noComplaints.hidden = filteredComplaints.length > 0;

    // Display complaint records
    filteredComplaints.forEach((complaint) => {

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
                <button
                    class="view-btn"
                    type="button"
                    aria-label="View complaint ${complaint.id}">
                    View →
                </button>
            </td>
        `;

        // Open the complaint when View is clicked
        row.querySelector(".view-btn").addEventListener("click", () => {
            openComplaint(complaint.id);
        });

        complaintsBody.appendChild(row);
    });
}


// OPEN COMPLAINT DETAILS


// ====================================
// OPEN COMPLAINT CONVERSATION
// ====================================

function openComplaint(complaintId) {

    // Find the complaint selected by the student
    const complaint = complaints.find(
        item => item.id === complaintId
    );

    if (!complaint) {
        console.error("Complaint not found:", complaintId);
        return;
    }

    // Hide the complaints list
    document.querySelector(".complaints-page-header").hidden = true;
    document.querySelector(".complaints-workspace").hidden = true;

    // Show the conversation section
    const detailsSection =
        document.getElementById("complaint-details");

    console.log("Complaint details section:", detailsSection);    

    detailsSection.hidden = false;

    // Update complaint details
    document.getElementById("detail-id").textContent =
        complaint.id;

    document.getElementById("detail-subject").textContent =
        complaint.subject;

    document.getElementById("detail-department").textContent =
        complaint.department;

    document.getElementById("conversation-department").textContent =
        complaint.department;

    document.getElementById("info-id").textContent =
        complaint.id;

    document.getElementById("info-department").textContent =
        complaint.department;

    document.getElementById("info-date").textContent =
        complaint.date;

    // Show complaint status
    const statusLabels = {
        action: "Action Required",
        progress: "In Progress",
        resolved: "Resolved"
    };

    const statusElement =
        document.getElementById("detail-status");

    statusElement.textContent =
        statusLabels[complaint.status];

    statusElement.className =
        "status " + complaint.status;

    // Load the conversation
    displayMessages(complaintId);

    // Update progress and AI summary
    updateProgress(complaint.status);
    updateAISummary(complaintId);

    // Update browser URL
    const url = new URL(window.location.href);
    url.searchParams.set("id", complaintId);

    history.pushState({ complaintId }, "", url);

    window.scrollTo({ top: 0, behavior: "smooth" });
}


// SEARCH AND FILTER EVENTS


// Search complaints
complaintSearch.addEventListener("input", displayComplaints);

// Filter by status
statusFilter.addEventListener("change", displayComplaints);

// Filter by department
departmentFilter.addEventListener("change", displayComplaints);



// INITIALIZE


displayComplaints();