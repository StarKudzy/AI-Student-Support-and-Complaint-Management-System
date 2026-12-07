"use strict";

require("dotenv").config();

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");

const path = require("path");

const app = express();

const PORT = process.env.PORT || 3000;

const PROJECT_ROOT = path.join(__dirname, "..");


// ====================================
// CONFIGURATION
// ====================================

const requiredVariables = [
    "SESSION_SECRET",
    "DEMO_STAFF_ID",
    "DEMO_STAFF_PASSWORD",
    "DEMO_STAFF_NAME",
    "DEMO_STAFF_DEPARTMENT"
];

for (const name of requiredVariables) {

    if (!process.env[name]) {

        throw new Error(
            `Missing required environment variable: ${name}`
        );

    }

}


// ====================================
// MIDDLEWARE
// ====================================

app.use(express.json({ limit: "20kb" }));

app.use(session({

    name: "gisma_staff_session",

    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 1000 * 60 * 60 * 2
    }

}));


// ====================================
// DEMONSTRATION STAFF ACCOUNT
// ====================================

let demoStaff;


// ====================================
// AUTHENTICATION MIDDLEWARE
// ====================================

function requireStaff(req, res, next) {

    if (
        !req.session.user ||
        req.session.user.role !== "staff"
    ) {

        if (req.path.endsWith(".html")) {

            return res.redirect("/staff/login.html");

        }

        return res.status(401).json({
            message: "Authentication required."
        });

    }

    next();

}


// ====================================
// LIMIT LOGIN ATTEMPTS
// ====================================

const loginLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 10,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    message: {
        message: "Too many login attempts. Please try again later."
    }

});


// ====================================
// STAFF LOGIN
// ====================================

app.post("/api/staff/login", loginLimiter, async (req, res) => {

    const { staffId, password, department } = req.body || {};

    if (
        typeof staffId !== "string" ||
        typeof password !== "string" ||
        typeof department !== "string"
    ) {

        return res.status(400).json({
            message: "Please provide valid login information."
        });

    }

    const validId =
        staffId.trim().toUpperCase() === demoStaff.staffId;

    const validPassword = await bcrypt.compare(
        password,
        demoStaff.passwordHash
    );

    const validDepartment =
        department === demoStaff.department;

    if (!validId || !validPassword || !validDepartment) {

        return res.status(401).json({
            message: "Invalid Staff ID, password or department."
        });

    }

    req.session.regenerate((error) => {

        if (error) {

            return res.status(500).json({
                message: "Unable to start login session."
            });

        }

        req.session.user = {

            staffId: demoStaff.staffId,

            name: demoStaff.name,

            department: demoStaff.department,

            role: "staff"

        };

        req.session.save((saveError) => {

            if (saveError) {

                return res.status(500).json({
                    message: "Unable to save login session."
                });

            }

            res.json({
                message: "Login successful.",
                user: req.session.user
            });

        });

    });

});


// ====================================
// CURRENT STAFF ACCOUNT
// ====================================

app.get("/api/staff/me", requireStaff, (req, res) => {

    res.json({
        user: req.session.user
    });

});


// ====================================
// STAFF LOGOUT
// ====================================

app.post("/api/staff/logout", requireStaff, (req, res) => {

    req.session.destroy((error) => {

        if (error) {

            return res.status(500).json({
                message: "Logout failed."
            });

        }

        res.clearCookie("gisma_staff_session");

        res.json({
            message: "Logged out successfully."
        });

    });

});


// ====================================
// PROTECT STAFF DASHBOARD
// ====================================

app.get("/staff/dashboard.html", requireStaff, (req, res) => {

    res.sendFile(
        path.join(PROJECT_ROOT, "staff", "dashboard.html")
    );

});


// ====================================
// SERVE FRONTEND FILES
// ====================================

app.use(express.static(PROJECT_ROOT, {
    dotfiles: "deny",
    index: false
}));


// ====================================
// START BACKEND
// ====================================

async function startServer() {

    const passwordHash = await bcrypt.hash(
        process.env.DEMO_STAFF_PASSWORD,
        12
    );

    demoStaff = {

        staffId: process.env.DEMO_STAFF_ID.toUpperCase(),

        name: process.env.DEMO_STAFF_NAME,

        department: process.env.DEMO_STAFF_DEPARTMENT,

        passwordHash

    };

    app.listen(PORT, "127.0.0.1", () => {

        console.log(
            `GISMA backend running at http://127.0.0.1:${PORT}`
        );

    });

}

startServer().catch(console.error);