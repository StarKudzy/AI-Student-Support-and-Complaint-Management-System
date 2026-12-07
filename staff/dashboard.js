"use strict";

// ====================================
// DEMONSTRATION CONFIGURATION
// ====================================

// Frontend demonstration only:
// No authentication or real cross-user message delivery.

const DEMO_KEY = "gisma_staff_demo_state_v1";
const STUDENT_KEY = "gisma_demo_complaints";


// ====================================
// SAMPLE COMPLAINT DATA
// ====================================

const seed = [
    {
        id: "GIS-1045",
        subject: "Tuition Payment Issue",
        department: "Student Finance",
        status: "action",
        date: "24 Nov 2026",
        description: "Hello, my tuition payment is still showing as unpaid. Could you please check?"
    },
    {
        id: "GIS-1044",
        subject: "Student Portal Login",
        department: "IT Support",
        status: "progress",
        date: "23 Nov 2026",
        description: "I cannot access my student portal."
    },
    {
        id: "GIS-1043",
        subject: "Enrollment Documents",
        department: "Registry",
        status: "resolved",
        date: "21 Nov 2026",
        description: "I would like to verify my enrollment documents."
    },
    {
        id: "GIS-1042",
        subject: "Examination Results",
        department: "Examinations",
        status: "resolved",
        date: "20 Nov 2026",
        description: "I have an enquiry regarding my examination results."
    }
];


// ====================================
// SAMPLE CONVERSATIONS
// ====================================

const demoMessages = {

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
    ]

};


// ====================================
// LOCAL STORAGE FUNCTIONS
// ====================================

function readArray(key) {

    try {

        const value = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        return Array.isArray(value) ? value : [];

    } catch {

        return [];

    }

}


function readState() {

    try {

        const value = JSON.parse(
            localStorage.getItem(DEMO_KEY) || "{}"
        );

        return value &&
            typeof value === "object" &&
            !Array.isArray(value)
            ? value
            : {};

    } catch {

        return {};

    }

}


// ====================================
// APPLICATION STATE
// ====================================

let state = readState();

let department = "";

let view = "overview";

let currentId = null;


// ====================================
// DOM HELPER
// ====================================

const $ = (id) => document.getElementById(id);


// ====================================
// LOAD ALL COMPLAINTS
// ====================================

function allComplaints() {

    const map = new Map(
        seed.map((complaint) => [
            complaint.id,
            { ...complaint }
        ])
    );

    for (const complaint of readArray(STUDENT_KEY)) {

        if (
            complaint &&
            typeof complaint.id === "string" &&
            typeof complaint.subject === "string" &&
            typeof complaint.department === "string"
        ) {

            map.set(complaint.id, { ...complaint });

        }

    }

    return [...map.values()].map((complaint) => ({

        ...complaint,

        status:
            state.statuses?.[complaint.id] ||
            complaint.status ||
            "submitted"

    }));

}


// ====================================
// COMPLAINT STATUS LABELS
// ====================================

const statusLabel = {

    submitted: "Submitted",

    progress: "Under Review",

    action: "Awaiting Student",

    resolved: "Resolved"

};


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
// GET COMPLAINT MESSAGES
// ====================================

function getMessages(complaint) {

    const baseMessages =
        demoMessages[complaint.id] || [
            {
                sender: "student",
                message:
                    complaint.description ||
                    "Complaint submitted for review.",
                time: complaint.date || ""
            }
        ];

    return [
        ...baseMessages,
        ...(state.messages?.[complaint.id] || [])
    ];

}


// ====================================
// DISPLAY CONVERSATION MESSAGES
// ====================================

function renderMessages(complaint) {

    const container = $("messages");

    container.replaceChildren();

    for (const message of getMessages(complaint)) {

        const wrapper = document.createElement("div");

        wrapper.className =
            "bubble-wrap " +
            (
                message.sender === "department"
                    ? "department"
                    : "student"
            );

        const bubble = document.createElement("div");
        bubble.className = "bubble";
        bubble.textContent = message.message;

        const timestamp = document.createElement("span");
        timestamp.className = "time";
        timestamp.textContent = message.time || "";

        wrapper.append(bubble, timestamp);

        container.append(wrapper);

    }

    container.scrollTop = container.scrollHeight;

}


