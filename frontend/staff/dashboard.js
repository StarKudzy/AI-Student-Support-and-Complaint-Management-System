"use strict";

const staffSocket = io();


// Complaints loaded from the backend
let complaintsData = [];

// ====================================
// COMPLAINT STATUS LABELS
// ====================================

const statusLabel = {
    submitted: "New / Submitted",
    progress: "In Progress",
    action: "Awaiting Student",
    resolved: "Resolved"
};




// ====================================
// APPLICATION STATE
// ====================================


let department = "";

let view = "overview";

let currentId = null;

let messageRenderVersion = 0;


// ====================================
// DOM HELPER
// ====================================

const $ = (id) => document.getElementById(id);


// ====================================
// LOAD ALL COMPLAINTS
// ====================================

function allComplaints() {
    return complaintsData.map((complaint) => ({
        ...complaint,
        status: complaint.status || "submitted"
    }));
}

// ====================================
// CREATE STATUS BADGE
// ====================================

function badge(status) {

    const element = document.createElement("span");

    element.className =
        "badge " +
        (statusLabel[status] ? status : "submitted");

    element.textContent =
        statusLabel[status] || "Submitted";

    return element;

}


// ====================================
// FILTER DEPARTMENT COMPLAINTS
// ====================================

function deptComplaints() {

    return allComplaints().filter(
        (complaint) => complaint.department === department
    );

}


// ====================================
// CHANGE DASHBOARD VIEW
// ====================================
function setView(next) {

    view = next;
    currentId = null;

    $("topbar-title").textContent = "Department Workspace";
    $("topbar-meta").textContent = "";

    $("list-view").hidden = false;
    $("ticket-view").hidden = true;

    // Update active sidebar navigation
    document.querySelectorAll(".nav").forEach((nav) => {

        nav.classList.toggle(
            "active",
            nav.dataset.view === view
        );

    });

    const titles = {

        overview: "Department Dashboard",
        assigned: "Assigned Complaints",
        waiting: "Awaiting Student Response",
        resolved: "Resolved Complaints"

    };

    // Display department name on dashboard
    $("page-title").textContent =
        view === "overview"
            ? `${department} Dashboard`
            : titles[view];

    $("table-title").textContent =
        view === "overview"
            ? "Recent Assigned Complaints"
            : titles[view];

    render();

    document.querySelector(".sidebar").classList.remove("open");

}

// ====================================
// RENDER DASHBOARD
// ====================================

function render() {

    const items = deptComplaints();

    // Department statistics
    const stats = [
        {
            label: "Total Assigned",
            n: items.length,
            footer: "All cases in your department"
        },
        {
            label: "New / Submitted",
            n: items.filter(
                (item) => item.status === "submitted"
            ).length,
            footer: "Needs initial review"
        },
        {
            label: "Awaiting Student",
            n: items.filter(
                (item) => item.status === "action"
            ).length,
            footer: "Student response requested"
        },
        {
            label: "Resolved",
            n: items.filter(
                (item) => item.status === "resolved"
            ).length,
            footer: "Completed cases"
        }
    ];


    // Display statistics cards
    $("stats").replaceChildren(
        ...stats.map((stat) => {

            const element = document.createElement("div");
            element.className = "stat";

            const label = document.createElement("small");
            label.textContent = stat.label;

            const number = document.createElement("strong");
            number.textContent = stat.n;

            const footer = document.createElement("div");
            footer.className = "foot";
            footer.textContent = stat.footer;

            element.append(label, number, footer);

            return element;

        })
    );


    // Search complaints
    const searchText = $("search").value.trim().toLowerCase();

    const filtered = items.filter((complaint) => {

        const matchesView =
            (view !== "waiting" || complaint.status === "action") &&
            (view !== "resolved" || complaint.status === "resolved");

        const matchesSearch =
            complaint.id.toLowerCase().includes(searchText) ||
            complaint.subject.toLowerCase().includes(searchText);

        return matchesView && matchesSearch;

    });


    // Update complaint count
    $("results-count").textContent =
        `${filtered.length} complaint${filtered.length === 1 ? "" : "s"}`;

    // Empty state
    $("empty").hidden = filtered.length > 0;

    // Clear existing table
    const tableBody = $("complaints-table");

    tableBody.replaceChildren();


    // Display complaints
    filtered.forEach((complaint) => {

        const row = document.createElement("tr");

        // Reference, subject and department
        for (const value of [
            complaint.id,
            complaint.subject,
            complaint.department
        ]) {

            const cell = document.createElement("td");
            cell.textContent = value;

            row.append(cell);

        }


        // Status
        const statusCell = document.createElement("td");

        statusCell.append(
            badge(complaint.status)
        );

        row.append(statusCell);


        // Date
        const dateCell = document.createElement("td");

        dateCell.textContent = complaint.date || "—";

        row.append(dateCell);


        // Open complaint button
        const actionCell = document.createElement("td");

        const openButton = document.createElement("button");

        openButton.className = "open-btn";
        openButton.textContent = "Open →";

        openButton.addEventListener("click", () => {

            openTicket(complaint.id);

        });

        actionCell.append(openButton);

        row.append(actionCell);

        tableBody.append(row);

    });

}



