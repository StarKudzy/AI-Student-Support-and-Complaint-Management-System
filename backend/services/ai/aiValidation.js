"use strict";

const ALLOWED_DEPARTMENTS = [
    "Student Finance",
    "IT Support",
    "Registry",
    "Examinations"
];

function validateComplaintAnalysis(result) {

    if (!result || typeof result !== "object") {
        throw new Error("Invalid AI response.");
    }

    const {
        department,
        recommendedMessage,
        confidence,
        needsHumanReview,
        reason
    } = result;

    if (typeof needsHumanReview !== "boolean") {
        throw new Error("Invalid human review indicator.");
    }

    // An ambiguous complaint may have no assigned department.
    if (
        department !== null &&
        !ALLOWED_DEPARTMENTS.includes(department)
    ) {
        throw new Error("AI returned an unsupported department.");
    }

    // A department is mandatory unless human review is required.
    if (!department && !needsHumanReview) {
        throw new Error("AI did not identify a valid department.");
    }

    if (
        typeof recommendedMessage !== "string" ||
        recommendedMessage.trim().length < 10
    ) {
        throw new Error("AI returned an invalid recommended message.");
    }

    if (
        typeof confidence !== "number" ||
        confidence < 0 ||
        confidence > 1
    ) {
        throw new Error("AI returned an invalid confidence score.");
    }

    if (typeof reason !== "string" || !reason.trim()) {
        throw new Error("AI did not provide a classification reason.");
    }

    return {
        department,
        recommendedMessage: recommendedMessage.trim(),
        confidence,
        needsHumanReview,
        reason: reason.trim()
    };
}

module.exports = {
    ALLOWED_DEPARTMENTS,
    validateComplaintAnalysis
};