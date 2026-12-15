"use strict";

const ALLOWED_DEPARTMENTS = [
    "Student Finance",
    "IT Support",
    "Registry",
    "Examinations"
];

const ALLOWED_PRIORITIES = [
    "Low",
    "Medium",
    "High",
    "Urgent"
];

function validateString(value, field, minimumLength = 1) {
    if (
        typeof value !== "string" ||
        value.trim().length < minimumLength
    ) {
        throw new Error(`AI returned an invalid ${field}.`);
    }

    return value.trim();
}

function validateStringArray(value, field) {
    if (!Array.isArray(value)) {
        throw new Error(`AI returned an invalid ${field}.`);
    }

    return value.map((item, index) =>
        validateString(item, `${field}[${index}]`)
    );
}

function validateComplaintAnalysis(result) {
    if (!result || typeof result !== "object" || Array.isArray(result)) {
        throw new Error("Invalid AI complaint analysis.");
    }

    const {
        department,
        secondaryDepartments,
        category,
        priority,
        confidence,
        needsHumanReview,
        reason,
        complaintSummary,
        keyFacts,
        studentConcern,
        missingInformation,
        recommendedActions,
        recommendedMessage
    } = result;

    if (
        department !== null &&
        !ALLOWED_DEPARTMENTS.includes(department)
    ) {
        throw new Error("AI returned an unsupported department.");
    }

    if (
        !Array.isArray(secondaryDepartments) ||
        secondaryDepartments.some(
            item => !ALLOWED_DEPARTMENTS.includes(item)
        )
    ) {
        throw new Error("AI returned invalid secondary departments.");
    }

    if (department && secondaryDepartments.includes(department)) {
        throw new Error("Primary department cannot also be secondary.");
    }

    if (
        department === null &&
        needsHumanReview !== true
    ) {
        throw new Error(
            "An unassigned complaint must require human review."
        );
    }

    if (!ALLOWED_PRIORITIES.includes(priority)) {
        throw new Error("AI returned an invalid priority.");
    }

    if (
        typeof confidence !== "number" ||
        confidence < 0 ||
        confidence > 1
    ) {
        throw new Error("AI returned an invalid confidence score.");
    }

    if (typeof needsHumanReview !== "boolean") {
        throw new Error("Invalid human review indicator.");
    }

    return {
        department,
        secondaryDepartments,
        category: validateString(category, "category"),
        priority,
        confidence,
        needsHumanReview,
        reason: validateString(reason, "reason"),
        complaintSummary: validateString(
            complaintSummary,
            "complaint summary"
        ),
        keyFacts: validateStringArray(keyFacts, "key facts"),
        studentConcern: validateString(
            studentConcern,
            "student concern"
        ),
        missingInformation: validateStringArray(
            missingInformation,
            "missing information"
        ),
        recommendedActions: validateStringArray(
            recommendedActions,
            "recommended actions"
        ),
        recommendedMessage: validateString(
            recommendedMessage,
            "recommended message",
            10
        )
    };
}

module.exports = {
    ALLOWED_DEPARTMENTS,
    ALLOWED_PRIORITIES,
    validateComplaintAnalysis
};