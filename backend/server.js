"use strict";

require("dotenv").config();

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const path = require("path");
const mongoose = require("mongoose");

const app = express();

const PORT = process.env.PORT || 3000;
const PROJECT_ROOT = path.join(__dirname, "..");
const FRONTEND_ROOT = path.join(PROJECT_ROOT, "frontend");

// ====================================
// CONFIGURATION
// ====================================

const requiredVariables = [
    "SESSION_SECRET",
    "DEMO_STAFF_ID",
    "DEMO_STAFF_PASSWORD",
    "DEMO_STAFF_NAME",
    "DEMO_STAFF_DEPARTMENT",
    "DEMO_ADMIN_ID",
    "DEMO_ADMIN_PASSWORD",
    "DEMO_ADMIN_NAME",
    "MONGODB_URI"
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
// DEMONSTRATION ACCOUNTS
// ====================================

let staffAccounts = [];
let demoAdmin;

// ====================================
// DEMONSTRATION COMPLAINT DATA
// ====================================

let complaints = [
    {
        id: "GIS-1045",
        subject: "Tuition Payment Issue",
        department: "Student Finance",
        status: "action",
        date: "24 Nov 2026",
        description: "My tuition payment is still showing as unpaid. Could you please check?"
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

let complaintMessages = {
    "GIS-1045": [
        {
            sender: "student",
            message: "My tuition payment is still showing as unpaid. Could you please check?",
            time: "20 Nov 2026, 14:12"
        },
        {
            sender: "department",
            message: "Please upload your bank confirmation so we can verify your payment.",
            time: "24 Nov 2026, 09:40"
        }
    ]
};

// ====================================
// STUDENT DATABASE MODEL
// ====================================

const studentSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true,
        trim: true
    },

    studentId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },

    passwordHash: {
        type: String,
        required: true
    },

    role: {
        type: String,
        default: "student"
    }
}, {
    timestamps: true
});

const Student = mongoose.model("Student", studentSchema);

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

function requireAdmin(req, res, next) {

    if (
        !req.session.user ||
        req.session.user.role !== "admin"
    ) {
        if (req.path.endsWith(".html")) {
            return res.redirect("/admin/login.html");
        }

        return res.status(401).json({
            message: "Administrator authentication required."
        });
    }

    next();
}

