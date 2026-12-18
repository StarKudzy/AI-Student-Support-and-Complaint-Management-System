/* =====================================================
   GISMA STUDENT SUPPORT SYSTEM
   MAIN JAVASCRIPT
   Landing Page + Complaint Dashboard
===================================================== */


/* =====================================================
   PART 1: LANDING PAGE INTERACTIONS
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* -----------------------------------------------
       1. AUTHENTICATION MODAL
    ----------------------------------------------- */

    const modal = document.getElementById("auth-modal");
    const closeModal = document.querySelector(".close-auth");

    const authForm = document.getElementById("auth-form");
    const authTitle = document.getElementById("auth-title");
    const authSubmit = document.getElementById("auth-submit");
    const authMessage = document.getElementById("auth-message");

    const registrationFields =
        document.getElementById("registration-fields");

    let authMode = "login";


    // Open login or registration modal

    function openAuth(mode) {
        if (!modal) return;

        authMode = mode;
        modal.hidden = false;
        modal.style.display = "flex";

        const fullName = document.getElementById("full-name");
        const studentId = document.getElementById("student-id");
        const email = document.getElementById("auth-email");
        const password = document.getElementById("auth-password");

        if (mode === "register") {
            authTitle.textContent = "Create Your Student Account";
            authSubmit.textContent = "Register →";
            registrationFields.hidden = false;
            confirmWrapper.hidden = false;
            fullName.required = true;
            email.required = true;
            confirmPassword.required = true;
            studentId.required = true;
            studentId.autocomplete = "username";
            password.autocomplete = "new-password";
        } else {
            authTitle.textContent = "Welcome Back";
            authSubmit.textContent = "Login →";
            registrationFields.hidden = true;
            confirmWrapper.hidden = true;
            fullName.required = false;
            email.required = false;
            confirmPassword.required = false;
            studentId.required = true;
            studentId.autocomplete = "username";
            password.autocomplete = "current-password";
        }

        authForm?.reset();

        if (authMessage) {
            authMessage.textContent = "";
        }
    }


    // Close modal

    function closeAuth() {

        if (!modal) return;

        modal.hidden = true;
        modal.style.display = "none";

        authForm?.reset();
    }


    // Login buttons

    document.querySelectorAll(
        ".login-btn, .cta-login"
    ).forEach(button => {

        button.addEventListener("click", () => {
            openAuth("login");
        });

    });


    // Registration buttons

    document.querySelectorAll(
        ".register-btn, .cta-register"
    ).forEach(button => {

        button.addEventListener("click", () => {
            openAuth("register");
        });

    });


    // Get Started buttons

    document.querySelectorAll(
        ".get-started-btn, .contact-button"
    ).forEach(button => {

        button.addEventListener("click", () => {
            openAuth("login");
        });

    });


    // Close button

    closeModal?.addEventListener("click", closeAuth);


    // Close by clicking outside

    modal?.addEventListener("click", event => {

        if (event.target === modal) {
            closeAuth();
        }

    });


    // Close using Escape

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" && modal && !modal.hidden) {
            closeAuth();
        }

    });


    /* -----------------------------------------------
       2. PASSWORD CONFIRMATION
    ----------------------------------------------- */

    const confirmPassword = document.getElementById("confirm-password");
    const confirmWrapper = document.getElementById("confirm-password-wrapper");


    /* -----------------------------------------------
       3. STUDENT AUTHENTICATION
    ----------------------------------------------- */

    authForm?.addEventListener("submit", async event => {

        event.preventDefault();

        const studentId = document.getElementById("student-id").value.trim();
        const email = document.getElementById("auth-email").value.trim();
        const password = document.getElementById("auth-password").value;

        if (!studentId || !password) {
            authMessage.textContent =
                "Please enter your Student ID and password.";
            return;
        }

        let requestData;
        let endpoint;

        if (authMode === "register") {

            const name = document.getElementById("full-name").value.trim();

            if (!name || !email) {
                authMessage.textContent =
                    "Please complete your name and email address.";
                return;
            }

            if (password.length < 8) {
                authMessage.textContent =
                    "Password must contain at least 8 characters.";
                return;
            }

            if (confirmPassword.value !== password) {
                authMessage.textContent =
                    "Passwords do not match.";
                return;
            }

            endpoint = "/api/student/register";

            requestData = {
                fullName: name,
                studentId,
                email,
                password
            };

        } else {

            endpoint = "/api/student/login";

            requestData = {
                studentId,
                password
            };

        }

        authSubmit.disabled = true;
        authSubmit.textContent = "Please wait...";
        authMessage.textContent = "";

        try {

            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify(requestData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    "Something went wrong. Please try again."
                );
            }

            if (authMode === "register") {

                authMode = "login";

                registrationFields.hidden = true;
                confirmWrapper.hidden = true;

                document.getElementById("full-name").required = false;
                document.getElementById("auth-email").required = false;

                confirmPassword.required = false;

                document.getElementById("auth-password").value = "";
                confirmPassword.value = "";

                document.getElementById("student-id").value = studentId;

                authTitle.textContent = "Welcome Back";
                authSubmit.textContent = "Login →";

                document.getElementById("auth-password").autocomplete =
                    "current-password";

                authMessage.textContent =
                    result.message ||
                    "Registration successful! Check your email to verify your account.";

            } else {

                authMessage.textContent =
                    "Login successful! Redirecting...";

                window.location.href = "/dashboard.html";

            }

        } catch (error) {

            console.error("Authentication error:", error);

            authMessage.textContent =
                error.message ||
                "Unable to connect to the server. Please try again.";

        } finally {

            authSubmit.disabled = false;

            authSubmit.textContent =
                authMode === "register" ? "Register →" : "Login →";

        }

    });


    /* -----------------------------------------------
       4. HERO SLIDESHOW
    ----------------------------------------------- */

    const slides = document.querySelectorAll(".hero-slide");
    const heroTexts = document.querySelectorAll(".hero-text");
    const dots = document.querySelectorAll(".hero-dot");

    let currentSlide = 0;
    let slideshowTimer;

    const slideImages = [
        "images/exterior.png",
        "images/interior.png"
    ];

    slides.forEach((slide, index) => {

        if (slideImages[index]) {

            slide.style.backgroundImage =
                `url("${slideImages[index]}")`;

        }

    });


    function showSlide(index) {

        if (!slides.length) return;

        currentSlide =
            (index + slides.length) % slides.length;

        slides.forEach((slide, i) => {

            slide.classList.toggle(
                "active",
                i === currentSlide
            );

        });

        heroTexts.forEach((text, i) => {

            text.classList.toggle(
                "active",
                i === currentSlide
            );

        });

        dots.forEach((dot, i) => {

            dot.classList.toggle(
                "active",
                i === currentSlide
            );

        });

    }


    function startSlideshow() {

        clearInterval(slideshowTimer);

        if (slides.length < 2) return;

        slideshowTimer = setInterval(() => {

            showSlide(currentSlide + 1);

        }, 6000);

    }


    dots.forEach((dot, index) => {

        dot.addEventListener("click", () => {

            showSlide(index);
            startSlideshow();

        });

    });


    if (slides.length) {

        showSlide(0);
        startSlideshow();

    }


    /* -----------------------------------------------
       5. HOW IT WORKS BUTTON
    ----------------------------------------------- */

    document.querySelectorAll(
        ".how-it-works-btn"
    ).forEach(button => {

        button.addEventListener("click", () => {

            document.getElementById(
                "how-it-works"
            )?.scrollIntoView({
                behavior: "smooth"
            });

        });

    });


    /* -----------------------------------------------
       6. NAVIGATION ACTIVE LINKS
    ----------------------------------------------- */

    const navigationLinks = document.querySelectorAll(
        ".nav-links a"
    );

    navigationLinks.forEach(link => {

        link.addEventListener("click", () => {

            navigationLinks.forEach(item => {
                item.classList.remove("active");
            });

            link.classList.add("active");

        });

    });


    // Update navigation when scrolling

    const navSections = [
        "home",
        "about",
        "how-it-works",
        "support",
        "contact"
    ].map(id => document.getElementById(id))
     .filter(Boolean);


    if ("IntersectionObserver" in window) {

        const sectionObserver = new IntersectionObserver(
            entries => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        navigationLinks.forEach(link => {

                            link.classList.toggle(
                                "active",
                                link.getAttribute("href") ===
                                `#${entry.target.id}`
                            );

                        });

                    }

                });

            },
            {
                threshold: 0.35
            }
        );

        navSections.forEach(section => {
            sectionObserver.observe(section);
        });

    }


    /* -----------------------------------------------
       7. REVEAL ANIMATIONS
    ----------------------------------------------- */

    const revealElements =
        document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {

        const revealObserver = new IntersectionObserver(
            entries => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("visible");

                        revealObserver.unobserve(entry.target);

                    }

                });

            },
            {
                threshold: 0.12
            }
        );

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });

    } else {

        revealElements.forEach(element => {
            element.classList.add("visible");
        });

    }


    /* -----------------------------------------------
       8. BACK TO TOP
    ----------------------------------------------- */

    const backToTop = document.getElementById(
        "back-to-top"
    );

    if (backToTop) {

        backToTop.style.display = "none";

        backToTop.addEventListener("click", () => {

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

        window.addEventListener("scroll", () => {

            backToTop.style.display =
                window.scrollY > 400 ? "flex" : "none";

        });

    }


    /* -----------------------------------------------
       9. LOGO CLICK
    ----------------------------------------------- */

    const logo = document.querySelector(".logo");

    logo?.addEventListener("click", () => {

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    });


    /* -----------------------------------------------
       10. DEPARTMENT CARDS
    ----------------------------------------------- */

    document.querySelectorAll(
        ".department-card"
    ).forEach(card => {

        card.style.cursor = "pointer";

        card.addEventListener("click", () => {

            openAuth("login");

        });

    });


    /* -----------------------------------------------
       11. FOOTER LINKS
    ----------------------------------------------- */

    document.querySelectorAll(
        ".footer a[href^='#']"
    ).forEach(link => {

        link.addEventListener("click", event => {

            const target = document.querySelector(
                link.getAttribute("href")
            );

            if (target) {

                event.preventDefault();

                target.scrollIntoView({
                    behavior: "smooth"
                });

            }

        });

    });


    /* =================================================
       PART 2: COMPLAINT DASHBOARD
       PRESERVED EXISTING FUNCTIONALITY
    ================================================= */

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


    /* -----------------------------------------------
       DASHBOARD ELEMENTS
    ----------------------------------------------- */

    const complaintsBody =
        document.getElementById("complaints-body");

    const searchInput =
        document.getElementById("global-search");

    const statCards =
        document.querySelectorAll(".stat-card");

    const filterButtons =
        document.querySelectorAll(".filter-btn");

    const noComplaints =
        document.getElementById("no-complaints");

    let currentFilter = "all";


    /* -----------------------------------------------
       UPDATE STATISTICS
    ----------------------------------------------- */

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


        const updateText = (id, value) => {

            const element = document.getElementById(id);

            if (element) {
                element.textContent = value;
            }

        };


        updateText("total-count", total);
        updateText("progress-count", progress);
        updateText("resolved-count", resolved);
        updateText("action-count", action);

        updateText("filter-all-count", total);
        updateText("filter-progress-count", progress);
        updateText("filter-resolved-count", resolved);
        updateText("filter-action-count", action);

    }


    /* -----------------------------------------------
       OPEN COMPLAINT
    ----------------------------------------------- */

    function openComplaint(complaintId) {

        window.location.href =
            "complaint-details.html?id=" +
            encodeURIComponent(complaintId);

    }


    /* -----------------------------------------------
       DISPLAY COMPLAINTS
    ----------------------------------------------- */

    function displayComplaints() {

        if (!complaintsBody) return;

        const searchText =
            searchInput?.value.toLowerCase().trim() || "";

        complaintsBody.innerHTML = "";


        const filteredComplaints = complaints.filter(
            complaint => {

                const matchesStatus =
                    currentFilter === "all" ||
                    complaint.status === currentFilter;

                const matchesSearch =
                    complaint.id.toLowerCase().includes(searchText) ||
                    complaint.subject.toLowerCase().includes(searchText) ||
                    complaint.department.toLowerCase().includes(searchText);

                return matchesStatus && matchesSearch;

            }
        );


        if (noComplaints) {
            noComplaints.hidden =
                filteredComplaints.length > 0;
        }


        filteredComplaints.forEach(complaint => {

            const row = document.createElement("tr");

            const statusLabels = {
                action: "Action Required",
                progress: "In Progress",
                resolved: "Resolved"
            };

            row.innerHTML = `
                <td class="complaint-id">
                    ${complaint.id}
                </td>

                <td>${complaint.subject}</td>

                <td>${complaint.department}</td>

                <td>
                    <span class="status ${complaint.status}">
                        ${statusLabels[complaint.status]}
                    </span>
                </td>

                <td>${complaint.date}</td>

                <td>
                    <button
                        type="button"
                        class="view-btn"
                        aria-label="View complaint ${complaint.id}">
                        →
                    </button>
                </td>
            `;


            row.querySelector(".view-btn")
                .addEventListener("click", () => {

                    openComplaint(complaint.id);

                });


            row.addEventListener("click", event => {

                if (!event.target.closest(".view-btn")) {

                    openComplaint(complaint.id);

                }

            });


            complaintsBody.appendChild(row);

        });

    }


    /* -----------------------------------------------
       CHANGE FILTER
    ----------------------------------------------- */

    function changeFilter(filter) {

        currentFilter = filter;

        statCards.forEach(card => {

            const selected =
                card.dataset.filter === filter;

            card.classList.toggle("selected", selected);

            card.setAttribute(
                "aria-pressed",
                String(selected)
            );

        });


        filterButtons.forEach(button => {

            const selected =
                button.dataset.filter === filter;

            button.classList.toggle("active", selected);

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );

        });


        displayComplaints();

    }


    /* -----------------------------------------------
       DASHBOARD EVENT LISTENERS
    ----------------------------------------------- */

    statCards.forEach(card => {

        card.addEventListener("click", () => {

            changeFilter(card.dataset.filter);

        });

    });


    filterButtons.forEach(button => {

        button.addEventListener("click", () => {

            changeFilter(button.dataset.filter);

        });

    });


    searchInput?.addEventListener("input", () => {

        displayComplaints();

    });


    /* -----------------------------------------------
       AI SUPPORT INSIGHTS
    ----------------------------------------------- */

    document.getElementById("view-action-btn")
        ?.addEventListener("click", () => {

            openComplaint("GIS-1045");

        });


    /* -----------------------------------------------
       INITIALIZE DASHBOARD
    ----------------------------------------------- */

    if (complaintsBody) {

        updateStatistics();
        changeFilter("all");

    }


    console.log(
        "GISMA Student Support: JavaScript initialized successfully."
    );

});


