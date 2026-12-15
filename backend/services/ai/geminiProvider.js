"use strict";

async function generateWithGemini({ systemPrompt, userPrompt }) {

    const apiKey = process.env.GEMINI_API_KEY;

    const model =
        process.env.GEMINI_MODEL || "gemini-flash-lite-latest";

    if (!apiKey) {
        const error = new Error("Gemini API key is missing.");
        error.code = "AI_MISSING_API_KEY";
        throw error;
    }

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, Number(process.env.AI_TIMEOUT_MS) || 10000);

    try {

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    systemInstruction: {
                        parts: [
                            {
                                text: systemPrompt
                            }
                        ]
                    },

                    contents: [
                        {
                            role: "user",
                            parts: [
                                {
                                    text: userPrompt
                                }
                            ]
                        }
                    ],

                    generationConfig: {
                        responseMimeType: "application/json",
                        temperature: 0.2
                    }
                }),

                signal: controller.signal
            }
        );

        if (!response.ok) {

            const errorData = await response.json().catch(() => ({}));

            const error = new Error(
                errorData.error?.message ||
                `Gemini request failed with status ${response.status}.`
            );

            error.status = response.status;

            throw error;
        }

        const data = await response.json();

        const content =
            data.candidates?.[0]?.content?.parts
                ?.map(part => part.text || "")
                .join("");

        if (!content) {

            const error = new Error(
                "Gemini returned an empty response."
            );

            error.code = "AI_EMPTY_RESPONSE";

            throw error;
        }

        try {

            return JSON.parse(content);

        } catch {

            const error = new Error(
                "Gemini returned invalid JSON."
            );

            error.code = "AI_INVALID_RESPONSE";

            throw error;
        }

    } catch (error) {

        if (error.name === "AbortError") {

            const timeoutError = new Error(
                "Gemini request timed out."
            );

            timeoutError.code = "AI_TIMEOUT";

            throw timeoutError;
        }

        throw error;

    } finally {

        clearTimeout(timeout);

    }
}

module.exports = {
    generateWithGemini
};