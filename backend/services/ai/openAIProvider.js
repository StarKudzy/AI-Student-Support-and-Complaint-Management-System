"use strict";

async function generateWithOpenAI({ systemPrompt, userPrompt }) {

    const apiKey = process.env.AI_API_KEY;
    const model = process.env.AI_MODEL || "gpt-4o-mini";

    if (!apiKey) {
        const error = new Error("OpenAI API key is missing.");
        error.code = "AI_MISSING_API_KEY";
        throw error;
    }

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, Number(process.env.AI_TIMEOUT_MS) || 10000);

    try {

        const response = await fetch(
            "https://api.openai.com/v1/chat/completions",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${apiKey}`
                },

                body: JSON.stringify({

                    model,

                    messages: [
                        {
                            role: "system",
                            content: systemPrompt
                        },
                        {
                            role: "user",
                            content: userPrompt
                        }
                    ],

                    response_format: {
                        type: "json_object"
                    }
                }),

                signal: controller.signal
            }
        );

        if (!response.ok) {

            const errorData = await response.json().catch(() => ({}));

            const error = new Error(
                errorData.error?.message ||
                `OpenAI request failed with status ${response.status}.`
            );

            error.status = response.status;

            throw error;
        }

        const data = await response.json();

        const content = data.choices?.[0]?.message?.content;

        if (!content) {
            const error = new Error("OpenAI returned an empty response.");
            error.code = "AI_EMPTY_RESPONSE";
            throw error;
        }

        try {
            return JSON.parse(content);
        } catch {
            const error = new Error("OpenAI returned invalid JSON.");
            error.code = "AI_INVALID_RESPONSE";
            throw error;
        }

    } catch (error) {

        if (error.name === "AbortError") {

            const timeoutError = new Error(
                "OpenAI request timed out."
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
    generateWithOpenAI
};