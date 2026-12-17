"use strict";

require("dotenv").config();

const express = require("express");
const session = require("express-session");
const http = require("http");
const { Server } = require("socket.io");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const path = require("path");
const mongoose = require("mongoose");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

// ====================================
// AI SERVICES
// ====================================

const {
    analyzeComplaint
} = require("./services/ai/complaintAnalyzer");

const {
    analyzeUniversityResponse
} = require("./services/ai/responseAnalyzer");

const app = express();

const server = http.createServer(app);

const io = new Server(server);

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
    "MONGODB_URI", 
    "SMTP_USER",
    "SMTP_PASS",
    "EMAIL_FROM",
    "APP_BASE_URL"
];

for (const name of requiredVariables) {
    if (!process.env[name]) {
        throw new Error(
            `Missing required environment variable: ${name}`
        );
    }
}

// ====================================
// EMAIL CONFIGURATION
// ====================================

const emailTransporter = nodemailer.createTransport({
    service: "gmail",

    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});


emailTransporter.verify((error, success) => {

    if (error) {
        console.error("GMAIL CONNECTION FAILED:", error.message);
    } else {
        console.log("GMAIL SMTP CONNECTION SUCCESSFUL");
    }

});
// ====================================
// MIDDLEWARE
// ====================================

app.use(express.json({ limit: "20kb" }));

const sessionMiddleware = session({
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
});

app.use(sessionMiddleware);


// Share the Express login session with Socket.IO
io.engine.use(sessionMiddleware);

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
        status: "submitted",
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

    isVerified: {
       type: Boolean,
       default: false
},

    emailVerificationTokenHash: {
        type: String,
        default: null
},

    emailVerificationExpires: {
        type: Date,
        default: null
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
// COMPLAINT DATABASE MODEL
// ====================================

const complaintSchema = new mongoose.Schema({
    reference: {
        type: String,
        unique: true,
        required: true
    },

    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        required: true,
        index: true
    },

    studentId: {
        type: String,
        required: true
    },

    subject: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },

    department: {
    type: String,
    default: null
},

needsHumanReview: {
    type: Boolean,
    default: false
},

reviewStatus: {
    type: String,
    enum: ["not_required", "pending", "assigned"],
    default: "not_required"
},

assignedAt: {
    type: Date,
    default: null
},

assignedBy: {
    type: String,
    default: null
},

    category: {
        type: String,
        default: "General Enquiry"
    },

    priority: {
    type: String,
    enum: ["Low", "Medium", "High", "Urgent"],
    default: "Medium"
},

secondaryDepartments: {
    type: [String],
    default: []
},

aiAnalysis: {
    type: mongoose.Schema.Types.Mixed,
    default: null
},

    description: {
        type: String,
        required: true,
        minlength: 20,
        maxlength: 3000
    },

    status: {
        type: String,
        enum: ["submitted", "progress", "action", "resolved"],
        default: "submitted"
    },

    messages: [{
        sender: {
            type: String,
            enum: ["student", "department"],
            required: true
        },

        name: {
            type: String,
            required: true
        },

        message: {
            type: String,
            required: true,
            maxlength: 5000
        },

        createdAt: {
            type: Date,
            default: Date.now
        }
    }]

}, {
    timestamps: true
});

const Complaint = mongoose.model("Complaint", complaintSchema);


// ====================================
// STAFF DATABASE MODEL
// ====================================