// ====================================
// OPEN COMPLAINT CONVERSATION
// ====================================

function openTicket(id) {

    const complaint = allComplaints().find(
        (item) => item.id === id
    );

    // Only show complaints assigned to this department
    if (!complaint || complaint.department !== department) {
        return;
    }

    currentId = id;

    $("list-view").hidden = true;

    $("ticket-view").hidden = false;


    // Complaint information
    $("ticket-id").textContent = complaint.id;

    $("ticket-subject").textContent = complaint.subject;

    $("ticket-meta").textContent =
        `${complaint.department} • ${complaint.date || "Date unavailable"}`;


    // Update status badge
    $("ticket-status").replaceWith(
        badge(complaint.status)
    );

    document.querySelector(
        ".ticket-heading .badge"
    ).id = "ticket-status";


    // Complaint description
    $("ticket-description").textContent =
        complaint.description || "No description available.";


    // Status selector
    $("status-select").value =
        statusLabel[complaint.status]
            ? complaint.status
            : "submitted";


    // Reset notice and reply field
    $("notice").textContent = "";

    $("reply-text").value = "";

    renderMessages(complaint);

}


// ====================================
// SAVE DEMONSTRATION STATE
// ====================================

function persist() {

    try {

        localStorage.setItem(
            DEMO_KEY,
            JSON.stringify(state)
        );

        return true;

    } catch {

        $("notice").textContent =
            "Could not save. Check local browser storage.";

        return false;

    }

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
// RETURN TO COMPLAINT LIST
// ====================================

$("back").addEventListener("click", () => {

    setView(view);

});


// ====================================
// SAVE COMPLAINT STATUS
// ====================================

$("save-status").addEventListener("click", () => {

    if (!currentId) {
        return;
    }

    state.statuses ??= {};

    state.statuses[currentId] =
        $("status-select").value;

    if (persist()) {

        openTicket(currentId);

        $("notice").textContent =
            "Demo status saved in this browser.";

    }

});


// ====================================
// SEND STAFF REPLY
// ====================================

$("reply-form").addEventListener("submit", (event) => {

    event.preventDefault();

    if (!currentId) {
        return;
    }

    const message = $("reply-text").value.trim();

    if (message.length < 2) {
        return;
    }

    state.messages ??= {};

    state.messages[currentId] ??= [];

    state.messages[currentId].push({

        sender: "department",

        message: message,

        time: new Date().toLocaleString("en-GB")

    });

    if (persist()) {

        const complaint = allComplaints().find(
            (item) => item.id === currentId
        );

        $("reply-text").value = "";

        renderMessages(complaint);

        $("notice").textContent =
            "Demo reply saved locally (not delivered to student).";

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
// INITIALIZE DASHBOARD
// ====================================

// The department is fixed to Student Finance for this demo.
// Later, it will come from the authenticated staff account.

// ====================================
// INITIALIZE AUTHENTICATED STAFF
// ====================================

async function initializeStaffDashboard() {

    try {

        const response = await fetch("/api/staff/me", {
            credentials: "same-origin"
        });

        if (!response.ok) {

            window.location.replace("/staff/login.html");

            return;

        }

        const data = await response.json();

        const staff = data.user;

        department = staff.department;

        // Display assigned department
        $("staff-department-label").textContent =
            staff.department;

        // Display staff member's name
        document.querySelector(
            ".topbar-user strong"
        ).textContent = staff.name;

        // Load the department dashboard
        setView("overview");

    } catch (error) {

        console.error("Authentication check failed:", error);

        window.location.replace("/staff/login.html");

    }

}

initializeStaffDashboard();



// ====================================
// STAFF LOGOUT
// ====================================

const logoutButton =
    document.getElementById("staff-logout");

if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        logoutButton.disabled = true;

        try {

            const response = await fetch(
                "/api/staff/logout",
                {
                    method: "POST",
                    credentials: "same-origin"
                }
            );

            if (!response.ok) {
                throw new Error("Logout request failed");
            }

            // Return to staff login
            window.location.replace("/staff/login.html");

        } catch (error) {

            console.error("Logout failed:", error);

            alert(
                "Unable to log out. Please try again."
            );

            logoutButton.disabled = false;

        }

    });

}