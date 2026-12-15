"use strict";

const test = require("node:test");
const assert = require("node:assert");

const {
    validateComplaintAnalysis
} = require("../services/ai/aiValidation");


const validAnalysis = {

    department: "Student Finance",

    secondaryDepartments: ["Registry"],

    category: "Tuition payment issue",

    priority: "High",

    confidence: 0.95,

    needsHumanReview: false,

    reason: "The complaint concerns an unrecognised tuition payment.",

    complaintSummary: "The student paid tuition but the payment is not reflected.",

    keyFacts: [
        "Student made a tuition payment.",
        "Payment is not reflected in the student account."
    ],

    studentConcern: "The student is concerned about their outstanding balance.",

    missingInformation: [
        "Payment confirmation reference."
    ],

    recommendedActions: [
        "Verify the payment.",
        "Update the student's financial account."
    ],

    recommendedMessage:
        "Dear Student Finance Team, I would appreciate assistance with my tuition payment."
};


// ======================================
// VALIDATION TESTS
// ======================================

test("Accepts a valid complaint analysis", () => {

    const result = validateComplaintAnalysis(validAnalysis);

    assert.equal(result.department, "Student Finance");
    assert.equal(result.priority, "High");
    assert.equal(result.confidence, 0.95);

});


test("Rejects unsupported departments", () => {

    const invalid = {
        ...validAnalysis,
        department: "Admissions"
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /unsupported department/
    );

});


test("Rejects invalid priorities", () => {

    const invalid = {
        ...validAnalysis,
        priority: "Critical"
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /invalid priority/
    );

});


test("Rejects confidence below zero", () => {

    const invalid = {
        ...validAnalysis,
        confidence: -0.5
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /confidence score/
    );

});


test("Rejects confidence above one", () => {

    const invalid = {
        ...validAnalysis,
        confidence: 1.5
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /confidence score/
    );

});


test("Rejects invalid secondary departments", () => {

    const invalid = {
        ...validAnalysis,
        secondaryDepartments: ["Human Resources"]
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /secondary departments/
    );

});


test("Rejects primary department appearing as secondary", () => {

    const invalid = {
        ...validAnalysis,
        secondaryDepartments: ["Student Finance"]
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /cannot also be secondary/
    );

});


test("Requires human review when department is unassigned", () => {

    const invalid = {
        ...validAnalysis,
        department: null,
        needsHumanReview: false
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /require human review/
    );

});


test("Accepts unassigned complaints requiring human review", () => {

    const valid = {
        ...validAnalysis,
        department: null,
        secondaryDepartments: [],
        needsHumanReview: true
    };

    const result = validateComplaintAnalysis(valid);

    assert.equal(result.department, null);
    assert.equal(result.needsHumanReview, true);

});


test("Rejects invalid key facts", () => {

    const invalid = {
        ...validAnalysis,
        keyFacts: "Payment was made"
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /invalid key facts/
    );

});


test("Rejects missing complaint summaries", () => {

    const invalid = {
        ...validAnalysis,
        complaintSummary: ""
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /complaint summary/
    );

});


test("Rejects non-boolean human review indicators", () => {

    const invalid = {
        ...validAnalysis,
        needsHumanReview: "false"
    };

    assert.throws(
        () => validateComplaintAnalysis(invalid),
        /human review indicator/
    );

});