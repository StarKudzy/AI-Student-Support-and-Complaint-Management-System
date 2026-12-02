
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



// OPEN COMPLAINT CONVERSATION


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


// UPDATE ACTION REQUIRED BANNER


const actionBanner =
    document.getElementById("required-action-banner");

const actionTitle =
    document.getElementById("required-action-title");

const actionDescription =
    document.getElementById("required-action-description");

const replyDeadline =
    document.getElementById("reply-deadline");

const submittedDate =
    document.getElementById("detail-submitted");


// Demo metadata for the selected complaint
submittedDate.textContent = "Submitted " + complaint.date;

if (complaint.status === "action") {

    actionBanner.hidden = false;

    actionTitle.textContent =
        "Student Finance needs your payment receipt";

    actionDescription.textContent =
        "Upload your bank transfer confirmation so the department can continue reviewing your case.";

    replyDeadline.textContent =
        "Your response is required";

} else {

    actionBanner.hidden = true;

    replyDeadline.textContent = "";

}    

  // TEST CONVERSATION
console.log("1. Loading conversation...");
displayMessages(complaintId);
console.log("2. Conversation loaded");

// TEST PROGRESS
console.log("3. Loading progress...");
updateProgress(complaint.status);
console.log("4. Progress loaded");

// TEST AI SUMMARY
console.log("5. Loading AI summary...");
updateAISummary(complaintId);
console.log("6. AI summary loaded");

    console.log("Selected complaint:", complaintId);
console.log("Complaint status:", complaint.status);
console.log("Conversation data:", conversations[complaintId]);
console.log("Progress container:", document.getElementById("progress-tracker"));
console.log("AI summary container:", document.getElementById("ai-action-text"));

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


// ====================================
// ACTION BANNER BUTTONS
// ====================================

const uploadActionButton =
    document.getElementById("upload-required-document");

const replyActionButton =
    document.getElementById("reply-to-department");


// Open existing attachment picker
uploadActionButton.addEventListener("click", () => {

    document.getElementById("message-attachment").click();

});


// Focus existing message composer
replyActionButton.addEventListener("click", () => {

    document.getElementById("message-input").focus();

});

// ====================================
// DEMONSTRATION CONVERSATIONS
// ====================================

const conversations = {

    "GIS-1045": [
        {
            sender: "student",
            message: "Hello, my tuition payment is still showing as unpaid. Could you please check?",
            time: "20 Nov 2026, 14:12"
        },
        {
            sender: "department",
            message: "Hello Sarah. Please upload your bank confirmation so we can verify your payment.",
            time: "24 Nov 2026, 09:40"
        }
    ],

    "GIS-1044": [
        {
            sender: "student",
            message: "I cannot access my student portal.",
            time: "23 Nov 2026, 08:45"
        },
        {
            sender: "department",
            message: "We are investigating your login issue. Have you tried resetting your password?",
            time: "23 Nov 2026, 11:20"
        }
    ],

    "GIS-1043": [
        {
            sender: "department",
            message: "Your enrollment documents have been verified.",
            time: "21 Nov 2026"
        }
    ],

    "GIS-1042": [
        {
            sender: "department",
            message: "Your examination enquiry has been resolved.",
            time: "20 Nov 2026"
        }
    ]

};


// ====================================
// DISPLAY CONVERSATION MESSAGES
// ====================================

function displayMessages(complaintId) {

    const chatContainer =
        document.getElementById("chat-messages");

    if (!chatContainer) {
        console.error("Chat container not found");
        return;
    }

    chatContainer.innerHTML = "";

    const messages = conversations[complaintId] || [];

    messages.forEach((item) => {

        const messageElement = document.createElement("div");

        messageElement.className =
            "chat-message " + item.sender;

        const bubble = document.createElement("div");

        bubble.className = "message-bubble";
        bubble.textContent = item.message;

        const timestamp = document.createElement("span");

        timestamp.className = "message-time";
        timestamp.textContent = item.time;

        messageElement.appendChild(bubble);
        messageElement.appendChild(timestamp);

        chatContainer.appendChild(messageElement);

    });

    chatContainer.scrollTop = chatContainer.scrollHeight;
}