/* ==========================================
   INTERACTIVE STUDENT SUPPORT FEATURES
========================================== */

(() => {

    const featureCards = document.querySelectorAll(".feature-card");

    const detailsIcon = document.getElementById("feature-details-icon");
    const detailsTitle = document.getElementById("feature-details-title");
    const detailsDescription = document.getElementById("feature-details-description");
    const detailsList = document.getElementById("feature-details-list");

    const featureInformation = {

        support: {
            icon: "🎧",
            label: "STUDENT SUPPORT",
            title: "Get the help you need, all in one place.",
            description:
                "Submit your academic, financial, technical or administrative concerns through one convenient student support portal.",
            points: [
                "Submit complaints and support requests.",
                "Explain your concern in detail.",
                "Get connected to the appropriate university department.",
                "Receive assistance throughout your academic journey."
            ]
        },

        ai: {
            icon: "✦",
            label: "INTELLIGENT ASSISTANCE",
            title: "Smarter complaint handling with AI.",
            description:
                "Our AI assistant analyses the information you provide, identifies the nature of your concern and recommends the most appropriate university department.",
            points: [
                "Analyse complaint descriptions.",
                "Recommend the appropriate department.",
                "Identify potentially urgent concerns.",
                "Generate helpful response suggestions."
            ]
        },

        tracking: {
            icon: "📊",
            label: "COMPLAINT TRACKING",
            title: "Stay informed at every stage.",
            description:
                "Students can follow the progress of their submitted complaints and see when university staff review and respond to their concerns.",
            points: [
                "View submitted complaints.",
                "Check complaint status.",
                "Follow progress and staff updates.",
                "See when a complaint has been resolved."
            ]
        },

        notifications: {
            icon: "✉",
            label: "STUDENT NOTIFICATIONS",
            title: "Never miss an important update.",
            description:
                "Stay informed about your complaints through notifications and updates, helping you keep track of important responses from university departments.",
            points: [
                "Receive complaint status updates.",
                "Stay informed about new responses.",
                "View updates through your dashboard.",
                "Keep track of important support activity."
            ]
        }

    };


    function showFeature(featureKey) {

        const information = featureInformation[featureKey];

        if (!information) return;

        featureCards.forEach(card => {

            const isActive = card.dataset.feature === featureKey;

            card.classList.toggle("active", isActive);
            card.setAttribute("aria-expanded", isActive);

        });

        detailsIcon.textContent = information.icon;

        detailsTitle.textContent = information.title;

        detailsDescription.textContent = information.description;

        detailsList.innerHTML = "";

        information.points.forEach(point => {

            const listItem = document.createElement("li");

            listItem.textContent = point;

            detailsList.appendChild(listItem);

        });

        const detailsPanel = document.getElementById("feature-details");

        detailsPanel.classList.remove("feature-animate");

        void detailsPanel.offsetWidth;

        detailsPanel.classList.add("feature-animate");

    }


    featureCards.forEach(card => {

        card.addEventListener("click", () => {

            showFeature(card.dataset.feature);

        });

    });

})();

// ADMIN AND STAFF MENU

const roleMenuToggle = document.getElementById("role-menu-toggle");
const roleDropdown = document.getElementById("role-dropdown");

if (roleMenuToggle && roleDropdown) {

    roleMenuToggle.addEventListener("click", (event) => {
        event.stopPropagation();

        const isOpen = roleDropdown.classList.toggle("show");

        roleMenuToggle.setAttribute("aria-expanded", isOpen);
    });

    document.addEventListener("click", (event) => {
        if (!event.target.closest(".role-menu")) {
            roleDropdown.classList.remove("show");
            roleMenuToggle.setAttribute("aria-expanded", "false");
        }
    });
}