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
    name: "Lecturer misconduct",
    subject: "Unprofessional lecturer behaviour",
    description: "My lecturer repeatedly humiliates students during lectures and makes inappropriate comments. I would like the university to investigate this behaviour.",
    expectedDepartment: null
},
{
    name: "Student accommodation problem",
    subject: "Unsatisfactory student accommodation",
    description: "The accommodation provided to students has serious maintenance problems. The heating does not work, and several facilities are damaged. I have reported this before but nothing has been done.",
    expectedDepartment: null
},
{
    name: "Timetable conflict",
    subject: "Conflicting lecture schedules",
    description: "Two of my compulsory lectures have been scheduled at the same time. I cannot attend both classes and this is affecting my studies.",
    expectedDepartment: null
},
{
    name: "Library services complaint",
    subject: "Unable to access library resources",
    description: "I cannot access the university's online library resources even though I am an enrolled student. The problem has continued for several days.",
    expectedDepartment: null
},
{
    name: "Discrimination complaint",
    subject: "Discrimination at university",
    description: "I believe I have been treated unfairly by a university staff member because of my background. I would like to report this incident and request an investigation.",
    expectedDepartment: null
},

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

            console.log(
    "FULL AI ANALYSIS:",
    JSON.stringify(result, null, 2)
);
if (complaint.expectedDepartment) {

    assert.equal(
        result.department,
        complaint.expectedDepartment,
        "AI assigned the wrong department."
    );

} else {

    assert.equal(
        result.department,
        null,
        "AI should not force an unsupported department."
    );

    assert.equal(
        result.needsHumanReview,
        true,
        "Unsupported complaints must require human review."
    );

}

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