"use strict";

async function generateWithOllama({ systemPrompt, userPrompt }) {

    const baseUrl =
        process.env.OLLAMA_BASE_URL || "http://localhost:11434";

    const model =
        process.env.OLLAMA_MODEL || "qwen2.5:3b";

    const timeoutMs =
        Number(process.env.AI_TIMEOUT_MS) || 60000;

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, timeoutMs);

    try {

        const response = await fetch(
            `${baseUrl}/api/chat`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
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

                    stream: false,

                    format: "json",

                    // Keep the model loaded between requests.
                    keep_alive:
                        process.env.OLLAMA_KEEP_ALIVE || "10m",

                   options: {
    temperature: 0.1,
    num_predict: 512,
    num_ctx: 4096
}
                }),

                signal: controller.signal
            }
        );

        if (!response.ok) {

            const errorData =
                await response.json().catch(() => ({}));

            const error = new Error(
                errorData.error ||
                `Ollama request failed with status ${response.status}.`
            );

            error.status = response.status;

            throw error;
        }

        const data = await response.json();
        console.log("========== OLLAMA PERFORMANCE ==========");
console.log(
    "Total:",
    (data.total_duration / 1e9).toFixed(2),
    "seconds"
);
console.log(
    "Model loading:",
    (data.load_duration / 1e9).toFixed(2),
    "seconds"
);
console.log(
    "Prompt processing:",
    (data.prompt_eval_duration / 1e9).toFixed(2),
    "seconds"
);
console.log(
    "Response generation:",
    (data.eval_duration / 1e9).toFixed(2),
    "seconds"
);
console.log("Prompt tokens:", data.prompt_eval_count);
console.log("Generated tokens:", data.eval_count);
console.log("========================================");

        const content = data.message?.content;

        if (!content) {

            const error = new Error(
                "Ollama returned an empty response."
            );

            error.code = "AI_EMPTY_RESPONSE";

            throw error;
        }

        try {

            return JSON.parse(content);

        } catch {

            const error = new Error(
                "Ollama returned invalid JSON."
            );

            error.code = "AI_INVALID_RESPONSE";

            throw error;
        }

    } catch (error) {

        if (error.name === "AbortError") {

            const timeoutError = new Error(
                "Ollama request timed out."
            );

            timeoutError.code = "AI_TIMEOUT";

            throw timeoutError;
        }

        if (
            error.cause?.code === "ECONNREFUSED" ||
            error.code === "ECONNREFUSED"
        ) {
            error.code = "ECONNREFUSED";
        }

        throw error;

    } finally {

        clearTimeout(timeout);

    }
}

module.exports = {
    generateWithOllama
};