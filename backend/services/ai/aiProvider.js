"use strict";

const {
    generateWithOpenAI
} = require("./openAIProvider");

const {
    generateWithGemini
} = require("./geminiProvider");


const providers = {
    openai: generateWithOpenAI,
    gemini: generateWithGemini
};


function shouldUseFallback(error) {

    if (
        [
            "AI_TIMEOUT",
            "AI_MISSING_API_KEY",
            "AI_EMPTY_RESPONSE",
            "AI_INVALID_RESPONSE",
            "ECONNRESET",
            "ECONNREFUSED",
            "ENOTFOUND"
        ].includes(error.code) ||

        error.name === "TypeError"
    ) {
        return true;
    }

    if (
        [408, 429, 500, 502, 503, 504].includes(error.status)
    ) {
        return true;
    }

    return false;
}


async function generateAIResponse({
    systemPrompt,
    userPrompt,
    mockData
}) {

    if (!systemPrompt || !userPrompt) {
        throw new Error("AI prompts are required.");
    }

    // ====================================
    // DEVELOPMENT MOCK MODE
    // ====================================

    if (process.env.AI_MOCK_MODE === "true") {

        if (mockData === undefined) {
            throw new Error(
                "Mock mode is enabled, but no mock response was provided."
            );
        }

        return {
            success: true,
            provider: "mock",
            data: mockData
        };
    }

    const primaryProvider =
        (process.env.AI_PROVIDER || "openai").toLowerCase();

    const fallbackProvider =
        (process.env.AI_FALLBACK_PROVIDER || "gemini").toLowerCase();

    const primary = providers[primaryProvider];

    if (!primary) {
        throw new Error(
            `Unsupported primary AI provider: ${primaryProvider}`
        );
    }

    try {

        const result = await primary({
            systemPrompt,
            userPrompt
        });

        return {
            success: true,
            provider: primaryProvider,
            data: result
        };

    } catch (primaryError) {

        console.error(
            `${primaryProvider} AI failed:`,
            primaryError.message
        );

        if (!shouldUseFallback(primaryError)) {
            throw primaryError;
        }

        const fallback = providers[fallbackProvider];

        if (!fallback || fallbackProvider === primaryProvider) {
            throw primaryError;
        }

        console.warn(
            `Switching AI provider to ${fallbackProvider}.`
        );

        try {

            const result = await fallback({
                systemPrompt,
                userPrompt
            });

            return {
                success: true,
                provider: fallbackProvider,
                fallbackUsed: true,
                data: result
            };

        } catch (fallbackError) {

            console.error(
                `${fallbackProvider} AI also failed:`,
                fallbackError.message
            );

            throw new Error(
                "Both AI providers failed. Please try again later."
            );
        }
    }
}


module.exports = {
    generateAIResponse,
    shouldUseFallback
};