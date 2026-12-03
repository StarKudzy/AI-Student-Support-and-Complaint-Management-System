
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

    // Reset mobile details when opening a complaint
const mobilePanel =
    document.getElementById("complaint-info-panel");

const mobileButton =
    document.getElementById("mobile-details-btn");

if (mobilePanel && mobileButton) {

    mobilePanel.classList.remove("mobile-details-open");

    mobileButton.setAttribute("aria-expanded", "false");

    const arrow = document.getElementById("details-arrow");

    if (arrow) {
        arrow.textContent = "⌄";
    }
}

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

    document.getElementById("detail-submitted").textContent =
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


     // Display department conversation
displayMessages(complaintId);

// Update complaint progress
updateProgress(complaint.status);

// Update AI action summary
updateAISummary(complaintId);   


// UPDATE ACTION REQUIRED BANNER






// Demo metadata for the selected complaint
submittedDate.textContent =  complaint.date;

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

//complaint progress tracker

function updateProgress(status) {
    const tracker = document.getElementById("progress-tracker");

    if (!tracker) {
        console.error("Progress tracker not found");
        return;
    }

    tracker.innerHTML = "";

    const steps = [
        "Submitted",
        "Under Review",
        "Awaiting Student Response",
        "Resolved"
    ];

    let currentStep;

    if (status === "resolved"){
        currentStep = 3;

    }
    else if (status === "action"){
        currentStep = 2;
    }

    else {
        currentStep = 1;
    }


    steps.forEach((step, index) => {
        const element = document.createElement("div");
        element.className = "progress-step";

        if (index < currentStep) {
            element.classList.add("completed");

        }

        if (index === currentStep) {
            element.classList.add("current");

        }

        const dot = document.createElement("span");
        dot.className = "progress-dot";

        const label = document.createElement("span");
        label.textContent = step;

        element.appendChild(dot);
        element.appendChild(label);

        tracker.appendChild(element);
    });
}

//AI Summary 

function updateAISummary(complaintId) {

    const summaryElement = document.getElementById("ai-action-text");

    if (!summaryElement) {
        console.error("AI summary conatiner is not found");
        return;
    }

    const summaries = {

              "GIS-1045":
            "Action Required: Upload your bank transfer confirmation. Make sure the payment date, amount and transaction reference are visible. Student Finance will review the document after submission.",

        "GIS-1044":
            "IT Support is investigating your login issue. Confirm whether you have already tried resetting your password.",

        "GIS-1043":
            "Your enrollment documents have been verified. No further action is required.",

        "GIS-1042":
            "Your examination enquiry has been resolved. No further action is required."

    };

    summaryElement.textContent = summaries[complaintId] || "No action summary available.";

 }

 // ====================================
// MOBILE COMPLAINT DETAILS
// ====================================

const mobileDetailsButton =
    document.getElementById("mobile-details-btn");

const complaintInfoPanel =
    document.getElementById("complaint-info-panel");

const detailsArrow =
    document.getElementById("details-arrow");

if (mobileDetailsButton && complaintInfoPanel) {

    mobileDetailsButton.addEventListener("click", () => {

        const isOpen =
            complaintInfoPanel.classList.toggle(
                "mobile-details-open"
            );

        mobileDetailsButton.setAttribute(
            "aria-expanded",
            String(isOpen)
        );

        detailsArrow.textContent = isOpen ? "⌃" : "⌄";

    });

}
