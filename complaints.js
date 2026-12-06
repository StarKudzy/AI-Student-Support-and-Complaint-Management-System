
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

// ====================================
// LOAD LOCALLY SAVED COMPLAINTS
// ====================================

const STORAGE_KEY = "gisma_demo_complaints";

function loadSavedComplaints() {

    try {

        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        if (!Array.isArray(saved)) {
            return;
        }

        saved.forEach((complaint) => {

            if (
                complaint &&
                typeof complaint.id === "string" &&
                typeof complaint.subject === "string" &&
                typeof complaint.department === "string" &&
                typeof complaint.status === "string" &&
                !complaints.some(item => item.id === complaint.id)
            ) {
                complaints.push(complaint);
            }

        });

    } catch (error) {

        console.error(
            "Could not load saved demo complaints:",
            error
        );

    }

}

loadSavedComplaints();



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

    document.getElementById("submit-complaint-section").hidden = true;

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


// ====================================
// SUBMIT COMPLAINT FUNCTIONALITY
// ====================================

const submitSection =
    document.getElementById("submit-complaint-section");

const submitForm =
    document.getElementById("submit-complaint-form");

const successPanel =
    document.getElementById("submission-success");


    // ====================================
// SHOW MY COMPLAINTS LIST
// ====================================

function showComplaintsList() {

    // Hide the submission form
    document.getElementById("submit-complaint-section").hidden = true;

    // Hide the complaint conversation
    document.getElementById("complaint-details").hidden = true;

    // Show the complaints page heading
    document.querySelector(".complaints-page-header").hidden = false;

    // Show the complaints table and filters
    document.querySelector(".complaints-workspace").hidden = false;

    // Refresh the complaint list
    displayComplaints();

    // Update browser URL
    const url = new URL(window.location.href);

    url.searchParams.delete("view");
    url.searchParams.delete("id");

    history.pushState({ view: "list" }, "", url);
    updateSidebarNavigation();

    // Return to the top of the page
    window.scrollTo(0, 0);
}

// ====================================
// SHOW SUBMISSION FORM
// ====================================

function showSubmitComplaint() {

    // Hide complaint list
    document.querySelector(".complaints-page-header").hidden = true;

    document.querySelector(".complaints-workspace").hidden = true;

    // Hide conversation
    document.getElementById("complaint-details").hidden = true;

    // Show submission
    submitSection.hidden = false;

    // Reset confirmation state
    submitForm.hidden = false;
    successPanel.hidden = true;

    // Update URL without reloading
    const url = new URL(window.location.href);

    url.searchParams.delete("id");
    url.searchParams.set("view", "submit");

    history.pushState({ view: "submit" }, "", url);
    updateSidebarNavigation();

    window.scrollTo(0, 0);
}


// ====================================
// GENERATE COMPLAINT REFERENCE
// ====================================

function generateComplaintReference() {

    let reference;

    do {

        const randomNumber =
            Math.floor(100000 + Math.random() * 900000);

        reference = "GIS-" + randomNumber;

    } while (complaints.some(item => item.id === reference));

    return reference;
}


// ====================================
// SUBMIT FORM
// ====================================

submitForm.addEventListener("submit", (event) => {

    event.preventDefault();

    if (!submitForm.reportValidity()) {
        return;
    }

    const subject =
        document.getElementById("complaint-subject").value.trim();

    const department =
        document.getElementById("complaint-department").value;

   
    const description =
        document.getElementById("complaint-description").value.trim();

    if (
        !subject ||
        !department ||
        description.length < 20
    ) {

        alert(
            "Please complete all required fields. " +
            "Your description must contain at least 20 characters."
        );

        return;
    }

    const complaintId = generateComplaintReference();

    const submittedAt = new Date();

    const newComplaint = {

        id: complaintId,

        subject: subject,

        department: department,

        category: category,

        description: description,

        status: "progress",

        date: submittedAt.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        }),

        submittedAt: submittedAt.toISOString()

    };


    // Save demonstration complaint
    let savedComplaints;

    try {

        savedComplaints = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        if (!Array.isArray(savedComplaints)) {
            savedComplaints = [];
        }

        savedComplaints.push(newComplaint);

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(savedComplaints)
        );

    } catch (error) {

        console.error("Could not save complaint:", error);

        alert(
            "The complaint could not be saved in this browser. " +
            "Please check that browser storage is available."
        );

        return;
    }


    // Update in-memory complaints
    complaints.push(newComplaint);

    // Refresh the complaint list
    displayComplaints();

    // Show confirmation
    document.getElementById(
        "new-complaint-reference"
    ).textContent = complaintId;

    submitForm.hidden = true;

    successPanel.hidden = false;

    window.scrollTo(0, 0);

});


// ====================================
// SELECTED FILES
// ====================================

document.getElementById("complaint-files")
    .addEventListener("change", (event) => {

        const files = Array.from(event.target.files);

        const fileList =
            document.getElementById("upload-file-list");

        fileList.textContent = files.length
            ? files.map(file => file.name).join(", ")
            : "";

    });


// ====================================
// CANCEL SUBMISSION
// ====================================

document.getElementById("cancel-complaint-btn")
    .addEventListener("click", () => {

        showComplaintsList();

    });


// ====================================
// RETURN TO MY COMPLAINTS
// ====================================

document.getElementById("view-submitted-complaints")
    .addEventListener("click", () => {

        submitForm.reset();

        document.getElementById(
            "upload-file-list"
        ).textContent = "";

        showComplaintsList();

    });


// ====================================
// OPEN FORM FROM URL
// ====================================

const submitParams =
    new URLSearchParams(window.location.search);

if (submitParams.get("view") === "submit") {

    showSubmitComplaint();

}

// ====================================
// UPDATE ACTIVE SIDEBAR LINK
// ====================================

function updateSidebarNavigation() {

    const myComplaints =
        document.getElementById("nav-my-complaints");

    const submitComplaint =
        document.getElementById("nav-submit-complaint");

    if (!myComplaints || !submitComplaint) {
        return;
    }

    const params =
        new URLSearchParams(window.location.search);

    const isSubmitView = params.get("view") === "submit";

    // Update highlighting
    myComplaints.classList.toggle("active", !isSubmitView);

    submitComplaint.classList.toggle("active", isSubmitView);

    // Update accessibility information
    if (isSubmitView) {
        myComplaints.removeAttribute("aria-current");
        submitComplaint.setAttribute("aria-current", "page");
    } else {
        submitComplaint.removeAttribute("aria-current");
        myComplaints.setAttribute("aria-current", "page");
    }
}

// Apply the correct highlighting when the page loads
updateSidebarNavigation();