// ====================================
// LOAD CONVERSATION MESSAGES
// ====================================

async function renderMessages(complaint) {
    if (!complaint) return;

    const container = $("messages");
    const renderVersion = ++messageRenderVersion;

    try {
        const response = await fetch(
            `/api/staff/complaints/${encodeURIComponent(complaint.id)}/messages`,
            {
                credentials: "same-origin"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not load messages.");
        }

        // Ignore outdated requests
        if (
            renderVersion !== messageRenderVersion ||
            currentId !== complaint.id
        ) {
            return;
        }

        const messages = result.messages || [];

        // Clear only when the latest request has completed
        container.replaceChildren();

        if (messages.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.textContent = "No messages yet.";
            container.append(emptyMessage);
            return;
        }

        messages.forEach(message => {
            const wrapper = document.createElement("div");

            wrapper.className =
                "bubble-wrap " +
                (message.sender === "department"
                    ? "department"
                    : "student");

            const bubble = document.createElement("div");
            bubble.className = "bubble";
            bubble.textContent = message.message;

            const timestamp = document.createElement("span");
            timestamp.className = "time";

            timestamp.textContent = message.name
                ? `${message.name} • ${message.time || ""}`
                : message.time || "";

            wrapper.append(bubble, timestamp);
            container.append(wrapper);
        });

        container.scrollTop = container.scrollHeight;

    } catch (error) {
        if (renderVersion !== messageRenderVersion) return;

        console.error("Message loading failed:", error);
        container.textContent = "Unable to load this conversation.";
    }
}
// ====================================
// REAL-TIME CHAT
// ====================================

staffSocket.on("new-message", () => {
    if (!currentId) return;

    const complaint = allComplaints().find(
        item => item.id === currentId
    );

    if (complaint) {
        renderMessages(complaint);
    }
});

staffSocket.on("chat-error", (data) => {
    console.error("Chat error:", data.message);
});


// ====================================
// OPEN COMPLAINT
// ====================================



function openTicket(id) {

    const complaint = allComplaints().find(
        item => item.id === id
    );

    // Only show complaints assigned to this department
    if (!complaint || complaint.department !== department) {
        return;
    }

    currentId = id;

    $("list-view").hidden = true;
    $("ticket-view").hidden = false;

    // ====================================
    // COMPLAINT HEADER
    // ====================================

    $("topbar-title").textContent = complaint.subject;

    $("topbar-meta").textContent =
        `${complaint.id} • ${complaint.date || "Date unavailable"}`;

    // ====================================
    // AI COMPLAINT ANALYSIS
    // ====================================

    const analysis = complaint.aiAnalysis || {};

    console.log("COMPLAINT:", complaint);
    console.log("AI ANALYSIS:", analysis);

    // Priority
    $("ai-priority").textContent =
        complaint.priority ||
        analysis.priority ||
        "Not available";

    // AI-generated summary
    $("ai-summary").textContent =
        analysis.complaintSummary ||
        "No AI summary available.";

    // Recommended actions
    const actionsElement = $("ai-actions");

    actionsElement.replaceChildren();

    const actions = analysis.recommendedActions || [];

    if (Array.isArray(actions) && actions.length > 0) {

        actions.forEach(action => {

            const li = document.createElement("li");

            li.textContent =
                typeof action === "string"
                    ? action
                    : action.description || action.action || "";

            actionsElement.appendChild(li);

        });

    } else {

        const li = document.createElement("li");

        li.textContent = "No recommendations available.";

        actionsElement.appendChild(li);

    }

    // ====================================
    // STATUS
    // ====================================

    $("status-select").value =
        statusLabel[complaint.status]
            ? complaint.status
            : "submitted";

    // Reset notice and reply field
    $("notice").textContent = "";
    $("reply-text").value = "";

    // ====================================
    // CONVERSATION
    // ====================================

    staffSocket.emit("join-complaint", complaint.id);

    renderMessages(complaint);
}


// ====================================
// SIDEBAR NAVIGATION
// ====================================

document.querySelectorAll(".nav").forEach((nav) => {

    nav.addEventListener("click", () => {

        setView(nav.dataset.view);

    });

});


// ====================================
// SEARCH COMPLAINTS
// ====================================

$("search").addEventListener("input", render);





// ====================================
// SAVE COMPLAINT STATUS
// ====================================

$("save-status").addEventListener("click", async () => {

    if (!currentId) {
        return;
    }

    const newStatus = $("status-select").value;

    try {

        const response = await fetch(
            `/api/staff/complaints/${encodeURIComponent(currentId)}/status`,
            {
                method: "PATCH",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not update status.");
        }

        // Update the frontend copy using the backend response
        const index = complaintsData.findIndex(
            complaint => complaint.id === currentId
        );

        if (index !== -1) {
            complaintsData[index] = result.complaint;
        }

        const savedId = currentId;

        openTicket(savedId);

        $("notice").textContent = "Complaint status updated successfully.";

    } catch (error) {

        console.error("Status update failed:", error);

        $("notice").textContent = error.message;

    }

});



// ====================================
// SEND STAFF REPLY
// ====================================

$("reply-form").addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!currentId) {
        return;
    }

    const message = $("reply-text").value.trim();

    if (message.length < 2) {
        $("notice").textContent = "Please enter a message.";
        return;
    }

    const submitButton = $("reply-form").querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;

    try {

        const response = await fetch(
            `/api/staff/complaints/${encodeURIComponent(currentId)}/messages`,
            {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    message
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not send reply.");
        }

        $("reply-text").value = "";

        const complaint = allComplaints().find(
            item => item.id === currentId
        );

        await renderMessages(complaint);

        $("notice").textContent = "Reply sent successfully.";

    } catch (error) {

        console.error("Reply failed:", error);

        $("notice").textContent = error.message;

    } finally {

        submitButton.disabled = false;

    }

});


