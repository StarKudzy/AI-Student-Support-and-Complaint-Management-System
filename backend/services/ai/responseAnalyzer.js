"use strict";

const { generateAIResponse } = require("./aiProvider");


function validateResponseAnalysis(result) {

    if (!result || typeof result !== "object") {
        throw new Error("Invalid response analysis.");
    }

    if (
        typeof result.summary !== "string" ||
        !result.summary.trim()
    ) {
        throw new Error("Response summary is missing.");
    }

    if (!Array.isArray(result.actionPoints)) {
        throw new Error("Invalid action points.");
    }

    if (typeof result.issueResolved !== "boolean") {
        throw new Error("Invalid resolution status.");
    }

    if (typeof result.studentActionRequired !== "boolean") {
        throw new Error("Invalid student action indicator.");
    }

    return {
        summary: result.summary.trim(),
        issueResolved: result.issueResolved,
        studentActionRequired: result.studentActionRequired,
        actionPoints: result.actionPoints.filter(
            point => typeof point === "string" && point.trim()
        ),
        deadlines: Array.isArray(result.deadlines)
            ? result.deadlines.filter(
                item => typeof item === "string"
            )
            : []
    };
}


async function analyzeUniversityResponse({
    complaintSubject,
    originalComplaint,
    universityResponse
}) {

    if (
        !complaintSubject?.trim() ||
        !originalComplaint?.trim() ||
        !universityResponse?.trim()
    ) {
        throw new Error("Complete complaint and university response details are required.");
    }

    // MOCK MODE
    if (process.env.AI_MOCK_MODE === "true") {

        return validateResponseAnalysis({
            summary:
                "The university has received your complaint and provided a response. Please review the instructions below.",

            issueResolved: false,

            studentActionRequired: true,

            actionPoints: [
                "Read the university's response carefully.",
                "Follow any instructions provided by the department.",
                "Contact the department if you need clarification."
            ],

            deadlines: []
        });
    }

    const systemPrompt = `
You are an AI student support assistant for GISMA University.

Analyse the university's response to a student's complaint.

Explain the response clearly in simple, professional language.

Identify:
1. What the university has said.
2. Whether the original issue appears resolved.
3. Whether the student must take action.
4. Exactly what the student needs to do.
5. Any deadlines mentioned.

Do not invent deadlines, requirements or promises.

Focus on actions required from the student.
Do not speculate about what university staff should do.

Return valid JSON:

{
  "summary": "Clear explanation of the university response.",
  "issueResolved": false,
  "studentActionRequired": true,
  "actionPoints": [
    "First action required from the student."
  ],
  "deadlines": []
}
`;

    const userPrompt = `
Original complaint subject: ${complaintSubject}

Original complaint:
${originalComplaint}

University response:
${universityResponse}
`;

    const result = await generateAIResponse({
        systemPrompt,
        userPrompt
    });

    return validateResponseAnalysis(result.data);
}


module.exports = {
    analyzeUniversityResponse
};