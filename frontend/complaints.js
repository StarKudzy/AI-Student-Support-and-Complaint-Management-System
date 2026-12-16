"use strict";

// ====================================
// API CONFIGURATION
// ====================================

const API_BASE = "/api/student/complaints";

let complaints = [];
let activeComplaintId = null;

let currentAIAnalysis = null;
let originalComplaintDescription = "";
let recommendedComplaintMessage = "";

// ====================================
// SOCKET.IO CONNECTION
// ====================================

const chatSocket = io();

// ====================================
// HTML ELEMENTS
// ====================================

const complaintsBody = document.getElementById("complaints-body");
const complaintSearch = document.getElementById("complaint-search");
const statusFilter = document.getElementById("status-filter");
const departmentFilter = document.getElementById("department-filter");
const resultsCount = document.getElementById("results-count");
const noComplaints = document.getElementById("no-complaints");

const submitSection = document.getElementById("submit-complaint-section");
const submitForm = document.getElementById("submit-complaint-form");
const successPanel = document.getElementById("submission-success");

const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const messageFeedback = document.getElementById("message-feedback");


// ====================================
// API REQUEST HELPER
// ====================================

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {
        credentials: "same-origin",

        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        },

        ...options
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
        window.location.href = "/";
        throw new Error("Your session has expired. Please log in again.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}


// ====================================
// LOAD STUDENT COMPLAINTS
// ====================================

async function loadComplaints() {

    complaintsBody.innerHTML = `
        <tr>
            <td colspan="6">Loading complaints...</td>
        </tr>
    `;

    try {

        const data = await apiRequest(API_BASE);

        complaints = data.complaints || [];

        displayComplaints();

    } catch (error) {

        console.error("Loading complaints failed:", error);

        complaintsBody.innerHTML = `
            <tr>
                <td colspan="6">${error.message}</td>
            </tr>
        `;

        resultsCount.textContent = "Unable to load complaints";

    }

}


// ====================================
// DISPLAY COMPLAINTS
// ====================================

function displayComplaints() {

    const searchText = complaintSearch.value.toLowerCase().trim();

    const selectedStatus = statusFilter.value;

    const selectedDepartment = departmentFilter.value;

    const filteredComplaints = complaints.filter(complaint => {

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

    complaintsBody.innerHTML = "";

    resultsCount.textContent =
        filteredComplaints.length +
        (filteredComplaints.length === 1
            ? " complaint"
            : " complaints");

    noComplaints.hidden = filteredComplaints.length > 0;

    filteredComplaints.forEach(complaint => {

        const row = document.createElement("tr");

        const statusLabels = {
            submitted: "Submitted",
            action: "Action Required",
            progress: "In Progress",
            resolved: "Resolved"
        };

        const statusText =
            statusLabels[complaint.status] || complaint.status;

        const cells = [
            complaint.id,
            complaint.subject,
            complaint.department,
            statusText,
            complaint.date
        ];

        cells.forEach((value, index) => {

            const cell = document.createElement("td");

            cell.textContent = value || "";

            if (index === 0) {
                cell.className = "complaint-id";
            }

            if (index === 3) {

                const badge = document.createElement("span");

                badge.className = "status " + complaint.status;
                badge.textContent = statusText;

                cell.textContent = "";
                cell.appendChild(badge);

            }

            row.appendChild(cell);

        });

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.type = "button";
        viewButton.className = "view-btn";
        viewButton.textContent = "View →";

        viewButton.addEventListener("click", () => {
            openComplaint(complaint.id);
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        complaintsBody.appendChild(row);

    });

}


// ====================================
// OPEN COMPLAINT DETAILS
// ====================================

async function openComplaint(complaintId, updateUrl = true) {

    activeComplaintId = complaintId;

    document.getElementById("submit-complaint-section").hidden = true;

    document.querySelector(".complaints-page-header").hidden = true;

    document.querySelector(".complaints-workspace").hidden = true;

    document.getElementById("complaint-details").hidden = false;

    const mobilePanel =
        document.getElementById("complaint-info-panel");

    const mobileButton =
        document.getElementById("mobile-details-btn");

    if (mobilePanel && mobileButton) {

        mobilePanel.classList.remove("mobile-details-open");

        mobileButton.setAttribute("aria-expanded", "false");

        document.getElementById("details-arrow").textContent = "⌄";

    }

    if (updateUrl) {

        const url = new URL(window.location.href);

        url.searchParams.set("id", complaintId);

        url.searchParams.delete("view");

        history.pushState({ complaintId }, "", url);

    }

    try {

        const data = await apiRequest(
            `${API_BASE}/${encodeURIComponent(complaintId)}`
        );

        const complaint = data.complaint;

        document.getElementById("detail-id").textContent =
            complaint.id;

        document.getElementById("detail-subject").textContent =
            complaint.subject;

        document.getElementById("detail-department").textContent =
            complaint.department;

        document.getElementById("detail-submitted").textContent =
            complaint.date;

        const statusLabels = {
            submitted: "Submitted",
            action: "Action Required",
            progress: "In Progress",
            resolved: "Resolved"
        };

        const statusElement =
            document.getElementById("detail-status");

        statusElement.textContent =
            statusLabels[complaint.status] || complaint.status;

        statusElement.className =
            "status " + complaint.status;

        document.getElementById("conversation-department").textContent =
            complaint.department;

        displayMessages(data.messages || []);

        // Join this complaint's real-time chat room
        chatSocket.emit("join-complaint", complaint.id);

        updateProgress(complaint.status);

        updateAISummary(complaint);

        const messageButton =
            messageForm.querySelector('button[type="submit"]');

        const isResolved = complaint.status === "resolved";

        messageInput.disabled = isResolved;
        messageButton.disabled = isResolved;

        messageInput.placeholder = isResolved
            ? "This complaint has been resolved."
            : "Type your message...";

        window.scrollTo({ top: 0, behavior: "smooth" });

    } catch (error) {

        console.error("Opening complaint failed:", error);

        alert(error.message);

        showComplaintsList();

    }

}


// ====================================
// DISPLAY CONVERSATION MESSAGES
// ====================================

function displayMessages(messages) {

    const chatContainer =
        document.getElementById("chat-messages");

    chatContainer.innerHTML = "";

    if (!messages.length) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent = "No messages yet.";

        chatContainer.appendChild(emptyMessage);

        return;

    }

    messages.forEach(item => {

        const messageElement = document.createElement("div");

        messageElement.className =
            "chat-message " + item.sender;

        const bubble = document.createElement("div");

        bubble.className = "message-bubble";
        bubble.textContent = item.message;

        const timestamp = document.createElement("span");

        timestamp.className = "message-time";
        timestamp.textContent = item.time || "";

        messageElement.appendChild(bubble);
        messageElement.appendChild(timestamp);

        chatContainer.appendChild(messageElement);

    });

    chatContainer.scrollTop = chatContainer.scrollHeight;

}

// ====================================
// APPEND REAL-TIME CHAT MESSAGE
// ====================================

function appendMessage(item) {

    const chatContainer =
        document.getElementById("chat-messages");

    // Remove the empty conversation message if present
    const emptyMessage = chatContainer.querySelector("p");

    if (emptyMessage && emptyMessage.textContent === "No messages yet.") {
        emptyMessage.remove();
    }

    // Prevent duplicate messages
    const existingMessages =
        chatContainer.querySelectorAll(".chat-message");

    const isDuplicate = Array.from(existingMessages).some(element => {

        const bubble = element.querySelector(".message-bubble");
        const timestamp = element.querySelector(".message-time");

        return (
            element.classList.contains(item.sender) &&
            bubble.textContent === item.message &&
            timestamp.textContent === (item.time || "")
        );

    });

    if (isDuplicate) {
        return;
    }

    const messageElement = document.createElement("div");

    messageElement.className =
        "chat-message " + item.sender;

    const bubble = document.createElement("div");

    bubble.className = "message-bubble";
    bubble.textContent = item.message;

    const timestamp = document.createElement("span");

    timestamp.className = "message-time";
    timestamp.textContent = item.time || "";

    messageElement.appendChild(bubble);
    messageElement.appendChild(timestamp);

    chatContainer.appendChild(messageElement);

    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// ====================================
// REAL-TIME MESSAGE LISTENER
// ====================================

chatSocket.on("new-message", item => {

    // Only display messages for the currently opened complaint
    if (!activeComplaintId) {
        return;
    }

    appendMessage(item);

});

chatSocket.on("chat-error", data => {

    console.error("Chat error:", data.message);

});


// ====================================
// SEND STUDENT MESSAGE
// ====================================

messageForm.addEventListener("submit", async event => {

    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message || !activeComplaintId) {
        return;
    }

    const sendButton =
        messageForm.querySelector('button[type="submit"]');

    sendButton.disabled = true;

    messageFeedback.textContent = "Sending message...";

    try {
        const data = await apiRequest(
    `${API_BASE}/${encodeURIComponent(activeComplaintId)}/messages`,
    {
        method: "POST",
        body: JSON.stringify({ message })
    }
);

messageInput.value = "";

messageFeedback.textContent = "Message sent successfully.";

// Display the saved message immediately.
// The duplicate check prevents it appearing twice
// when the Socket.IO event also arrives.
if (data.savedMessage) {
    appendMessage(data.savedMessage);
}

       

    } catch (error) {

        console.error("Sending message failed:", error);

        messageFeedback.textContent = error.message;

    } finally {

        sendButton.disabled = false;

    }

});


// ====================================
// COMPLAINT PROGRESS
// ====================================

function updateProgress(status) {

    const tracker = document.getElementById("progress-tracker");

    tracker.innerHTML = "";

    const steps = [
        "Submitted",
        "Under Review",
        "Awaiting Student Response",
        "Resolved"
    ];

    let currentStep = 1;

    if (status === "action") {
        currentStep = 2;
    } else if (status === "resolved") {
        currentStep = 3;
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


// ====================================
// AI ACTION SUMMARY
// ====================================

function updateAISummary(complaint) {

    const summaryElement =
        document.getElementById("ai-action-text");

    const summaries = {
        submitted:
            "Your complaint has been submitted and is awaiting review.",

        progress:
            "Your complaint is being reviewed by the assigned department.",

        action:
            "The department requires additional information from you. Please check the conversation.",

        resolved:
            "Your complaint has been resolved. No further action is currently required."
    };

    summaryElement.textContent =
        summaries[complaint.status] ||
        "Your complaint is being processed.";

}


// ====================================
// SHOW COMPLAINTS LIST
// ====================================

function showComplaintsList() {

    activeComplaintId = null;

    submitSection.hidden = true;

    document.getElementById("complaint-details").hidden = true;

    document.querySelector(".complaints-page-header").hidden = false;

    document.querySelector(".complaints-workspace").hidden = false;

    const url = new URL(window.location.href);

    url.searchParams.delete("id");
    url.searchParams.delete("view");

    history.pushState({ view: "list" }, "", url);

    updateSidebarNavigation();

    loadComplaints();

    window.scrollTo(0, 0);

}


// ====================================
// SHOW SUBMISSION FORM
// ====================================

function showSubmitComplaint() {

    document.querySelector(".complaints-page-header").hidden = true;

    document.querySelector(".complaints-workspace").hidden = true;

    document.getElementById("complaint-details").hidden = true;

    submitSection.hidden = false;

    submitForm.hidden = false;

    successPanel.hidden = true;

    const url = new URL(window.location.href);

    url.searchParams.delete("id");

    url.searchParams.set("view", "submit");

    history.pushState({ view: "submit" }, "", url);

    updateSidebarNavigation();

    window.scrollTo(0, 0);

}


// ====================================
// AI COMPLAINT ANALYSIS
// ====================================

submitForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!submitForm.reportValidity()) {
        return;
    }

    const subject =
        document.getElementById("complaint-subject").value.trim();

    const description =
        document.getElementById("complaint-description").value.trim();

    const submitButton =
        submitForm.querySelector('button[type="submit"]');

    const reviewPanel =
        document.getElementById("ai-complaint-review");

    submitButton.disabled = true;
    submitButton.textContent = "✨ Analysing complaint...";

    try {

        const data = await apiRequest(
            `${API_BASE}/analyze`,
            {
                method: "POST",
                body: JSON.stringify({
                    subject,
                    description
                })
            }
        );

        currentAIAnalysis = data.analysis;

        originalComplaintDescription = description;

        recommendedComplaintMessage =
            data.analysis.recommendedMessage || "";

        // Display AI recommendation
        document.getElementById(
            "ai-recommended-department"
        ).textContent =
            data.analysis.department || "Human review required";

        document.getElementById(
            "ai-department-reason"
        ).textContent =
            data.analysis.reason || "";

        // Set the initial message
        document.getElementById(
            "ai-review-message"
        ).value = recommendedComplaintMessage;

        // Reset message selection
        document.querySelector(
            'input[name="message-choice"][value="improved"]'
        ).checked = true;

        // Display review panel
        submitForm.hidden = true;
        reviewPanel.hidden = false;

        // Prevent submission if AI requires human review
        const confirmButton =
            document.getElementById("confirm-ai-complaint");

        if (
            data.analysis.needsHumanReview ||
            !data.analysis.department
        ) {

            confirmButton.disabled = true;

            document.getElementById(
                "ai-department-reason"
            ).textContent =
                data.analysis.reason ||
                "Your complaint needs additional review before it can be submitted.";

        } else {

            confirmButton.disabled = false;

        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    } catch (error) {

        console.error("AI complaint analysis failed:", error);

        alert(error.message);

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "✨ Continue with AI →";

    }

});


// ====================================
// SELECT ORIGINAL OR AI MESSAGE
// ====================================

document.querySelectorAll(
    'input[name="message-choice"]'
).forEach(option => {

    option.addEventListener("change", () => {

        const messageField =
            document.getElementById("ai-review-message");

        if (option.value === "original" && option.checked) {

            messageField.value = originalComplaintDescription;

        }

        if (option.value === "improved" && option.checked) {

            messageField.value = recommendedComplaintMessage;

        }

    });

});


// ====================================
// EDIT ORIGINAL COMPLAINT
// ====================================

document.getElementById("edit-original-complaint")
    .addEventListener("click", () => {

        document.getElementById(
            "ai-complaint-review"
        ).hidden = true;

        submitForm.hidden = false;

    });


// ====================================
// CONFIRM AND SUBMIT AI-REVIEWED COMPLAINT
// ====================================

document.getElementById("confirm-ai-complaint")
    .addEventListener("click", async () => {

        if (
            !currentAIAnalysis ||
            currentAIAnalysis.needsHumanReview ||
            !currentAIAnalysis.department
        ) {

            alert(
                "This complaint requires human review before submission."
            );

            return;

        }

        const reviewedMessage =
            document.getElementById("ai-review-message").value.trim();

        if (!reviewedMessage || reviewedMessage.length < 10) {

            alert("Please provide a valid complaint message.");

            return;

        }

        const confirmButton =
            document.getElementById("confirm-ai-complaint");

        confirmButton.disabled = true;
        confirmButton.textContent = "Submitting...";

        try {

            const data = await apiRequest(API_BASE, {

                method: "POST",

                body: JSON.stringify({
                    subject: document.getElementById(
                        "complaint-subject"
                    ).value.trim(),

                    description: originalComplaintDescription,

                    reviewedMessage
                })

            });

            document.getElementById(
                "new-complaint-reference"
            ).textContent = data.complaint.id;

            document.getElementById(
                "ai-complaint-review"
            ).hidden = true;

            successPanel.hidden = false;

            await loadComplaints();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        } catch (error) {

            console.error("Complaint submission failed:", error);

            alert(error.message);

        } finally {

            confirmButton.disabled = false;
            confirmButton.textContent = "Confirm & Submit →";

        }

    });

// ====================================
// SELECTED FILES
// ====================================

document.getElementById("complaint-files")
    .addEventListener("change", event => {

        const files = Array.from(event.target.files);

        document.getElementById("upload-file-list").textContent =
            files.length
                ? files.map(file => file.name).join(", ")
                : "";

    });


// ====================================
// CANCEL SUBMISSION
// ====================================

document.getElementById("cancel-complaint-btn")
    .addEventListener("click", showComplaintsList);


// ====================================
// RETURN TO MY COMPLAINTS
// ====================================

document.getElementById("view-submitted-complaints")
    .addEventListener("click", () => {

        submitForm.reset();

        document.getElementById("upload-file-list").textContent = "";

        showComplaintsList();

    });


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
            complaintInfoPanel.classList.toggle("mobile-details-open");

        mobileDetailsButton.setAttribute(
            "aria-expanded",
            String(isOpen)
        );

        detailsArrow.textContent = isOpen ? "⌃" : "⌄";

    });

}


// ====================================
// SIDEBAR NAVIGATION
// ====================================

function updateSidebarNavigation() {

    const myComplaints =
        document.getElementById("nav-my-complaints");

    const submitComplaint =
        document.getElementById("nav-submit-complaint");

    const isSubmitView =
        new URLSearchParams(window.location.search).get("view") === "submit";

    myComplaints.classList.toggle("active", !isSubmitView);

    submitComplaint.classList.toggle("active", isSubmitView);

    if (isSubmitView) {

        myComplaints.removeAttribute("aria-current");

        submitComplaint.setAttribute("aria-current", "page");

    } else {

        submitComplaint.removeAttribute("aria-current");

        myComplaints.setAttribute("aria-current", "page");

    }

}


// ====================================
// BROWSER BACK/FORWARD
// ====================================

window.addEventListener("popstate", () => {

    const params = new URLSearchParams(window.location.search);

    const complaintId = params.get("id");

    const view = params.get("view");

    updateSidebarNavigation();

    if (complaintId) {

        openComplaint(complaintId, false);

    } else if (view === "submit") {

        submitSection.hidden = false;

        document.querySelector(".complaints-page-header").hidden = true;

        document.querySelector(".complaints-workspace").hidden = true;

        document.getElementById("complaint-details").hidden = true;

    } else {

        showComplaintsList();

    }

});


// ====================================
// INITIALIZE PAGE
// ====================================

async function initializeComplaintsPage() {

    updateSidebarNavigation();

    const params = new URLSearchParams(window.location.search);

    const complaintId = params.get("id");

    if (complaintId) {

        await loadComplaints();

        await openComplaint(complaintId, false);

    } else if (params.get("view") === "submit") {

        showSubmitComplaint();

    } else {

        showComplaintsList();

    }

}

initializeComplaintsPage();

// ====================================
// LOAD LOGGED-IN STUDENT DETAILS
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
            throw new Error("Unable to load student details.");
        }

        const data = await response.json();
        const student = data.user;

        if (!student || student.role !== "student") {
            window.location.replace("/");
            return;
        }

        document.getElementById("student-name").textContent =
            student.name;

        document.getElementById("student-role").textContent =
            `Student ID: ${student.studentId}`;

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

loadStudentAccount();