function requireStudent(req, res, next) {

    if (
        !req.session.user ||
        req.session.user.role !== "student"
    ) {
        if (req.path.endsWith(".html")) {
            return res.redirect("/");
        }

        return res.status(401).json({
            message: "Student authentication required."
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
// STUDENT REGISTRATION
// ====================================

app.post("/api/student/register", loginLimiter, async (req, res) => {

    try {
        const {
            fullName,
            studentId,
            email,
            password
        } = req.body || {};

        if (
            typeof fullName !== "string" ||
            typeof studentId !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !fullName.trim() ||
            !studentId.trim() ||
            !email.trim() ||
            password.length < 8
        ) {
            return res.status(400).json({
                message: "Please provide all required details. Password must contain at least 8 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedStudentId = studentId.trim().toUpperCase();

        const existingStudent = await Student.findOne({
            $or: [
                { email: normalizedEmail },
                { studentId: normalizedStudentId }
            ]
        });

        if (existingStudent) {
            return res.status(409).json({
                message: "An account with this email or student ID already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await Student.create({
            fullName: fullName.trim(),
            studentId: normalizedStudentId,
            email: normalizedEmail,
            passwordHash
        });

        res.status(201).json({
            message: "Registration successful! You can now log in."
        });

    } catch (error) {
        console.error("Student registration error:", error);

        res.status(500).json({
            message: "Unable to complete registration."
        });
    }

});

// ====================================
// STUDENT LOGIN
// ====================================

app.post("/api/student/login", loginLimiter, async (req, res) => {

    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Please provide your email and password."
            });
        }

        const student = await Student.findOne({
            email: email.trim().toLowerCase()
        });

        if (!student) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            student.passwordHash
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        req.session.regenerate(error => {

            if (error) {
                return res.status(500).json({
                    message: "Unable to start login session."
                });
            }

            req.session.user = {
                id: student._id.toString(),
                studentId: student.studentId,
                name: student.fullName,
                email: student.email,
                role: "student"
            };

            req.session.save(saveError => {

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

    } catch (error) {
        console.error("Student login error:", error);

        res.status(500).json({
            message: "Unable to log in."
        });
    }

});

// ====================================
// CURRENT STUDENT
// ====================================

app.get("/api/student/me", requireStudent, (req, res) => {

    res.json({
        user: req.session.user
    });

});

// ====================================
// STUDENT LOGOUT
// ====================================

app.post("/api/student/logout", requireStudent, (req, res) => {

    req.session.destroy(error => {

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
// PROTECT STUDENT DASHBOARD
// ====================================

app.get("/dashboard.html", requireStudent, (req, res) => {

    res.sendFile(
        path.join(FRONTEND_ROOT, "dashboard.html")
    );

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

    const staff = staffAccounts.find(
        account =>
            account.staffId === staffId.trim().toUpperCase()
    );

    if (!staff || !staff.active) {
        return res.status(401).json({
            message: "Invalid Staff ID, password or department."
        });
    }

    const validPassword = await bcrypt.compare(
        password,
        staff.passwordHash
    );

    const validDepartment = department === staff.department;

    if (!validPassword || !validDepartment) {
        return res.status(401).json({
            message: "Invalid Staff ID, password or department."
        });
    }

    req.session.regenerate(error => {

        if (error) {
            return res.status(500).json({
                message: "Unable to start login session."
            });
        }

        req.session.user = {
            staffId: staff.staffId,
            name: staff.name,
            department: staff.department,
            role: "staff"
        };

        req.session.save(saveError => {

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
// GET DEPARTMENT COMPLAINTS
// ====================================

app.get("/api/staff/complaints", requireStaff, (req, res) => {

    const departmentComplaints = complaints.filter(
        complaint =>
            complaint.department === req.session.user.department
    );

    res.json({
        complaints: departmentComplaints
    });

});

// ====================================
// UPDATE COMPLAINT STATUS
// ====================================

app.patch("/api/staff/complaints/:id/status", requireStaff, (req, res) => {

    const { status } = req.body || {};

    const allowedStatuses = [
        "submitted",
        "progress",
        "action",
        "resolved"
    ];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: "Invalid complaint status."
        });
    }

    const complaint = complaints.find(
        item => item.id === req.params.id
    );

    if (
        !complaint ||
        complaint.department !== req.session.user.department
    ) {
        return res.status(404).json({
            message: "Complaint not found."
        });
    }

    complaint.status = status;

    res.json({
        message: "Complaint status updated.",
        complaint
    });

});

// ====================================
// SEND STAFF REPLY
// ====================================

app.post("/api/staff/complaints/:id/messages", requireStaff, (req, res) => {

    const { message } = req.body || {};

    if (
        typeof message !== "string" ||
        message.trim().length < 2 ||
        message.trim().length > 5000
    ) {
        return res.status(400).json({
            message: "Please enter a message between 2 and 5000 characters."
        });
    }

    const complaint = complaints.find(
        item => item.id === req.params.id
    );

    if (
        !complaint ||
        complaint.department !== req.session.user.department
    ) {
        return res.status(404).json({
            message: "Complaint not found."
        });
    }

    complaintMessages[complaint.id] ??= [];

    const newMessage = {
        sender: "department",
        name: req.session.user.name,
        message: message.trim(),
        time: new Date().toLocaleString("en-GB")
    };

    complaintMessages[complaint.id].push(newMessage);

    res.status(201).json({
        message: "Reply sent successfully.",
        newMessage
    });

});

// ====================================
// GET COMPLAINT CONVERSATION
// ====================================

app.get("/api/staff/complaints/:id/messages", requireStaff, (req, res) => {

    const complaint = complaints.find(
        item => item.id === req.params.id
    );

    if (
        !complaint ||
        complaint.department !== req.session.user.department
    ) {
        return res.status(404).json({
            message: "Complaint not found."
        });
    }

    res.json({
        messages: complaintMessages[complaint.id] || []
    });

});

// ====================================
// STAFF LOGOUT
// ====================================

app.post("/api/staff/logout", requireStaff, (req, res) => {

    req.session.destroy(error => {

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
        path.join(FRONTEND_ROOT, "staff", "dashboard.html")
    );

});

// ====================================
// ADMINISTRATOR LOGIN
// ====================================

app.post("/api/admin/login", loginLimiter, async (req, res) => {

    const { adminId, password } = req.body || {};

    if (
        typeof adminId !== "string" ||
        typeof password !== "string"
    ) {
        return res.status(400).json({
            message: "Please provide valid login information."
        });
    }

    const validId =
        adminId.trim().toUpperCase() === demoAdmin.adminId;

    const validPassword = await bcrypt.compare(
        password,
        demoAdmin.passwordHash
    );

    if (!validId || !validPassword) {
        return res.status(401).json({
            message: "Invalid administrator ID or password."
        });
    }

    req.session.regenerate(error => {

        if (error) {
            return res.status(500).json({
                message: "Unable to start login session."
            });
        }

        req.session.user = {
            adminId: demoAdmin.adminId,
            name: demoAdmin.name,
            role: "admin"
        };

        req.session.save(saveError => {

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
// CURRENT ADMINISTRATOR
// ====================================

app.get("/api/admin/me", requireAdmin, (req, res) => {

    res.json({
        user: req.session.user
    });

});

// ====================================
// GET ALL STAFF ACCOUNTS (ADMIN)
// ====================================

app.get("/api/admin/staff", requireAdmin, (req, res) => {

    const staff = staffAccounts.map(account => ({
        staffId: account.staffId,
        name: account.name,
        department: account.department,
        active: account.active
    }));

    res.json({ staff });

});

// ====================================
// CREATE STAFF ACCOUNT (ADMIN)
// ====================================

app.post("/api/admin/staff", requireAdmin, async (req, res) => {

    const {
        staffId,
        name,
        password,
        department
    } = req.body || {};

    const allowedDepartments = [
        "Student Finance",
        "IT Support",
        "Registry",
        "Examinations",
        "Student Services",
        "General Support"
    ];

    if (
        typeof staffId !== "string" ||
        typeof name !== "string" ||
        typeof password !== "string" ||
        typeof department !== "string" ||
        !staffId.trim() ||
        !name.trim() ||
        password.length < 8 ||
        !allowedDepartments.includes(department)
    ) {
        return res.status(400).json({
            message: "Provide a valid Staff ID, name, password of at least 8 characters and department."
        });
    }

    const normalizedId = staffId.trim().toUpperCase();

    const existingStaff = staffAccounts.some(
        account => account.staffId === normalizedId
    );

    if (existingStaff) {
        return res.status(409).json({
            message: "A staff account with this ID already exists."
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 12);

        const newStaff = {
            staffId: normalizedId,
            name: name.trim(),
            department,
            passwordHash,
            active: true
        };

        staffAccounts.push(newStaff);

        res.status(201).json({
            message: "Staff account created successfully.",

            staff: {
                staffId: newStaff.staffId,
                name: newStaff.name,
                department: newStaff.department,
                active: newStaff.active
            }
        });

    } catch (error) {
        console.error("Staff account creation failed:", error);

        res.status(500).json({
            message: "Unable to create staff account."
        });
    }

});

// ====================================
// GET ALL COMPLAINTS (ADMIN)
// ====================================

app.get("/api/admin/complaints", requireAdmin, (req, res) => {

    res.json({
        complaints
    });

});

// ====================================
// ADMINISTRATOR LOGOUT
// ====================================

app.post("/api/admin/logout", requireAdmin, (req, res) => {

    req.session.destroy(error => {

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
// PROTECT ADMIN DASHBOARD
// ====================================

app.get("/admin/dashboard.html", requireAdmin, (req, res) => {

    res.sendFile(
        path.join(FRONTEND_ROOT, "admin", "dashboard.html")
    );

});

// ====================================
// SERVE LANDING PAGE
// ====================================

app.get("/", (req, res) => {

    res.sendFile(
        path.join(FRONTEND_ROOT, "index.html")
    );

});

// ====================================
// SERVE FRONTEND FILES
// ====================================

app.use(express.static(FRONTEND_ROOT, {
    dotfiles: "deny",
    index: false
}));

// ====================================
// START BACKEND
// ====================================

async function startServer() {

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully.");

    const staffPasswordHash = await bcrypt.hash(
        process.env.DEMO_STAFF_PASSWORD,
        12
    );

    staffAccounts = [
        {
            staffId: process.env.DEMO_STAFF_ID.trim().toUpperCase(),
            name: process.env.DEMO_STAFF_NAME,
            department: process.env.DEMO_STAFF_DEPARTMENT,
            passwordHash: staffPasswordHash,
            active: true
        }
    ];

    const adminPasswordHash = await bcrypt.hash(
        process.env.DEMO_ADMIN_PASSWORD,
        12
    );

    demoAdmin = {
        adminId: process.env.DEMO_ADMIN_ID.toUpperCase(),
        name: process.env.DEMO_ADMIN_NAME,
        passwordHash: adminPasswordHash
    };

    app.listen(PORT, "127.0.0.1", () => {

        console.log(
            `GISMA backend running at http://127.0.0.1:${PORT}`
        );

    });

}

startServer().catch(error => {
    console.error("Backend startup failed:", error);
    process.exit(1);
});