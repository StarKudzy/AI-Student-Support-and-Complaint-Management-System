//slideshow
const slides = document.querySelectorAll(".hero-slide");
const heroTexts = document.querySelectorAll(".hero-text");
const dots = document.querySelectorAll(".hero-dot");
console.log("Dots found:", dots.length);
console.log("Images found:", slides.length);
console.log("Hero texts found: ", heroTexts.length);
console.log("Numbers of slides found:",slides.length);


let  currentSlide = 0;

function changeSlide() {
    slides[currentSlide].classList.remove("active");
    heroTexts[currentSlide].classList.remove("active");
    dots[currentSlide].classList.remove("active");
    currentSlide = (currentSlide + 1) % slides.length;
    slides[currentSlide].classList.add("active");
    heroTexts[currentSlide].classList.add("active");
    dots[currentSlide].classList.add("active");
    console.log("Current slide:",currentSlide);

}
setInterval(changeSlide, 5000);


// ====================================
// BACK TO TOP BUTTON
// ====================================

// Select the button
const backToTop = document.getElementById("back-to-top");

// Show the button after scrolling down
window.addEventListener("scroll", function() {

    if (window.scrollY > 400) {
        backToTop.classList.add("show");
    } else {
        backToTop.classList.remove("show");
    }

});

// Return to the top when clicked
backToTop.addEventListener("click", function() {

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});

// ====================================
// LOGIN AND REGISTRATION
// ====================================

// Select authentication elements
const authModal = document.getElementById("auth-modal");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authSubmit = document.getElementById("auth-submit");
const authMessage = document.getElementById("auth-message");
const registrationFields = document.getElementById("registration-fields");

// Track whether the user selected Login or Register
let authMode = "login";

// Open the login or registration popup
function openAuth(mode) {

    authMode = mode;

    authForm.reset();
    authMessage.textContent = "";

    if (mode === "register") {

        authTitle.textContent = "Student Registration";
        authSubmit.textContent = "Create Account";

        registrationFields.hidden = false;

        document.getElementById("full-name").required = true;
        document.getElementById("student-id").required = true;

    } else {

        authTitle.textContent = "Welcome Back";
        authSubmit.textContent = "Login";

        registrationFields.hidden = true;

        document.getElementById("full-name").required = false;
        document.getElementById("student-id").required = false;
    }

    authModal.hidden = false;
}


// ====================================
// OPEN LOGIN
// ====================================

document.querySelectorAll(".login-btn, .cta-login")
    .forEach((button) => {

        button.addEventListener("click", function() {
            openAuth("login");
        });

    });


// ====================================
// OPEN STUDENT REGISTRATION
// ====================================

document.querySelectorAll(".register-btn, .cta-register")
    .forEach((button) => {

        button.addEventListener("click", function() {
            openAuth("register");
        });

    });


// ====================================
// CLOSE POPUP
// ====================================

document.querySelector(".close-auth")
    .addEventListener("click", function() {

        authModal.hidden = true;

    });


// Close when clicking outside the form
authModal.addEventListener("click", function(event) {

    if (event.target === authModal) {
        authModal.hidden = true;
    }

});


// Close using the Escape key
document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {
        authModal.hidden = true;
    }

});


// ====================================
// LOGIN FORM SUBMISSION
// ====================================

authForm.addEventListener("submit", function(event) {

    event.preventDefault();

    if (authMode === "login") {

        // Demonstration login
        window.location.href = "dashboard.html";

    } else {

        // Registration requires backend integration
        authMessage.textContent =
            "Registration preview only. Account creation " +
            "will be connected to the backend.";

    }

});


// ====================================
// GET STARTED BUTTONS
// ====================================

document.querySelectorAll(
    ".get-started-btn, .contact-button"
).forEach((button) => {

    button.addEventListener("click", function() {
        openAuth("login");
    });

});


// ====================================
// HOW IT WORKS BUTTON
// ====================================

const howItWorksButton =
    document.querySelector(".how-it-works-btn");

if (howItWorksButton) {

    howItWorksButton.addEventListener("click", function() {

        document.getElementById("how-it-works")
            .scrollIntoView({
                behavior: "smooth"
            });

    });

}

// ====================================
// SCROLL ANIMATIONS
// ====================================

const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {

    const observer = new IntersectionObserver((entries) => {

        entries.forEach((entry) => {

            if (entry.isIntersecting) {

                entry.target.classList.add("visible");

                observer.unobserve(entry.target);

            }

        });

    }, {
        threshold: 0.1
    });

    revealElements.forEach((element) => {

        element.classList.add("animate");
        observer.observe(element);

    });

}