// ====================================
// MOBILE SIDEBAR
// ====================================

$("menu-toggle").addEventListener("click", () => {

    document.querySelector(".sidebar")
        .classList.toggle("open");

});



// ====================================
// INITIALIZE AUTHENTICATED STAFF
// ====================================

async function initializeStaffDashboard() {
    try {
        // Verify the staff session
        const authResponse = await fetch("/api/staff/me", {
            credentials: "same-origin"
        });

        if (!authResponse.ok) {
            window.location.replace("/staff/login.html");
            return;
        }

        const authData = await authResponse.json();
        const staff = authData.user;

        department = staff.department;

        // Display staff information
        $("staff-department-label").textContent = staff.department;

        document.querySelector(".topbar-user strong").textContent =
            staff.name;

        // Fetch complaints from the backend
        const complaintsResponse = await fetch("/api/staff/complaints", {
            credentials: "same-origin"
        });

        if (!complaintsResponse.ok) {
            throw new Error("Unable to load department complaints.");
        }

        const complaintsDataResponse = await complaintsResponse.json();

        complaintsData = Array.isArray(complaintsDataResponse.complaints)
            ? complaintsDataResponse.complaints
            : [];

        // Display the dashboard
        setView("overview");

    } catch (error) {
        console.error("Dashboard initialization failed:", error);

        $("results-count").textContent =
            "Unable to load complaints. Please refresh the page.";

        $("empty").hidden = false;
        $("empty").textContent =
            "Could not connect to the complaints service.";
    }
}

initializeStaffDashboard();

// ====================================
// STAFF LOGOUT
// ====================================

const staffLogoutButton = document.getElementById("staff-logout");

if (staffLogoutButton) {
    staffLogoutButton.addEventListener("click", async () => {
        staffLogoutButton.disabled = true;

        try {
            const response = await fetch("/api/staff/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error("Logout failed.");
            }

            window.location.replace("/staff/login.html");

        } catch (error) {
            console.error("Staff logout error:", error);
            alert("Unable to log out. Please try again.");
            staffLogoutButton.disabled = false;
        }
    });
}