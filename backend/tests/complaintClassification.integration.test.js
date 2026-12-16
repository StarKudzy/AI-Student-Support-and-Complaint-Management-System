"use strict";

const test = require("node:test");
const assert = require("node:assert");

require("dotenv").config();

const {
    analyzeComplaint
} = require("../services/ai/complaintAnalyzer");

const integrationEnabled =
    process.env.RUN_AI_INTEGRATION === "true" &&
    process.env.AI_MOCK_MODE !== "true";


const complaints = [

    {
        name: "Tuition payment not reflected",

        subject: "Tuition payment missing",

        description:
            "I paid my tuition fees last week, but my student " +
            "account still shows an outstanding balance. I have " +
            "already sent proof of payment to the university. " +
            "I would like the payment to be verified and my " +
            "account updated.",

        expectedDepartment: "Student Finance"
    },

    {
        name: "Student portal login failure",

        subject: "Unable to access student portal",

        description:
            "I cannot log into my student portal. Every time " +
            "I enter my correct username and password, the " +
            "system displays an error message. I have tried " +
            "resetting my password but the problem continues.",

        expectedDepartment: "IT Support"
    },

    {
        name: "Incorrect student personal information",

        subject: "Incorrect personal details",

        description:
            "My surname is incorrectly displayed in my student " +
            "records. I have checked my registration documents " +
            "and the information I originally submitted was " +
            "correct. I need my official student records corrected.",

        expectedDepartment: "Registry"
    },

    {
        name: "Missing examination results",

        subject: "Examination results missing",

        description:
            "My examination results have not appeared on my " +
            "student account even though other students in my " +
            "class have received theirs. I would like the " +
            "Examinations Department to investigate.",

        expectedDepartment: "Examinations"
    }

];


test(
    "AI correctly classifies student complaints",
    {
        skip: !integrationEnabled
            ? "Enable RUN_AI_INTEGRATION=true and configure a live AI provider."
            : false
    },
    async () => {

        for (const complaint of complaints) {

            console.log(
                `\nTesting: ${complaint.name}`
            );

            const result = await analyzeComplaint({
                subject: complaint.subject,
                description: complaint.description
            });

            assert.ok(
                result.department,
                "AI must assign a department."
            );

            assert.equal(
                result.department,
                complaint.expectedDepartment,
                `Incorrect department for: ${complaint.name}`
            );

            assert.ok(
                result.confidence >= 0.5,
                "Classification confidence is unexpectedly low."
            );

            assert.ok(
                result.category.length > 0,
                "AI must provide a complaint category."
            );

            console.log(
                `Expected: ${complaint.expectedDepartment}`
            );

            console.log(
                `Received: ${result.department}`
            );

            console.log(
                `Confidence: ${result.confidence}`
            );

        }

    }
);