const staffSchema = new mongoose.Schema({
    staffId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    department: {
        type: String,
        required: true,
        trim: true
    },

    passwordHash: {
        type: String,
        required: true
    },

    active: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

const Staff = mongoose.model("Staff", staffSchema);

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
// AI ANALYSIS SESSION HELPERS
// ====================================

function createComplaintFingerprint(subject, description) {
    return crypto
        .createHash("sha256")
        .update(
            `${subject.trim()}\n${description.trim()}`
        )
        .digest("hex");
}


// ====================================
// SOCKET.IO REAL-TIME CHAT
// ====================================

io.on("connection", (socket) => {

    const user = socket.request.session?.user;

    // Only authenticated students and staff may connect
    if (!user || !["student", "staff"].includes(user.role)) {
        socket.disconnect(true);
        return;
    }

    let currentRoom = null;

    socket.on("join-complaint", async (reference) => {

        try {

            if (typeof reference !== "string" || !reference.trim()) {
                socket.emit("chat-error", {
                    message: "Invalid complaint reference."
                });
                return;
            }

            const complaint = await Complaint.findOne({
                reference: reference.trim()
            });

            if (!complaint) {
                socket.emit("chat-error", {
                    message: "Complaint not found."
                });
                return;
            }

            // Students can only access their own complaints
            if (
                user.role === "student" &&
                complaint.student.toString() !== user.id
            ) {
                socket.emit("chat-error", {
                    message: "You are not authorised to access this complaint."
                });
                return;
            }

            // Staff can only access their own department's complaints
            if (
                user.role === "staff" &&
                complaint.department !== user.department
            ) {
                socket.emit("chat-error", {
                    message: "You are not authorised to access this complaint."
                });
                return;
            }

            if (currentRoom) {
                socket.leave(currentRoom);
            }

            currentRoom = `complaint:${complaint.reference}`;

            socket.join(currentRoom);

            socket.emit("complaint-joined", {
                reference: complaint.reference
            });

        } catch (error) {

            console.error("Socket room error:", error);

            socket.emit("chat-error", {
                message: "Unable to join this conversation."
            });

        }

    });

});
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

/// ====================================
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

        // GISMA email restriction
        const emailPattern = /^[a-zA-Z0-9._%+-]+@gisma-student\.com$/i;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please use your official GISMA student email address."
            });
        }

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

        // Generate secure verification token
        const verificationToken = crypto.randomBytes(32).toString("hex");

        const tokenHash = crypto
            .createHash("sha256")
            .update(verificationToken)
            .digest("hex");

        const verificationExpires = new Date(
            Date.now() + 60 * 60 * 1000
        );

        const student = await Student.create({

            fullName: fullName.trim(),
            studentId: normalizedStudentId,
            email: normalizedEmail,
            passwordHash,

            isVerified: false,
            emailVerificationTokenHash: tokenHash,
            emailVerificationExpires: verificationExpires

        });

        const verificationLink =
            `${process.env.APP_BASE_URL}/api/student/verify-email?token=${verificationToken}`;

        try {

            await emailTransporter.sendMail({

                from: process.env.EMAIL_FROM,

                to: student.email,

                subject: "Verify Your GISMA Student Support Account",

                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 25px;">

                        <h2 style="color: #176b45;">
                            Welcome to GISMA Student Support
                        </h2>

                        <p>Hello ${student.fullName},</p>

                        <p>
                            Thank you for registering with the GISMA Student Support Portal.
                        </p>

                        <p>
                            Please verify your university email address by clicking the button below.
                        </p>

                        <a href="${verificationLink}"
                           style="display: inline-block; padding: 14px 24px; background: #176b45; color: white; text-decoration: none; border-radius: 6px;">
                            Verify Email Address
                        </a>

                        <p>
                            This verification link expires in one hour.
                        </p>

                        <p>
                            If you did not create this account, you can ignore this email.
                        </p>

                        <p>
                            GISMA Student Support Team
                        </p>

                    </div>
                `

            });

            console.log("VERIFICATION EMAIL SENT SUCCESSFULLY");


        } catch (emailError) {

            console.error("Verification email error:", emailError);

            return res.status(503).json({
                message: "Your account was created, but the verification email could not be sent. Please request another verification email."
            });

        }

        res.status(201).json({

            message: "Registration successful! Please check your GISMA email to verify your account."

        });

    } catch (error) {

        console.error("Student registration error:", error);

        res.status(500).json({
            message: "Unable to complete registration."
        });

    }

});

// ====================================
// VERIFY STUDENT EMAIL
// ====================================

app.get("/api/student/verify-email", async (req, res) => {

    try {

        const { token } = req.query;

        if (typeof token !== "string" || !token) {
            return res.status(400).send("Invalid verification link.");
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const student = await Student.findOne({

            emailVerificationTokenHash: tokenHash,

            emailVerificationExpires: {
                $gt: new Date()
            }

        });

        if (!student) {
            return res.status(400).send(
                "This verification link is invalid or has expired."
            );
        }

        student.isVerified = true;
        student.emailVerificationTokenHash = null;
        student.emailVerificationExpires = null;

        await student.save();

        res.send(`
            <div style="font-family: Arial; text-align: center; padding: 60px 20px;">
                <h1>Email Verified Successfully!</h1>
                <p>Your GISMA Student Support account is now verified.</p>
                <p>You can return to the portal and log in using your Student ID and password.</p>
                <a href="/">Return to GISMA Student Support</a>
            </div>
        `);

    } catch (error) {

        console.error("Email verification error:", error);

        res.status(500).send(
            "Unable to verify your email. Please try again."
        );

    }

});

// ====================================
// STUDENT LOGIN
// ====================================

app.post("/api/student/login", loginLimiter, async (req, res) => {

    try {

        const { studentId, password } = req.body || {};

        if (
            typeof studentId !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Please provide your Student ID and password."
            });
        }

        const student = await Student.findOne({

            studentId: studentId.trim().toUpperCase()

        });

        if (!student) {
            return res.status(401).json({
                message: "Invalid Student ID or password."
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            student.passwordHash
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Invalid Student ID or password."
            });
        }

        if (!student.isVerified) {
            return res.status(403).json({
                message: "Please verify your GISMA email address before logging in."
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
// ANALYSE COMPLAINT BEFORE SUBMISSION
// ====================================

app.post(
    "/api/student/complaints/analyze",
    requireStudent,
    async (req, res) => {

        try {

            const { subject, description } = req.body || {};

            if (
                typeof subject !== "string" ||
                typeof description !== "string" ||
                !subject.trim() ||
                subject.trim().length > 120 ||
                description.trim().length < 20 ||
                description.trim().length > 3000
            ) {
                return res.status(400).json({
                    message: "Please provide a valid subject and description."
                });
            }

            const cleanSubject = subject.trim();
            const cleanDescription = description.trim();

            const analysis = await analyzeComplaint({
                subject: cleanSubject,
                description: cleanDescription
            });

            const fingerprint = createComplaintFingerprint(
                cleanSubject,
                cleanDescription
            );

            // Keep a small number of recent analyses per session.
            const previousAnalyses =
                req.session.complaintAnalyses || {};

            const entries = Object.entries(previousAnalyses)
                .filter(([, item]) =>
                    Date.now() - item.createdAt < 30 * 60 * 1000
                )
                .slice(-4);

            req.session.complaintAnalyses = Object.fromEntries(entries);

            req.session.complaintAnalyses[fingerprint] = {
                analysis,
                createdAt: Date.now()
            };

           req.session.save((err) => {
    if (err) {
        console.error("Failed to save complaint analysis session:", err);

        return res.status(500).json({
            success: false,
            message: "Could not save complaint analysis. Please try again."
        });
    }

    return res.json({
        success: true,
        analysis
    });
});
        } catch (error) {

            console.error("Complaint AI analysis error:", error);

            res.status(503).json({
                message: "Unable to analyse your complaint. Please try again."
            });

        }

    }
);

// ====================================
// GET INDIVIDUAL STUDENT COMPLAINT
// ====================================

app.get(
    "/api/student/complaints/:id",
    requireStudent,
    async (req, res) => {
        try {
            const complaint = await Complaint.findOne({
                reference: req.params.id,
                student: req.session.user.id
            }).lean();

            if (!complaint) {
                return res.status(404).json({
                    message: "Complaint not found."
                });
            }

            res.json({
                complaint: {
                    id: complaint.reference,
                    subject: complaint.subject,
                    description: complaint.description,
                    department: complaint.department,
                    category: complaint.category,
                    priority: complaint.priority,
                    secondaryDepartments: complaint.secondaryDepartments || [],
                    status: complaint.status,
                    aiAnalysis: complaint.aiAnalysis || null,

                    date: complaint.createdAt
                        ? complaint.createdAt.toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                        })
                        : ""
                },

                messages: (complaint.messages || []).map(message => ({
                    sender: message.sender,
                    name: message.name,
                    message: message.message,

                    time: message.createdAt
                        ? message.createdAt.toLocaleString("en-GB")
                        : ""
                }))
            });

        } catch (error) {
            console.error("Get individual complaint error:", error);

            res.status(500).json({
                message: "Unable to retrieve complaint details."
            });
        }
    }
);
// GET ALL COMPLAINTS BELONGING TO THE LOGGED-IN STUDENT

app.get("/api/student/complaints", requireStudent, async (req, res) => {

    try {

        const studentComplaints = await Complaint.find({
            student: req.session.user.id
        }).sort({ createdAt: -1 }).lean();

        res.json({
            complaints: studentComplaints.map(complaint => ({
                id: complaint.reference,
                subject: complaint.subject,
                department: complaint.department,
                category: complaint.category,
                description: complaint.description,
                status: complaint.status,
                date: complaint.createdAt.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                }),
                submittedAt: complaint.createdAt
            }))
        });

    } catch (error) {

        console.error("Get student complaints error:", error);

        res.status(500).json({
            message: "Unable to retrieve your complaints."
        });

    }

});




// ====================================
// SUBMIT A NEW AI-ANALYSED COMPLAINT
// ====================================

app.post("/api/student/complaints", requireStudent, async (req, res) => {

    try {

        const {
            subject,
            description,
            reviewedMessage
        } = req.body || {};

        if (
            typeof subject !== "string" ||
            typeof description !== "string" ||
            typeof reviewedMessage !== "string" ||
            !subject.trim() ||
            subject.trim().length > 120 ||
            description.trim().length < 20 ||
            description.trim().length > 3000 ||
            reviewedMessage.trim().length < 10 ||
            reviewedMessage.trim().length > 5000
        ) {

            return res.status(400).json({
                message: "Please provide a valid subject, description and reviewed message."
            });

        }

        const cleanSubject = subject.trim();
        const cleanDescription = description.trim();

        // Retrieve the analysis previously generated for this exact complaint.
        const fingerprint = createComplaintFingerprint(
            cleanSubject,
            cleanDescription
        );

        const storedAnalysis =
            req.session.complaintAnalyses?.[fingerprint];

        if (
            !storedAnalysis ||
            Date.now() - storedAnalysis.createdAt > 30 * 60 * 1000
        ) {

            return res.status(409).json({
                message: "Your complaint analysis has expired. Please analyse your complaint again."
            });

        }

       const analysis = storedAnalysis.analysis;

const allowedDepartments = [
    "Student Finance",
    "IT Support",
    "Registry",
    "Examinations"
];

if (
    analysis.department !== null &&
    !allowedDepartments.includes(analysis.department)
) {
    return res.status(422).json({
        message: "The AI returned an invalid department."
    });
}

const needsHumanReview =
    analysis.needsHumanReview || !analysis.department;

let reference;
let referenceExists = true;

        while (referenceExists) {

            reference = "GIS-" +
                Math.floor(100000 + Math.random() * 900000);

            referenceExists = await Complaint.exists({ reference });

        }

        const complaint = await Complaint.create({

            reference,

            student: req.session.user.id,

            studentId: req.session.user.studentId,

            subject: cleanSubject,

            description: cleanDescription,

            department: analysis.department,
            needsHumanReview,

reviewStatus: needsHumanReview
    ? "pending"
    : "not_required",

assignedAt: needsHumanReview
    ? null
    : new Date(),

            category: analysis.category,

            priority: analysis.priority,

            secondaryDepartments: analysis.secondaryDepartments,

            aiAnalysis: analysis,

            status: "submitted",

            messages: [{

                sender: "student",

                name: req.session.user.name,

                // Save the message the student reviewed and approved.
                message: reviewedMessage.trim(),

                createdAt: new Date()

            }]

        });

        // Remove the used analysis from the session.
        delete req.session.complaintAnalyses[fingerprint];

        res.status(201).json({

            message: "Complaint submitted successfully.",

            complaint: {
                id: complaint.reference,
                subject: complaint.subject,
                department: complaint.department,
                category: complaint.category,
                priority: complaint.priority,
                secondaryDepartments: complaint.secondaryDepartments,
                description: complaint.description,
                status: complaint.status,
                aiAnalysis: complaint.aiAnalysis,
                date: complaint.createdAt.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                }),
                submittedAt: complaint.createdAt
            }

        });

    } catch (error) {

        console.error("Submit complaint error:", error);

        res.status(500).json({
            message: "Unable to submit your complaint. Please try again."
        });

    }

});

// ====================================
// ANALYSE UNIVERSITY RESPONSE
// ====================================

app.get(
    "/api/student/complaints/:id/response-analysis",
    requireStudent,
    async (req, res) => {

        try {

            const complaint = await Complaint.findOne({

                reference: req.params.id,

                student: req.session.user.id

            }).lean();

            if (!complaint) {

                return res.status(404).json({
                    message: "Complaint not found."
                });

            }

            // Find the latest response from the department.

            const universityResponses = complaint.messages.filter(
                message => message.sender === "department"
            );

            if (universityResponses.length === 0) {

                return res.status(404).json({
                    message: "The department has not responded to this complaint yet."
                });

            }

            const latestResponse =
                universityResponses[universityResponses.length - 1];

            const analysis = await analyzeUniversityResponse({

                complaintSubject: complaint.subject,

                originalComplaint: complaint.description,

                universityResponse: latestResponse.message

            });

            res.json({
                message: "University response analysed successfully.",
                analysis
            });

        } catch (error) {

            console.error("University response analysis error:", error);

            res.status(503).json({
                message: "Unable to analyse the university response. Please try again."
            });

        }

    }
);

// ====================================
// SEND A STUDENT MESSAGE
// ====================================

app.post("/api/student/complaints/:id/messages", requireStudent, async (req, res) => {

    try {

        const { message } = req.body || {};

        if (
            typeof message !== "string" ||
            !message.trim() ||
            message.trim().length > 5000
        ) {
            return res.status(400).json({
                message: "Please enter a valid message."
            });
        }

        const complaint = await Complaint.findOne({
            reference: req.params.id,
            student: req.session.user.id
        });

        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found."
            });
        }

        if (complaint.status === "resolved") {
            return res.status(400).json({
                message: "This complaint has been resolved."
            });
        }

        const savedMessage = {
            sender: "student",
            name: req.session.user.name,
            message: message.trim(),
            createdAt: new Date()
        };

        complaint.messages.push(savedMessage);

        await complaint.save();

        const messageData = {
            sender: savedMessage.sender,
            name: savedMessage.name,
            message: savedMessage.message,
            time: savedMessage.createdAt.toLocaleString("en-GB")
        };

        // Deliver the saved message to everyone in this complaint room
        io.to(`complaint:${complaint.reference}`).emit(
            "new-message",
            messageData
        );

        res.status(201).json({
            message: "Message sent successfully.",
            savedMessage: messageData
        });

    } catch (error) {

        console.error("Send student message error:", error);

        res.status(500).json({
            message: "Unable to send your message."
        });

    }

});

// ====================================
// STAFF LOGIN
// ====================================

app.post("/api/staff/login", loginLimiter, async (req, res) => {

    try {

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

        const staff = await Staff.findOne({
            staffId: staffId.trim().toUpperCase()
        });

        if (!staff || !staff.active) {
            return res.status(401).json({
                message: "Invalid Staff ID, password or department."
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            staff.passwordHash
        );

        if (!validPassword || department !== staff.department) {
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

    } catch (error) {

        console.error("Staff login error:", error);

        res.status(500).json({
            message: "Unable to process staff login."
        });

    }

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
// GET STAFF DEPARTMENT COMPLAINTS
// ====================================

app.get(
    "/api/staff/complaints",
    requireStaff,
    async (req, res) => {

        try {

            const departmentComplaints = await Complaint.find({
                department: req.session.user.department
            })
                .sort({ createdAt: -1 })
                .lean();

            res.json({

                complaints: departmentComplaints.map(complaint => ({

                    id: complaint.reference,
                    subject: complaint.subject,
                    department: complaint.department,
                    status: complaint.status,

                    date: complaint.createdAt.toLocaleDateString(
                        "en-GB",
                        {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                        }
                    ),

                    studentId: complaint.studentId,
                    description: complaint.description,

                    category: complaint.category,
                    priority: complaint.priority,

                    secondaryDepartments:
                        complaint.secondaryDepartments || [],

                    aiAnalysis: complaint.aiAnalysis || null

                }))

            });

        } catch (error) {

            console.error("Get staff complaints error:", error);

            res.status(500).json({
                message: "Unable to retrieve department complaints."
            });

        }

    }
);



// ====================================
// GET DEPARTMENT COMPLAINTS
// ====================================

app.get(
    "/api/staff/complaints",
    requireStaff,
    async (req, res) => {
        try {
            const departmentComplaints = await Complaint.find({
                department: req.session.user.department
            })
                .sort({ createdAt: -1 })
                .lean();

            res.json({
                complaints: departmentComplaints.map(complaint => ({
                    id: complaint.reference,
                    subject: complaint.subject,
                    department: complaint.department,
                    status: complaint.status,

                    date: complaint.createdAt.toLocaleDateString(
                        "en-GB",
                        {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                        }
                    ),

                    studentId: complaint.studentId,
                    description: complaint.description,

                    // AI fields
                    category: complaint.category,
                    priority: complaint.priority,
                    secondaryDepartments:
                        complaint.secondaryDepartments || [],
                    aiAnalysis: complaint.aiAnalysis || null
                }))
            });

        } catch (error) {
            console.error("Get staff complaints error:", error);

            res.status(500).json({
                message: "Unable to retrieve department complaints."
            });
        }
    }
);


// ====================================
// UPDATE COMPLAINT STATUS
// ====================================

app.patch("/api/staff/complaints/:id/status", requireStaff, async (req, res) => {

    try {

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

        const complaint = await Complaint.findOne({
            reference: req.params.id,
            department: req.session.user.department
        });

        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found."
            });
        }

        complaint.status = status;

        await complaint.save();

      res.json({

    message: "Complaint status updated.",

    complaint: {

        id: complaint.reference,
        subject: complaint.subject,
        department: complaint.department,
        status: complaint.status,

        date: complaint.createdAt.toLocaleDateString(
            "en-GB",
            {
                day: "numeric",
                month: "short",
                year: "numeric"
            }
        ),

        studentId: complaint.studentId,
        description: complaint.description,

        category: complaint.category,
        priority: complaint.priority,

        secondaryDepartments:
            complaint.secondaryDepartments || [],

        aiAnalysis: complaint.aiAnalysis || null

    }

});

    } catch (error) {

        console.error("Update complaint status error:", error);

        res.status(500).json({
            message: "Unable to update complaint status."
        });

    }

});


// ====================================
// SEND STAFF REPLY
// ====================================

app.post("/api/staff/complaints/:id/messages", requireStaff, async (req, res) => {
    try {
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

        const complaint = await Complaint.findOne({
            reference: req.params.id,
            department: req.session.user.department
        });

        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found."
            });
        }

        if (complaint.status === "resolved") {
            return res.status(400).json({
                message: "This complaint has been resolved."
            });
        }

        const savedMessage = {
            sender: "department",
            name: req.session.user.name,
            message: message.trim(),
            createdAt: new Date()
        };

        complaint.messages.push(savedMessage);
        await complaint.save();

        const messageData = {
            sender: savedMessage.sender,
            name: savedMessage.name,
            message: savedMessage.message,
            time: savedMessage.createdAt.toLocaleString("en-GB")
        };

        io.to(`complaint:${complaint.reference}`).emit(
            "new-message",
            messageData
        );

        res.status(201).json({
            message: "Reply sent successfully.",
            newMessage: messageData
        });

    } catch (error) {
        console.error("Send staff reply error:", error);

        res.status(500).json({
            message: "Unable to send reply."
        });
    }
});




// ====================================
// GET COMPLAINT CONVERSATION
// ====================================

app.get("/api/staff/complaints/:id/messages", requireStaff, async (req, res) => {

    try {

        const complaint = await Complaint.findOne({
            reference: req.params.id,
            department: req.session.user.department
        }).lean();

        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found."
            });
        }

        res.json({
            messages: complaint.messages.map(message => ({
                sender: message.sender,
                name: message.name,
                message: message.message,
                time: message.createdAt.toLocaleString("en-GB")
            }))
        });

    } catch (error) {

        console.error("Get staff conversation error:", error);

        res.status(500).json({
            message: "Unable to retrieve conversation."
        });

    }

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

app.get("/api/admin/staff", requireAdmin, async (req, res) => {

    try {

        const staff = await Staff.find()
            .select("-passwordHash")
            .sort({ createdAt: -1 })
            .lean();

        res.json({ staff });

    } catch (error) {

        console.error("Get admin staff error:", error);

        res.status(500).json({
            message: "Unable to retrieve staff accounts."
        });

    }

});


// ====================================
// CREATE STAFF ACCOUNT (ADMIN)
// ====================================

app.post("/api/admin/staff", requireAdmin, async (req, res) => {

    try {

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
                message: "Provide a valid Staff ID, name, password and department."
            });
        }

        const normalizedId = staffId.trim().toUpperCase();

        const existingStaff = await Staff.findOne({
            staffId: normalizedId
        });

        if (existingStaff) {
            return res.status(409).json({
                message: "A staff account with this ID already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const newStaff = await Staff.create({
            staffId: normalizedId,
            name: name.trim(),
            department,
            passwordHash,
            active: true
        });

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

        console.error("Staff account creation error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "This Staff ID already exists."
            });
        }

        res.status(500).json({
            message: "Unable to create staff account."
        });

    }

});

// ====================================
// DELETE STAFF ACCOUNT (ADMIN)
// ====================================

app.delete("/api/admin/staff/:staffId", requireAdmin, async (req, res) => {

    try {

        const staffId = req.params.staffId.trim().toUpperCase();

        const deletedStaff = await Staff.findOneAndDelete({
            staffId: staffId
        });

        if (!deletedStaff) {
            return res.status(404).json({
                message: "Staff account not found."
            });
        }

        res.json({
            message: "Staff account deleted successfully."
        });

    } catch (error) {

        console.error("Delete staff account error:", error);

        res.status(500).json({
            message: "Unable to delete staff account."
        });

    }

});

// ====================================
// GET ALL REAL COMPLAINTS (ADMIN)
// ====================================

app.get("/api/admin/complaints", requireAdmin, async (req, res) => {

    try {

        const adminComplaints = await Complaint.find()
            .sort({ createdAt: -1 })
            .lean();

        res.json({
            complaints: adminComplaints
        });

    } catch (error) {

        console.error("Admin complaints error:", error);

        res.status(500).json({
            message: "Unable to retrieve complaints."
        });

    }

});

// ====================================
// ADMIN DASHBOARD STATISTICS
// ====================================

app.get("/api/admin/statistics", requireAdmin, async (req, res) => {

    try {

        const [
            totalComplaints,
            totalStaff,
            pendingActions,
            resolvedComplaints,
            activeStaff
        ] = await Promise.all([

            Complaint.countDocuments(),

            Staff.countDocuments(),

            Complaint.countDocuments({
                status: { $in: ["submitted", "progress", "action"] }
            }),

            Complaint.countDocuments({
                status: "resolved"
            }),

            Staff.countDocuments({
                active: true
            })

        ]);

        res.json({
            totalComplaints,
            totalStaff,
            activeStaff,
            pendingActions,
            resolvedComplaints,
            totalDepartments: 6
        });

    } catch (error) {

        console.error("Admin statistics error:", error);

        res.status(500).json({
            message: "Unable to retrieve dashboard statistics."
        });

    }

});

// ====================================
// GET COMPLAINTS AWAITING HUMAN REVIEW
// ====================================

app.get(
    "/api/admin/complaints/review",
    requireAdmin,
    async (req, res) => {

        try {

            const complaintsForReview = await Complaint.find({
                needsHumanReview: true,
                reviewStatus: "pending"
            })
                .sort({ createdAt: -1 })
                .lean();

            res.json({
                complaints: complaintsForReview
            });

        } catch (error) {

            console.error("Human review queue error:", error);

            res.status(500).json({
                message: "Unable to retrieve complaints awaiting review."
            });

        }

    }
);


// ====================================
// ADMIN ASSIGNS A COMPLAINT
// ====================================

app.patch(
    "/api/admin/complaints/:id/assign",
    requireAdmin,
    async (req, res) => {

        try {

            const { department } = req.body || {};

            const allowedDepartments = [
                "Student Finance",
                "IT Support",
                "Registry",
                "Examinations",
                "Student Services",
                "General Support"
            ];

            if (!allowedDepartments.includes(department)) {

                return res.status(400).json({
                    message: "Please select a valid department."
                });

            }

            const complaint = await Complaint.findOne({
                reference: req.params.id,
                needsHumanReview: true,
                reviewStatus: "pending"
            });

            if (!complaint) {

                return res.status(404).json({
                    message: "Complaint not found or already assigned."
                });

            }

            complaint.department = department;
            complaint.reviewStatus = "assigned";
            complaint.assignedAt = new Date();
            complaint.assignedBy = req.session.user.name;
            complaint.needsHumanReview = false;
            complaint.status = "submitted";

            await complaint.save();

            res.json({
                message: "Complaint assigned successfully.",
                complaint
            });

        } catch (error) {

            console.error("Complaint assignment error:", error);

            res.status(500).json({
                message: "Unable to assign complaint."
            });

        }

    }
);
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

    // ====================================
// INITIAL STAFF ACCOUNT
// ====================================

const existingDemoStaff = await Staff.findOne({
    staffId: process.env.DEMO_STAFF_ID.trim().toUpperCase()
});

if (!existingDemoStaff) {

    const staffPasswordHash = await bcrypt.hash(
        process.env.DEMO_STAFF_PASSWORD,
        12
    );

    await Staff.create({
        staffId: process.env.DEMO_STAFF_ID.trim().toUpperCase(),
        name: process.env.DEMO_STAFF_NAME,
        department: process.env.DEMO_STAFF_DEPARTMENT,
        passwordHash: staffPasswordHash,
        active: true
    });

    console.log("Initial staff account created.");

}

    const adminPasswordHash = await bcrypt.hash(
        process.env.DEMO_ADMIN_PASSWORD,
        12
    );

    demoAdmin = {
        adminId: process.env.DEMO_ADMIN_ID.toUpperCase(),
        name: process.env.DEMO_ADMIN_NAME,
        passwordHash: adminPasswordHash
    };

    server.listen(PORT, "127.0.0.1", () => {

    console.log(
        `GISMA backend running at http://127.0.0.1:${PORT}`
    );

});

   

}

startServer().catch(error => {
    console.error("Backend startup failed:", error);
    process.exit(1);
});