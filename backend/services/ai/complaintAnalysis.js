"use strict";

const { generateAIResponse } = require("./aiProvider");

const {
    validateComplaintAnalysis
} = require("./aiValidation");


async function analyzeComplaint({ subject, description }) {

    if (
        typeof subject !== "string" ||
        !subject.trim() ||
        typeof description !== "string" ||
        description.trim().length < 20
    ) {
        throw new Error("A valid subject and description are required.");
    }

    // MOCK MODE: No API keys required
    if (process.env.AI_MOCK_MODE === "true") {

        const text = `${subject} ${description}`.toLowerCase();

        let department = "General Support";

        if (
            /tuition|payment|fee|invoice|refund|blocked account|scholarship/.test(text)
        ) {
            department = "Student Finance";
        } else if (
            /login|password|portal|website|technical|wifi|account access/.test(text)
        ) {
            department = "IT Support";
        } else if (
            /enrol|enroll|registration|admission|certificate|transcript|student record/.test(text)
        ) {
            department = "Registry";
        } else if (
            /exam|examination|grade|result|resit|assessment/.test(text)
        ) {
            department = "Examinations";
        }

        const mockResult = {
            department,
            recommendedMessage:
                `Dear ${department} Team,\n\n` +
                `I am writing to request assistance regarding ${subject.trim()}. ` +
                `${description.trim()}\n\n` +
                "I would appreciate your assistance and guidance on this matter.\n\n" +
                "Kind regards",

            confidence: department === "General Support" ? 0.3 : 0.9,

            needsHumanReview: department === "General Support",

            reason: "This is a development mock classification."
        };

        // General Support is not an allowed department.
        // Do not submit an unsupported classification.
        if (department === "General Support") {
            mockResult.department = "Registry";
            mockResult.needsHumanReview = true;
        }

        return validateComplaintAnalysis(mockResult);
    }

    const systemPrompt = `
You are an AI assistant for GISMA University of Applied Sciences.

Analyse student complaints and determine the most appropriate department.

Only choose one of these departments:
- Student Finance
- IT Support
- Registry
- Examinations

Generate a professional message that the student can review and edit.

Do not invent facts or add information that the student did not provide.

Return valid JSON using exactly this structure:

{
  "department": "Student Finance",
  "recommendedMessage": "Professional message...",
  "confidence": 0.95,
  "needsHumanReview": false,
  "reason": "Brief explanation of the classification."
}

If the complaint is ambiguous, set needsHumanReview to true.
`;

    const userPrompt = `
Complaint subject: ${subject.trim()}

Complaint description: ${description.trim()}
`;

    const result = await generateAIResponse({
        systemPrompt,
        userPrompt
    });

    return validateComplaintAnalysis(result.data);
}


module.exports = {
    analyzeComplaint
};