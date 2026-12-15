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
        throw new Error(
            "A valid subject and description are required."
        );
    }

    /*
       DEVELOPMENT MODE

       This is a clearly labelled fixture, not an actual
       AI analysis. Live semantic analysis requires an API key.
    */

    if (process.env.AI_MOCK_MODE === "true") {

        return validateComplaintAnalysis({

            department: null,

            secondaryDepartments: [],

            category: "Unclassified complaint",

            priority: "Medium",

            confidence: 0,

            needsHumanReview: true,

            reason:
                "Live AI analysis is currently disabled. " +
                "This complaint has not been semantically analysed.",

            complaintSummary:
                "Development mode is active. The complaint " +
                "requires analysis by a configured AI provider.",

            keyFacts: [
                `Subject provided: ${subject.trim()}`,
                "Complaint description received."
            ],

            studentConcern:
                "The student's concern has not yet been " +
                "evaluated by a live AI model.",

            missingInformation: [
                "Live AI analysis is required to determine " +
                "whether additional information is needed."
            ],

            recommendedActions: [
                "Configure an AI provider before routing this complaint.",
                "Review the complaint manually while live AI is unavailable."
            ],

            recommendedMessage:
                "Dear Student Support Team,\n\n" +
                "I would like to request assistance regarding " +
                `${subject.trim()}.\n\n` +
                `${description.trim()}\n\n` +
                "I would appreciate your assistance and guidance.\n\n" +
                "Kind regards"

        });

    }

    const systemPrompt = `
You are the advanced AI complaint analysis assistant
for GISMA University of Applied Sciences.

Your responsibility is to understand student complaints,
analyse their meaning, identify the underlying problem
and recommend the appropriate university department.

You must reason about the COMPLETE complaint.
Do not classify complaints using isolated keywords.

ANALYSIS REQUIREMENTS

1. UNDERSTAND THE COMPLAINT

Identify:
- The actual problem being experienced.
- What happened.
- What the student has already attempted.
- What outcome the student wants.
- Any consequences affecting the student.

2. IDENTIFY THE RESPONSIBLE DEPARTMENT

Choose one primary department:

- Student Finance
- IT Support
- Registry
- Examinations

You may identify secondary departments when genuinely relevant.

Important:
Distinguish the underlying problem from symptoms.

For example, if a student paid tuition but the portal
still displays an outstanding balance, the primary
department is Student Finance. The portal is where
the problem is visible; it does not automatically make
IT Support responsible.

Do not assign departments based merely on words appearing
in the complaint.

If the responsible department cannot be determined,
return department as null and set needsHumanReview to true.

3. CATEGORISE THE COMPLAINT

Provide a specific, meaningful category.

4. DETERMINE PRIORITY

Use these definitions:

Low:
A routine enquiry without significant consequences.

Medium:
A problem requiring attention but without an immediate
serious impact.

High:
A problem affecting the student's studies, finances,
registration or university access.

Urgent:
A time-critical problem involving an imminent deadline,
serious academic consequences or another immediate risk.

Do not mark every complaint urgent.

5. EXTRACT IMPORTANT FACTS

Identify concrete facts supplied by the student:
dates, payments, previous communication, reference numbers,
attempts to resolve the problem and consequences.

Never invent facts.

6. IDENTIFY THE STUDENT'S CONCERN

Explain what the student is worried about and what
they are trying to achieve.

7. IDENTIFY MISSING INFORMATION

Identify specific information that would help the
university investigate the complaint.

Only list genuinely useful missing information.

8. RECOMMEND ACTIONS

Recommend practical next steps for handling the complaint.

Do not claim that the university has performed an action
that is not mentioned in the complaint.

9. GENERATE A PROFESSIONAL MESSAGE

Generate a clear, professional complaint message
that preserves the student's original meaning.

Do not invent dates, amounts, evidence or events.

10. HUMAN REVIEW

Set needsHumanReview to true if:
- The responsible department is uncertain.
- Multiple departments have equally strong responsibility.
- The complaint contains conflicting information.
- The complaint describes a serious situation requiring
  human judgement.

OUTPUT REQUIREMENTS

Return valid JSON only.

Use exactly this structure:

{
  "department": "Student Finance",
  "secondaryDepartments": ["Examinations"],
  "category": "Tuition payment reconciliation",
  "priority": "High",
  "confidence": 0.95,
  "needsHumanReview": false,
  "reason": "Explanation of why the primary department is responsible.",
  "complaintSummary": "Detailed summary of the student's issue.",
  "keyFacts": [
    "Fact explicitly provided by the student."
  ],
  "studentConcern": "Explanation of the student's main concern.",
  "missingInformation": [
    "Information that may be needed."
  ],
  "recommendedActions": [
    "Suggested next action."
  ],
  "recommendedMessage": "Professional complaint message."
}

Confidence must be a number between 0 and 1.
It is an estimate of classification confidence,
not a statistically calibrated probability.

Do not include Markdown formatting or text outside the JSON.
`;

    const userPrompt = `
Analyse this student complaint in detail.

COMPLAINT SUBJECT:
${subject.trim()}

COMPLAINT DESCRIPTION:
${description.trim()}

Return the complete structured analysis.
`;

    const result = await generateAIResponse({
        systemPrompt,
        userPrompt
    });

    if (!result || !result.data) {
        throw new Error("The AI provider returned no analysis.");
    }

    return validateComplaintAnalysis(result.data);
}


module.exports = {
    analyzeComplaint
};